import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, queryOne, execRun } from "@/lib/db";
import { jsonError, parseCurriculumRow, requireAuth, safeJsonParse } from "@/lib/api-helpers";
import type { AchievementItem, ExtracurricularItem, P5Item, School } from "@/lib/types";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const studentId = Number(searchParams.get("studentId"));
  if (!studentId) {
    return jsonError("Parameter studentId wajib diisi.");
  }

  const data = await withDbRead((db) => {
    const school = queryOne<School>(db, "SELECT * FROM schools WHERE id = 1");
    if (!school) return null;

    const year = searchParams.get("academicYear") || school.academic_year;
    const semester = Number(searchParams.get("semester") || school.semester);

    const student = queryOne<Record<string, unknown>>(
      db,
      `SELECT st.*, cl.name AS class_name, cl.jenjang, cl.grade_level, cl.fase,
              cl.curriculum_id, cl.homeroom_teacher_id,
              u.name AS homeroom_teacher_name, u.nip AS homeroom_teacher_nip
       FROM students st
       JOIN classes cl ON cl.id = st.class_id
       LEFT JOIN users u ON u.id = cl.homeroom_teacher_id
       WHERE st.id = ?`,
      [studentId]
    );
    if (!student) return null;

    const currRow = queryOne<Record<string, unknown>>(
      db,
      "SELECT * FROM curricula WHERE id = ?",
      [student.curriculum_id]
    );
    if (!currRow) return null;
    const curriculum = parseCurriculumRow(currRow);

    const grades = queryAll<Record<string, unknown>>(
      db,
      `SELECT cs.id AS class_subject_id, s.code AS subject_code, s.name AS subject_name,
              s.category AS subject_category,
              COALESCE(cs.kkm_override, s.kkm) AS kkm,
              u.name AS teacher_name,
              g.scores_json, g.knowledge_score, g.skill_score, g.final_score,
              g.predicate, g.passed, g.final_description
       FROM class_subjects cs
       JOIN subjects s ON s.id = cs.subject_id
       LEFT JOIN users u ON u.id = cs.teacher_id
       LEFT JOIN grades g
         ON g.class_subject_id = cs.id
        AND g.student_id = ?
        AND g.academic_year = ?
        AND g.semester = ?
       WHERE cs.class_id = ?
       ORDER BY CASE s.category WHEN 'Wajib' THEN 1 WHEN 'Pilihan' THEN 2 ELSE 3 END, s.name ASC`,
      [studentId, year, semester, student.class_id]
    ).map((r) => ({
      class_subject_id: Number(r.class_subject_id),
      subject_code: String(r.subject_code),
      subject_name: String(r.subject_name),
      subject_category: String(r.subject_category),
      kkm: Number(r.kkm ?? curriculum.kkm_default),
      teacher_name: r.teacher_name ? String(r.teacher_name) : "-",
      scores: safeJsonParse<Record<string, number | null>>(r.scores_json, {}),
      knowledge_score: r.knowledge_score !== null && r.knowledge_score !== undefined ? Number(r.knowledge_score) : null,
      skill_score: r.skill_score !== null && r.skill_score !== undefined ? Number(r.skill_score) : null,
      final_score: r.final_score !== null && r.final_score !== undefined ? Number(r.final_score) : null,
      predicate: String(r.predicate || "-"),
      passed: Number(r.passed) === 1,
      final_description: String(r.final_description || ""),
    }));

    const reportRow = queryOne<Record<string, unknown>>(
      db,
      `SELECT * FROM student_reports
       WHERE student_id = ? AND class_id = ? AND academic_year = ? AND semester = ?`,
      [studentId, student.class_id, year, semester]
    );

    const reportMeta = {
      student_id: studentId,
      class_id: Number(student.class_id),
      academic_year: year,
      semester,
      sick_days: Number(reportRow?.sick_days ?? 0),
      permission_days: Number(reportRow?.permission_days ?? 0),
      absent_days: Number(reportRow?.absent_days ?? 0),
      attitude_spiritual: String(
        reportRow?.attitude_spiritual ??
          "Baik — Menjalankan ibadah dengan tertib dan bersikap syukur."
      ),
      attitude_social: String(
        reportRow?.attitude_social ??
          "Baik — Santun, jujur, disiplin, dan mampu bekerja sama dengan teman."
      ),
      homeroom_note: String(reportRow?.homeroom_note ?? ""),
      promotion_status: String(reportRow?.promotion_status ?? "Lanjut Semester"),
      extracurriculars: safeJsonParse<ExtracurricularItem[]>(
        reportRow?.extracurriculars_json,
        []
      ),
      achievements: safeJsonParse<AchievementItem[]>(reportRow?.achievements_json, []),
      p5: safeJsonParse<P5Item[]>(reportRow?.p5_json, []),
    };

    // Compute class rank & class average for context
    const classAvgs = queryAll<{ student_id: number; avg_score: number | null }>(
      db,
      `SELECT st.id AS student_id, AVG(g.final_score) AS avg_score
       FROM students st
       LEFT JOIN grades g
         ON g.student_id = st.id
        AND g.academic_year = ?
        AND g.semester = ?
       WHERE st.class_id = ? AND st.active = 1
       GROUP BY st.id
       ORDER BY avg_score DESC`,
      [year, semester, student.class_id]
    );

    const rankIdx = classAvgs.findIndex((a) => Number(a.student_id) === studentId);
    const scoredGrades = grades.filter((g) => g.final_score !== null);
    const totalScore = scoredGrades.reduce((s, g) => s + Number(g.final_score), 0);
    const averageScore =
      scoredGrades.length > 0
        ? Math.round((totalScore / scoredGrades.length) * 10) / 10
        : null;

    return {
      school,
      student,
      curriculum,
      grades,
      reportMeta,
      summary: {
        totalScore: Math.round(totalScore * 10) / 10,
        averageScore,
        rank: rankIdx >= 0 ? rankIdx + 1 : null,
        totalStudentsInClass: classAvgs.length,
        passedCount: scoredGrades.filter((g) => g.passed).length,
        subjectCount: grades.length,
      },
    };
  });

  if (!data) return jsonError("Data rapor siswa tidak ditemukan.", 404);
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin", "wali_kelas"]);
  if (error) return error;

  try {
    const body = await req.json();
    const studentId = Number(body.student_id);
    const classId = Number(body.class_id);
    if (!studentId || !classId) {
      return jsonError("Data siswa dan kelas wajib diisi.");
    }

    await withDbWrite((db) => {
      const school = queryOne<{ academic_year: string; semester: number }>(
        db,
        "SELECT academic_year, semester FROM schools WHERE id = 1"
      );
      const year = String(body.academic_year || school?.academic_year || "2026/2027");
      const semester = Number(body.semester || school?.semester || 1);

      execRun(
        db,
        `INSERT INTO student_reports (
           student_id, class_id, academic_year, semester,
           sick_days, permission_days, absent_days,
           attitude_spiritual, attitude_social, homeroom_note, promotion_status,
           extracurriculars_json, achievements_json, p5_json, updated_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(student_id, class_id, academic_year, semester)
         DO UPDATE SET
           sick_days = excluded.sick_days,
           permission_days = excluded.permission_days,
           absent_days = excluded.absent_days,
           attitude_spiritual = excluded.attitude_spiritual,
           attitude_social = excluded.attitude_social,
           homeroom_note = excluded.homeroom_note,
           promotion_status = excluded.promotion_status,
           extracurriculars_json = excluded.extracurriculars_json,
           achievements_json = excluded.achievements_json,
           p5_json = excluded.p5_json,
           updated_at = datetime('now')`,
        [
          studentId,
          classId,
          year,
          semester,
          Math.max(0, Number(body.sick_days || 0)),
          Math.max(0, Number(body.permission_days || 0)),
          Math.max(0, Number(body.absent_days || 0)),
          String(body.attitude_spiritual || "").trim(),
          String(body.attitude_social || "").trim(),
          String(body.homeroom_note || "").trim(),
          String(body.promotion_status || "Lanjut Semester").trim(),
          JSON.stringify(Array.isArray(body.extracurriculars) ? body.extracurriculars : []),
          JSON.stringify(Array.isArray(body.achievements) ? body.achievements : []),
          JSON.stringify(Array.isArray(body.p5) ? body.p5 : []),
        ]
      );
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Save Report Meta Error]", err);
    return jsonError("Gagal menyimpan catatan wali kelas.", 500);
  }
}
