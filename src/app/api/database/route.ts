import { NextResponse } from "next/server";
import {
  withDbRead,
  queryAll,
  queryOne,
  exportSqliteBytes,
  getStorageMode,
  resetDatabaseToDemo,
} from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

const TABLES = [
  "schools",
  "users",
  "curricula",
  "classes",
  "subjects",
  "class_subjects",
  "students",
  "grades",
  "student_reports",
];

export async function GET() {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const bytes = await exportSqliteBytes();
  const stats = await withDbRead((db) => {
    const version =
      queryOne<{ v: string }>(db, "SELECT sqlite_version() AS v")?.v ?? "unknown";
    const tableCounts = TABLES.map((table) => {
      const row = queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM ${table}`);
      return { table, count: Number(row?.cnt ?? 0) };
    });
    return {
      sqliteVersion: version,
      storageMode: getStorageMode(),
      sizeBytes: bytes.byteLength,
      tableCounts,
    };
  });

  return NextResponse.json(stats);
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();

    if (body.action === "reset") {
      await resetDatabaseToDemo();
      return NextResponse.json({ ok: true, message: "Database SQLite berhasil di-reset ke data demo SD, SMP, dan SMA." });
    }

    if (body.action === "query") {
      const sql = String(body.sql || "").trim();
      if (!sql) return jsonError("Query SQL wajib diisi.");

      // Strict read-only guard: only allow SELECT or PRAGMA
      const normalized = sql.replace(/^\/\*[\s\S]*?\*\//, "").trim().toUpperCase();
      if (!normalized.startsWith("SELECT ") && !normalized.startsWith("PRAGMA ")) {
        return jsonError("SQL Explorer hanya mengizinkan query baca (SELECT atau PRAGMA).", 400);
      }
      if (normalized.includes(";")) {
        const stripped = normalized.replace(/;+$/, "");
        if (stripped.includes(";")) {
          return jsonError("Hanya satu pernyataan SQL yang diizinkan per eksekusi.", 400);
        }
      }

      const rows = await withDbRead((db) => queryAll<Record<string, unknown>>(db, sql));
      const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
      return NextResponse.json({ columns, rows: rows.slice(0, 100), total: rows.length });
    }

    return jsonError("Aksi tidak dikenali.");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menjalankan operasi database.";
    return jsonError(msg, 400);
  }
}
