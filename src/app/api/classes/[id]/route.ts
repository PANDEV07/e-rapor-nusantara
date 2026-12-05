import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, queryOne, execRun } from "@/lib/db";
import { jsonError, parseCurriculumRow, requireAuth, safeJsonParse } from "@/lib/api-helpers";
import { getFaseByGrade } from "@/lib/grading";
import type { Jenjang } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth();
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID kelas tidak valid.");

  const data = await withDbRead((db) => {
    const schoolClass = queryOne<Record<string, unknown>>(
      db,
      `SELECT cl.*, u.name AS homeroom_teacher_name
       FROM classes cl
       LEFT JOIN users u ON u.id = cl.homeroom_teacher_id
       WHERE cl.id = ?`,
      [id]
    );
    if (!schoolClass) return null;

    const currRow = queryOne<Record<string, unknown>>(
      db,
      "SELECT * FROM curricula WHERE id = ?",
      [schoolClass.curriculum_id]
    );
    const curriculum = currRow ? parseCurriculumRow(currRow) : null;

    const subjects = queryAll<Record<string, unknown>>(
      db,
      `SELECT cs.id, cs.class_id, cs.subject_id, cs.teacher_id, cs.kkm_override, cs.tp_list_json,
              s.code AS subject_code, s.name AS subject_name, s.category AS subject_category, s.kkm AS default_kkm,
              u.name AS teacher_name
       FROM class_subjects cs
       JOIN subjects s ON s.id = cs.subject_id
       LEFT JOIN users u ON u.id = cs.teacher_id
       WHERE cs.class_id = ?
       ORDER BY s.category ASC, s.name ASC`,
      [id]
    ).map((r) => ({
      id: Number(r.id),
      class_id: Number(r.class_id),
      subject_id: Number(r.subject_id),
      subject_code: String(r.subject_code),
      subject_name: String(r.subject_name),
      subject_category: String(r.subject_category),
      teacher_id: r.teacher_id ? Number(r.teacher_id) : null,
      teacher_name: r.teacher_name ? String(r.teacher_name) : null,
      kkm: Number(r.kkm_override ?? r.default_kkm ?? 75),
      tp_list: safeJsonParse<string[]>(r.tp_list_json, []),
    }));

    return { schoolClass, curriculum, subjects };
  });

  if (!data) return jsonError("Kelas tidak ditemukan.", 404);
  return NextResponse.json(data);
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID kelas tidak valid.");

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const jenjang: Jenjang = ["SD", "SMP", "SMA"].includes(body.jenjang)
      ? body.jenjang
      : "SD";
    const gradeLevel = Number(body.grade_level || 1);
    const fase = String(body.fase || "").trim() || getFaseByGrade(jenjang, gradeLevel);
    const curriculumId = Number(body.curriculum_id);
    const homeroomTeacherId = body.homeroom_teacher_id ? Number(body.homeroom_teacher_id) : null;

    if (!name || !curriculumId) {
      return jsonError("Nama kelas dan kurikulum wajib diisi.");
    }

    await withDbWrite((db) => {
      execRun(
        db,
        `UPDATE classes
         SET name = ?, jenjang = ?, grade_level = ?, fase = ?, curriculum_id = ?, homeroom_teacher_id = ?
         WHERE id = ?`,
        [name, jenjang, gradeLevel, fase, curriculumId, homeroomTeacherId, id]
      );
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Update Class Error]", err);
    return jsonError("Gagal memperbarui kelas.", 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID kelas tidak valid.");

  await withDbWrite((db) => {
    execRun(db, "DELETE FROM classes WHERE id = ?", [id]);
  });
  return NextResponse.json({ ok: true });
}
