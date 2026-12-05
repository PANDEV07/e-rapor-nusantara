import { NextResponse } from "next/server";
import { withDbRead, queryOne } from "@/lib/db";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import type { UserRole } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return jsonError("Email dan kata sandi wajib diisi.", 400);
    }

    const row = await withDbRead((db) =>
      queryOne<{
        id: number;
        name: string;
        email: string;
        nip: string;
        password_hash: string;
        role: UserRole;
        active: number;
      }>(
        db,
        "SELECT id, name, email, nip, password_hash, role, active FROM users WHERE lower(email) = ?",
        [email]
      )
    );

    if (!row || Number(row.active) !== 1) {
      return jsonError("Email atau kata sandi tidak valid.", 401);
    }

    if (!verifyPassword(password, row.password_hash)) {
      return jsonError("Email atau kata sandi tidak valid.", 401);
    }

    const sessionUser = {
      id: Number(row.id),
      name: row.name,
      email: row.email,
      nip: row.nip || "",
      role: row.role,
    };

    await setSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser });
  } catch (err) {
    console.error("[Login Error]", err);
    return jsonError("Terjadi kesalahan saat memproses login.", 500);
  }
}
