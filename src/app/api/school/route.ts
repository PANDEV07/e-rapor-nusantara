import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryOne, execRun } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";
import type { School } from "@/lib/types";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const school = await withDbRead((db) =>
    queryOne<School>(db, "SELECT * FROM schools WHERE id = 1")
  );
  return NextResponse.json({ school });
}

export async function PUT(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Nama sekolah wajib diisi.");

    const jenjang = ["SD", "SMP", "SMA"].includes(body.jenjang_default)
      ? body.jenjang_default
      : "SD";
    const semester = Number(body.semester) === 2 ? 2 : 1;

    await withDbWrite((db) => {
      execRun(
        db,
        `UPDATE schools
         SET name = ?, npsn = ?, jenjang_default = ?, address = ?, city = ?,
             principal_name = ?, principal_nip = ?, academic_year = ?, semester = ?,
             report_date = ?, report_place = ?
         WHERE id = 1`,
        [
          name,
          String(body.npsn || "").trim(),
          jenjang,
          String(body.address || "").trim(),
          String(body.city || "").trim(),
          String(body.principal_name || "").trim(),
          String(body.principal_nip || "").trim(),
          String(body.academic_year || "2026/2027").trim(),
          semester,
          String(body.report_date || "").trim(),
          String(body.report_place || "").trim(),
        ]
      );
    });

    const school = await withDbRead((db) =>
      queryOne<School>(db, "SELECT * FROM schools WHERE id = 1")
    );
    return NextResponse.json({ school });
  } catch (err) {
    console.error("[School Update Error]", err);
    return jsonError("Gagal menyimpan profil sekolah.", 500);
  }
}
