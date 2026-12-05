import { NextResponse } from "next/server";
import { withDbWrite, execRun } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["admin", "wali_kelas"]);
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID siswa tidak valid.");

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const nis = String(body.nis || "").trim();
    const classId = Number(body.class_id);
    if (!name || !nis || !classId) {
      return jsonError("NIS, nama lengkap, dan kelas wajib diisi.");
    }

    await withDbWrite((db) => {
      execRun(
        db,
        `UPDATE students
         SET nis = ?, nisn = ?, name = ?, gender = ?, birth_place = ?, birth_date = ?,
             parent_name = ?, address = ?, class_id = ?
         WHERE id = ?`,
        [
          nis,
          String(body.nisn || "").trim(),
          name,
          body.gender === "P" ? "P" : "L",
          String(body.birth_place || "").trim(),
          String(body.birth_date || "").trim(),
          String(body.parent_name || "").trim(),
          String(body.address || "").trim(),
          classId,
          id,
        ]
      );
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Update Student Error]", err);
    return jsonError("Gagal memperbarui data siswa.", 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["admin", "wali_kelas"]);
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID siswa tidak valid.");

  await withDbWrite((db) => {
    execRun(db, "DELETE FROM students WHERE id = ?", [id]);
  });
  return NextResponse.json({ ok: true });
}
