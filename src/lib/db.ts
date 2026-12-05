import fs from "fs";
import path from "path";
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import { get as blobGet, put as blobPut } from "@vercel/blob";
import { SQLITE_SCHEMA_SQL } from "./schema";
import { seedDatabaseIfEmpty } from "./seed";

const BLOB_PATHNAME = "erapor/erapor-nusantara.sqlite";
const LOCAL_DB_PATH = path.join(process.cwd(), "data", "erapor.sqlite");
const SQLITE_HEADER = "SQLite format 3\0";

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

// Cache the loaded SQLite instance in memory for low latency on Fluid Compute / local dev
let cachedDb: Database | null = null;
let lastSyncAt = 0;
let writeQueue: Promise<unknown> = Promise.resolve();

function isBlobMode(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function getStorageMode(): "vercel-blob" | "local-sqlite" {
  return isBlobMode() ? "vercel-blob" : "local-sqlite";
}

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = (async () => {
      const candidatePaths: string[] = [
        path.join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm"),
        path.join(__dirname, "..", "..", "node_modules", "sql.js", "dist", "sql-wasm.wasm"),
      ];
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const resolved = require.resolve("sql.js/dist/sql-wasm.wasm");
        if (resolved) candidatePaths.unshift(resolved);
      } catch {
        // ignore if require.resolve fails in bundler
      }

      let wasmBinary: Buffer | undefined;
      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          wasmBinary = fs.readFileSync(p);
          break;
        }
      }

      if (wasmBinary) {
        const ab = new ArrayBuffer(wasmBinary.byteLength);
        new Uint8Array(ab).set(wasmBinary);
        return initSqlJs({ wasmBinary: ab });
      }
      return initSqlJs();
    })();
  }
  return sqlJsPromise;
}

async function streamToUint8Array(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function loadRawBytesFromStorage(): Promise<Uint8Array | null> {
  if (isBlobMode()) {
    try {
      const result = await blobGet(BLOB_PATHNAME, {
        access: "private",
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      const bytes = await streamToUint8Array(result.stream);
      return bytes.byteLength > 0 ? bytes : null;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("not found") || msg.includes("404")) {
        return null;
      }
      console.error("[SQLite Blob Load Error]", err);
      return null;
    }
  }

  // Local SQLite file persistence
  if (fs.existsSync(LOCAL_DB_PATH)) {
    const buf = fs.readFileSync(LOCAL_DB_PATH);
    return buf.byteLength > 0 ? new Uint8Array(buf) : null;
  }
  return null;
}

async function persistRawBytesToStorage(bytes: Uint8Array): Promise<void> {
  if (isBlobMode()) {
    await blobPut(BLOB_PATHNAME, Buffer.from(bytes), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/x-sqlite3",
    });
    return;
  }

  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(bytes));
  fs.renameSync(tmpPath, LOCAL_DB_PATH);
}

async function openOrInitializeDb(forceReload = false): Promise<Database> {
  const now = Date.now();
  const maxStaleMs = isBlobMode() ? 4000 : 1000;

  if (cachedDb && !forceReload && now - lastSyncAt < maxStaleMs) {
    return cachedDb;
  }

  const SQL = await getSqlJs();
  const raw = await loadRawBytesFromStorage();

  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // ignore close error
    }
    cachedDb = null;
  }

  let db: Database;
  let needsPersist = false;

  if (raw) {
    db = new SQL.Database(raw);
    db.exec("PRAGMA foreign_keys = ON;");
    // Ensure schema is up to date (idempotent)
    db.exec(SQLITE_SCHEMA_SQL);
    const seeded = seedDatabaseIfEmpty(db);
    if (seeded) needsPersist = true;
  } else {
    db = new SQL.Database();
    db.exec(SQLITE_SCHEMA_SQL);
    seedDatabaseIfEmpty(db);
    needsPersist = true;
  }

  if (needsPersist) {
    const bytes = db.export();
    await persistRawBytesToStorage(bytes);
  }

  cachedDb = db;
  lastSyncAt = Date.now();
  return db;
}

/**
 * Execute a read-only database callback.
 */
export async function withDbRead<T>(fn: (db: Database) => T): Promise<T> {
  const db = await openOrInitializeDb(false);
  return fn(db);
}

/**
 * Execute a serialized read-write database transaction and persist the SQLite binary
 * back to Vercel Private Blob (or local data/erapor.sqlite).
 */
export async function withDbWrite<T>(fn: (db: Database) => T): Promise<T> {
  const task = writeQueue.then(async () => {
    // Reload before write in Blob mode to minimize cross-instance staleness
    const db = await openOrInitializeDb(isBlobMode());
    db.exec("BEGIN TRANSACTION;");
    let result: T;
    try {
      result = fn(db);
      db.exec("COMMIT;");
    } catch (err) {
      try {
        db.exec("ROLLBACK;");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
    const bytes = db.export();
    await persistRawBytesToStorage(bytes);
    lastSyncAt = Date.now();
    return result;
  });

  writeQueue = task.catch(() => {});
  return task;
}

export function queryAll<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  params: unknown[] = []
): T[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params as never[]);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  params: unknown[] = []
): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows[0] ?? null;
}

export function execRun(
  db: Database,
  sql: string,
  params: unknown[] = []
): { lastInsertRowid: number; changes: number } {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params as never[]);
    stmt.step();
  } finally {
    stmt.free();
  }
  const idRes = db.exec("SELECT last_insert_rowid() AS id, changes() AS ch");
  const lastInsertRowid = Number(idRes[0]?.values[0]?.[0] ?? 0);
  const changes = Number(idRes[0]?.values[0]?.[1] ?? 0);
  return { lastInsertRowid, changes };
}

export async function exportSqliteBytes(): Promise<Uint8Array> {
  const db = await openOrInitializeDb(true);
  return db.export();
}

export async function importSqliteBytes(bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength < 100) {
    throw new Error("File SQLite tidak valid atau terlalu kecil.");
  }
  const header = new TextDecoder().decode(bytes.slice(0, 16));
  if (header !== SQLITE_HEADER) {
    throw new Error("Format file bukan database SQLite 3 yang valid.");
  }

  const SQL = await getSqlJs();
  const testDb = new SQL.Database(bytes);
  try {
    const tables = queryAll<{ name: string }>(
      testDb,
      "SELECT name FROM sqlite_master WHERE type='table'"
    ).map((t) => t.name);
    const required = ["schools", "users", "curricula", "classes", "students", "grades"];
    for (const req of required) {
      if (!tables.includes(req)) {
        throw new Error(`Database SQLite tidak memiliki tabel wajib: ${req}`);
      }
    }
  } finally {
    testDb.close();
  }

  await persistRawBytesToStorage(bytes);
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // ignore
    }
    cachedDb = null;
  }
  lastSyncAt = 0;
  await openOrInitializeDb(true);
}

export async function resetDatabaseToDemo(): Promise<void> {
  const SQL = await getSqlJs();
  const fresh = new SQL.Database();
  fresh.exec(SQLITE_SCHEMA_SQL);
  seedDatabaseIfEmpty(fresh);
  const bytes = fresh.export();
  fresh.close();

  await persistRawBytesToStorage(bytes);
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // ignore
    }
    cachedDb = null;
  }
  lastSyncAt = 0;
  await openOrInitializeDb(true);
}
