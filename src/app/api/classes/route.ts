import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, queryOne, execRun } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";
import { getFaseByGrade } from "@/lib/grading";
import { STANDARD_SUBJECTS_BY_JENJANG } from "@/lib/seed";
import type { Jenjang, SchoolClass } from "@/lib/types";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const jenjang = searchParams.get("jenjang");

  const classes = await withDbRead((db) => {
    const whereClause =
      jenjang && ["SD", "SMP", "SMA"].includes(jenjang)
        ? "WHERE cl.jenjang = ?"
        : "";
    const params =
      jenjang && ["SD", "SMP", "SMA"].includes(jenjang) ? [jenjang] : [];

    return queryAll<SchoolClass>(
      db,
      `SELECT cl.*,
              cu.name AS curriculum_name,
              cu.type AS curriculum_type,
              u.name AS homeroom_teacher_name,
              (SELECT COUNT(*) FROM students s WHERE s.class_id = cl.id AND s.active = 1) AS student_count,
              (SELECT COUNT(*) FROM class_subjects cs WHERE cs.class_id = cl.id) AS subject_count
       FROM classes cl
       JOIN curricula cu ON cu.id = cl.curriculum_id
       LEFT JOIN users u ON u.id = cl.homeroom_teacher_id
       ${whereClause}
       ORDER BY CASE cl.jenjang WHEN 'SD' THEN 1 WHEN 'SMP' THEN 2 ELSE 3 END, cl.grade_level ASC, cl.name ASC`,
      params
    );
  });

  return NextResponse.json({ classes });
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const jenjang: Jenjang = ["SD", "SMP", "SMA"].includes(body.jenjang)
      ? body.jenjang
      : "SD";
    const gradeLevel = Number(body.grade_level || (jenjang === "SD" ? 1 : jenjang === "SMP" ? 7 : 10));
    const curriculumId = Number(body.curriculum_id);
    const homeroomTeacherId = body.homeroom_teacher_id ? Number(body.homeroom_teacher_id) : null;
    const autoPopulateSubjects = body.auto_populate_subjects !== false;

    if (!name || !curriculumId) {
      return jsonError("Nama kelas dan kurikulum wajib diisi.");
    }

    const fase = String(body.fase || "").trim() || getFaseByGrade(jenjang, gradeLevel);

    const newClassId = await withDbWrite((db) => {
      const school = queryOne<{ academic_year: string; semester: number }>(
        db,
        "SELECT academic_year, semester FROM schools WHERE id = 1"
      );
      const academicYear = String(body.academic_year || school?.academic_year || "2026/2027");
      const semester = Number(body.semester || school?.semester || 1);

      const res = execRun(
        db,
        `INSERT INTO classes (name, jenjang, grade_level, fase, curriculum_id, homeroom_teacher_id, academic_year, semester)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, jenjang, gradeLevel, fase, curriculumId, homeroomTeacherId, academicYear, semester]
      );
      const classId = res.lastInsertRowid;

      if (autoPopulateSubjects) {
        const standards = STANDARD_SUBJECTS_BY_JENJANG[jenjang];
        for (const subj of standards) {
          let existingSubj = queryOne<{ id: number }>(
            db,
            "SELECT id FROM subjects WHERE code = ? AND jenjang = ?",
            [subj.code, jenjang]
          );
          if (!existingSubj) {
            const subRes = execRun(
              db,
              `INSERT INTO subjects (code, name, jenjang, category, kkm, description) VALUES (?, ?, ?, ?, ?, ?)`,
              [subj.code, subj.name, jenjang, subj.category, subj.kkm, `Mata pelajaran ${subj.name} ${jenjang}`]
            );
            existingSubj = { id: subRes.lastInsertRowid };
          }
          execRun(
            db,
            `INSERT OR IGNORE INTO class_subjects (class_id, subject_id, teacher_id, kkm_override, tp_list_json)
             VALUES (?, ?, ?, ?, ?)`,
            [
              classId,
              existingSubj.id,
              homeroomTeacherId,
              subj.kkm,
              JSON.stringify([
                `memahami konsep utama mata pelajaran ${subj.name}`,
                `menerapkan keterampilan ${subj.name} dalam pemecahan masalah`,
              ]),
            ]
          );
        }
      }

      return classId;
    });

    return NextResponse.json({ id: newClassId }, { status: 201 });
  } catch (err) {
    console.error("[Create Class Error]", err);
    return jsonError("Gagal membuat kelas baru.", 500);
  }
}
