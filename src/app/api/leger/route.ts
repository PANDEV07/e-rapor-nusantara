import { NextResponse } from "next/server";
import { withDbRead, queryAll, queryOne } from "@/lib/db";
import { jsonError, parseCurriculumRow, requireAuth } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const classId = Number(searchParams.get("classId"));
  if (!classId) return jsonError("Parameter classId wajib diisi.");

  const data = await withDbRead((db) => {
    const school = queryOne<{ academic_year: string; semester: number; name: string }>(
      db,
      "SELECT academic_year, semester, name FROM schools WHERE id = 1"
    );
    const year = searchParams.get("academicYear") || school?.academic_year || "2026/2027";
    const semester = Number(searchParams.get("semester") || school?.semester || 1);

    const schoolClass = queryOne<Record<string, unknown>>(
      db,
      `SELECT cl.*, u.name AS homeroom_teacher_name
       FROM classes cl
       LEFT JOIN users u ON u.id = cl.homeroom_teacher_id
       WHERE cl.id = ?`,
      [classId]
    );
    if (!schoolClass) return null;

    const currRow = queryOne<Record<string, unknown>>(
      db,
      "SELECT * FROM curricula WHERE id = ?",
      [schoolClass.curriculum_id]
    );
    const curriculum = currRow ? parseCurriculumRow(currRow) : null;

    const subjects = queryAll<{
      class_subject_id: number;
      code: string;
      name: string;
      kkm: number;
    }>(
      db,
      `SELECT cs.id AS class_subject_id, s.code, s.name, COALESCE(cs.kkm_override, s.kkm) AS kkm
       FROM class_subjects cs
       JOIN subjects s ON s.id = cs.subject_id
       WHERE cs.class_id = ?
       ORDER BY CASE s.category WHEN 'Wajib' THEN 1 WHEN 'Pilihan' THEN 2 ELSE 3 END, s.name ASC`,
      [classId]
    );

    const students = queryAll<{
      id: number;
      nis: string;
      nisn: string;
      name: string;
      gender: string;
      sick_days: number | null;
      permission_days: number | null;
      absent_days: number | null;
    }>(
      db,
      `SELECT st.id, st.nis, st.nisn, st.name, st.gender,
              sr.sick_days, sr.permission_days, sr.absent_days
       FROM students st
       LEFT JOIN student_reports sr
         ON sr.student_id = st.id
        AND sr.class_id = st.class_id
        AND sr.academic_year = ?
        AND sr.semester = ?
       WHERE st.class_id = ? AND st.active = 1
       ORDER BY st.name ASC`,
      [year, semester, classId]
    );

    const grades = queryAll<{
      student_id: number;
      class_subject_id: number;
      final_score: number | null;
      predicate: string;
      passed: number;
    }>(
      db,
      `SELECT g.student_id, g.class_subject_id, g.final_score, g.predicate, g.passed
       FROM grades g
       JOIN class_subjects cs ON cs.id = g.class_subject_id
       WHERE cs.class_id = ? AND g.academic_year = ? AND g.semester = ?`,
      [classId, year, semester]
    );

    const gradeMap = new Map<string, { final_score: number | null; predicate: string; passed: boolean }>();
    for (const g of grades) {
      gradeMap.set(`${g.student_id}:${g.class_subject_id}`, {
        final_score: g.final_score !== null ? Number(g.final_score) : null,
        predicate: g.predicate,
        passed: Number(g.passed) === 1,
      });
    }

    const rows = students.map((st) => {
      const subjectScores: Record<number, { final_score: number | null; predicate: string; passed: boolean }> = {};
      let total = 0;
      let count = 0;
      let remedialCount = 0;

      for (const subj of subjects) {
        const entry = gradeMap.get(`${st.id}:${subj.class_subject_id}`) || {
          final_score: null,
          predicate: "-",
          passed: false,
        };
        subjectScores[subj.class_subject_id] = entry;
        if (entry.final_score !== null) {
          total += entry.final_score;
          count++;
          if (!entry.passed) remedialCount++;
        }
      }

      return {
        student_id: st.id,
        nis: st.nis,
        nisn: st.nisn,
        name: st.name,
        gender: st.gender,
        scores: subjectScores,
        total: Math.round(total * 10) / 10,
        average: count > 0 ? Math.round((total / count) * 10) / 10 : null,
        remedialCount,
        sick_days: Number(st.sick_days ?? 0),
        permission_days: Number(st.permission_days ?? 0),
        absent_days: Number(st.absent_days ?? 0),
        rank: 0,
      };
    });

    // Assign ranking based on average score descending
    const ranked = [...rows].sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
    ranked.forEach((r, idx) => {
      r.rank = r.average !== null ? idx + 1 : 0;
    });

    return {
      schoolClass,
      curriculum,
      academicYear: year,
      semester,
      subjects,
      rows,
    };
  });

  if (!data) return jsonError("Kelas tidak ditemukan.", 404);
  return NextResponse.json(data);
}
