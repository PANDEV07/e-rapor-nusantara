import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, queryOne, execRun } from "@/lib/db";
import { jsonError, parseCurriculumRow, requireAuth, safeJsonParse } from "@/lib/api-helpers";
import { computeGradeFromScores, generateCompetencyDescription } from "@/lib/grading";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const classSubjectId = Number(searchParams.get("classSubjectId"));
  if (!classSubjectId) {
    return jsonError("Parameter classSubjectId wajib diisi.");
  }

  const data = await withDbRead((db) => {
    const school = queryOne<{ academic_year: string; semester: number }>(
      db,
      "SELECT academic_year, semester FROM schools WHERE id = 1"
    );
    const year = searchParams.get("academicYear") || school?.academic_year || "2026/2027";
    const semester = Number(searchParams.get("semester") || school?.semester || 1);

    const csRow = queryOne<Record<string, unknown>>(
      db,
      `SELECT cs.id, cs.class_id, cs.subject_id, cs.teacher_id, cs.kkm_override, cs.tp_list_json,
              cl.name AS class_name, cl.jenjang, cl.grade_level, cl.fase, cl.curriculum_id,
              s.code AS subject_code, s.name AS subject_name, s.category AS subject_category, s.kkm AS default_kkm,
              u.name AS teacher_name
       FROM class_subjects cs
       JOIN classes cl ON cl.id = cs.class_id
       JOIN subjects s ON s.id = cs.subject_id
       LEFT JOIN users u ON u.id = cs.teacher_id
       WHERE cs.id = ?`,
      [classSubjectId]
    );

    if (!csRow) return null;

    const currRow = queryOne<Record<string, unknown>>(
      db,
      "SELECT * FROM curricula WHERE id = ?",
      [csRow.curriculum_id]
    );
    if (!currRow) return null;

    const curriculum = parseCurriculumRow(currRow);
    const kkm = Number(csRow.kkm_override ?? csRow.default_kkm ?? curriculum.kkm_default);
    const tpList = safeJsonParse<string[]>(csRow.tp_list_json, []);

    const students = queryAll<Record<string, unknown>>(
      db,
      `SELECT st.id AS student_id, st.nis AS student_nis, st.nisn AS student_nisn,
              st.name AS student_name, st.gender AS student_gender,
              g.id AS grade_id, g.scores_json, g.knowledge_score, g.skill_score,
              g.final_score, g.predicate, g.passed, g.tp_high, g.tp_low,
              g.final_description, g.updated_at
       FROM students st
       LEFT JOIN grades g
         ON g.student_id = st.id
        AND g.class_subject_id = ?
        AND g.academic_year = ?
        AND g.semester = ?
       WHERE st.class_id = ? AND st.active = 1
       ORDER BY st.name ASC`,
      [classSubjectId, year, semester, csRow.class_id]
    ).map((r) => ({
      id: r.grade_id ? Number(r.grade_id) : undefined,
      student_id: Number(r.student_id),
      student_nis: String(r.student_nis),
      student_nisn: String(r.student_nisn || ""),
      student_name: String(r.student_name),
      student_gender: String(r.student_gender) as "L" | "P",
      class_subject_id: classSubjectId,
      academic_year: year,
      semester,
      scores: safeJsonParse<Record<string, number | null>>(r.scores_json, {}),
      knowledge_score: r.knowledge_score !== null && r.knowledge_score !== undefined ? Number(r.knowledge_score) : null,
      skill_score: r.skill_score !== null && r.skill_score !== undefined ? Number(r.skill_score) : null,
      final_score: r.final_score !== null && r.final_score !== undefined ? Number(r.final_score) : null,
      predicate: String(r.predicate || "-"),
      passed: Number(r.passed) === 1,
      tp_high: String(r.tp_high || ""),
      tp_low: String(r.tp_low || ""),
      final_description: String(r.final_description || ""),
      updated_at: r.updated_at ? String(r.updated_at) : undefined,
    }));

    return {
      classSubject: {
        id: Number(csRow.id),
        class_id: Number(csRow.class_id),
        class_name: String(csRow.class_name),
        jenjang: String(csRow.jenjang),
        grade_level: Number(csRow.grade_level),
        fase: String(csRow.fase || ""),
        subject_id: Number(csRow.subject_id),
        subject_code: String(csRow.subject_code),
        subject_name: String(csRow.subject_name),
        subject_category: String(csRow.subject_category),
        teacher_id: csRow.teacher_id ? Number(csRow.teacher_id) : null,
        teacher_name: csRow.teacher_name ? String(csRow.teacher_name) : null,
        kkm,
        tp_list: tpList,
      },
      curriculum,
      academicYear: year,
      semester,
      rows: students,
    };
  });

  if (!data) return jsonError("Penugasan mata pelajaran tidak ditemukan.", 404);
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth(["admin", "wali_kelas", "guru_mapel"]);
  if (error) return error;

  try {
    const body = await req.json();
    const classSubjectId = Number(body.classSubjectId);
    const items = Array.isArray(body.rows) ? body.rows : [];

    if (!classSubjectId || items.length === 0) {
      return jsonError("Data nilai tidak valid atau kosong.");
    }

    const savedCount = await withDbWrite((db) => {
      const school = queryOne<{ academic_year: string; semester: number }>(
        db,
        "SELECT academic_year, semester FROM schools WHERE id = 1"
      );
      const year = String(body.academicYear || school?.academic_year || "2026/2027");
      const semester = Number(body.semester || school?.semester || 1);

      const csRow = queryOne<Record<string, unknown>>(
        db,
        `SELECT cs.id, cs.kkm_override, cs.tp_list_json, cl.curriculum_id,
                s.name AS subject_name, s.kkm AS default_kkm
         FROM class_subjects cs
         JOIN classes cl ON cl.id = cs.class_id
         JOIN subjects s ON s.id = cs.subject_id
         WHERE cs.id = ?`,
        [classSubjectId]
      );
      if (!csRow) throw new Error("NOT_FOUND");

      const currRow = queryOne<Record<string, unknown>>(
        db,
        "SELECT * FROM curricula WHERE id = ?",
        [csRow.curriculum_id]
      );
      if (!currRow) throw new Error("NOT_FOUND");

      const curriculum = parseCurriculumRow(currRow);
      const kkm = Number(csRow.kkm_override ?? csRow.default_kkm ?? curriculum.kkm_default);
      const tpList = safeJsonParse<string[]>(csRow.tp_list_json, []);
      const subjectName = String(csRow.subject_name);

      let count = 0;
      for (const item of items) {
        const studentId = Number(item.student_id);
        if (!studentId) continue;

        const student = queryOne<{ name: string }>(
          db,
          "SELECT name FROM students WHERE id = ?",
          [studentId]
        );
        if (!student) continue;

        const cleanScores: Record<string, number | null> = {};
        for (const comp of curriculum.components) {
          const val = item.scores?.[comp.key];
          if (val === "" || val === null || val === undefined) {
            cleanScores[comp.key] = null;
          } else {
            const num = Number(val);
            cleanScores[comp.key] = Number.isNaN(num)
              ? null
              : Math.max(0, Math.min(100, Math.round(num * 10) / 10));
          }
        }

        const computed = computeGradeFromScores(cleanScores, curriculum, kkm);
        const tpHigh = String(item.tp_high || "").trim();
        const tpLow = String(item.tp_low || "").trim();
        let finalDesc = String(item.final_description || "").trim();
        if (!finalDesc && computed.final_score !== null) {
          finalDesc = generateCompetencyDescription({
            studentName: student.name,
            subjectName,
            finalScore: computed.final_score,
            kkm,
            curriculum,
            tpHigh,
            tpLow,
            tpList,
          });
        }

        execRun(
          db,
          `INSERT INTO grades (
             student_id, class_subject_id, academic_year, semester,
             scores_json, knowledge_score, skill_score, final_score,
             predicate, passed, tp_high, tp_low, final_description, updated_by, updated_at
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(student_id, class_subject_id, academic_year, semester)
           DO UPDATE SET
             scores_json = excluded.scores_json,
             knowledge_score = excluded.knowledge_score,
             skill_score = excluded.skill_score,
             final_score = excluded.final_score,
             predicate = excluded.predicate,
             passed = excluded.passed,
             tp_high = excluded.tp_high,
             tp_low = excluded.tp_low,
             final_description = excluded.final_description,
             updated_by = excluded.updated_by,
             updated_at = datetime('now')`,
          [
            studentId,
            classSubjectId,
            year,
            semester,
            JSON.stringify(cleanScores),
            computed.knowledge_score,
            computed.skill_score,
            computed.final_score,
            computed.predicate,
            computed.passed ? 1 : 0,
            tpHigh,
            tpLow,
            finalDesc,
            user.id,
          ]
        );
        count++;
      }

      return count;
    });

    return NextResponse.json({ ok: true, savedCount });
  } catch (err) {
    console.error("[Save Grades Error]", err);
    return jsonError("Gagal menyimpan nilai siswa.", 500);
  }
}
