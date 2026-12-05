import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, execRun } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { jsonError, requireAuth } from "@/lib/api-helpers";
import type { User } from "@/lib/types";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const users = await withDbRead((db) =>
    queryAll<User>(
      db,
      "SELECT id, name, email, nip, role, active, created_at FROM users ORDER BY role ASC, name ASC"
    )
  );
  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "").trim();
    const nip = String(body.nip || "").trim();
    const role = ["admin", "wali_kelas", "guru_mapel"].includes(body.role)
      ? body.role
      : "guru_mapel";

    if (!name || !email || password.length < 6) {
      return jsonError("Nama, email, dan kata sandi (min. 6 karakter) wajib diisi.");
    }

    const passwordHash = hashPassword(password);
    const createdId = await withDbWrite((db) => {
      const res = execRun(
        db,
        `INSERT INTO users (name, email, nip, password_hash, role, active) VALUES (?, ?, ?, ?, ?, 1)`,
        [name, email, nip, passwordHash, role]
      );
      return res.lastInsertRowid;
    });

    return NextResponse.json({ id: createdId }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return jsonError("Email tersebut sudah terdaftar.", 409);
    }
    return jsonError("Gagal menambah akun guru.", 500);
  }
}

export async function PUT(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return jsonError("ID pengguna tidak valid.");

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const nip = String(body.nip || "").trim();
    const role = ["admin", "wali_kelas", "guru_mapel"].includes(body.role)
      ? body.role
      : "guru_mapel";
    const active = body.active === 0 || body.active === false ? 0 : 1;
    const newPassword = String(body.password || "").trim();

    await withDbWrite((db) => {
      if (newPassword.length >= 6) {
        execRun(
          db,
          `UPDATE users SET name = ?, email = ?, nip = ?, role = ?, active = ?, password_hash = ? WHERE id = ?`,
          [name, email, nip, role, active, hashPassword(newPassword), id]
        );
      } else {
        execRun(
          db,
          `UPDATE users SET name = ?, email = ?, nip = ?, role = ?, active = ? WHERE id = ?`,
          [name, email, nip, role, active, id]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return jsonError("Email tersebut sudah digunakan pengguna lain.", 409);
    }
    return jsonError("Gagal memperbarui akun guru.", 500);
  }
}

export async function DELETE(req: Request) {
  const { user, error } = await requireAuth(["admin"]);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) return jsonError("ID pengguna tidak valid.");
  if (id === user.id) {
    return jsonError("Anda tidak dapat menghapus akun yang sedang login.", 400);
  }

  await withDbWrite((db) => {
    execRun(db, "DELETE FROM users WHERE id = ?", [id]);
  });
  return NextResponse.json({ ok: true });
}
