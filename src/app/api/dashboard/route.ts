import { NextResponse } from "next/server";
import { withDbRead, queryAll, queryOne, getStorageMode } from "@/lib/db";
import { requireAuth } from "@/lib/api-helpers";
import type { School } from "@/lib/types";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const jenjangFilter = searchParams.get("jenjang");
  const validJenjang =
    jenjangFilter && ["SD", "SMP", "SMA"].includes(jenjangFilter)
      ? jenjangFilter
      : null;

  const data = await withDbRead((db) => {
    const school = queryOne<School>(db, "SELECT * FROM schools WHERE id = 1");
    const year = school?.academic_year || "2026/2027";
    const semester = school?.semester || 1;
    const sqliteVer = queryOne<{ v: string }>(db, "SELECT sqlite_version() AS v")?.v ?? "3.x";

    const jenjangWhere = validJenjang ? "WHERE cl.jenjang = ?" : "";
    const jenjangParams = validJenjang ? [validJenjang] : [];

    const classStats = queryAll<{
      id: number;
      name: string;
      jenjang: string;
      grade_level: number;
      fase: string;
      curriculum_name: string;
      curriculum_type: string;
      homeroom_teacher_name: string | null;
      student_count: number;
      subject_count: number;
      graded_cells: number;
      avg_score: number | null;
      passed_cells: number;
    }>(
      db,
      `SELECT cl.id, cl.name, cl.jenjang, cl.grade_level, cl.fase,
              cu.name AS curriculum_name, cu.type AS curriculum_type,
              u.name AS homeroom_teacher_name,
              (SELECT COUNT(*) FROM students s WHERE s.class_id = cl.id AND s.active = 1) AS student_count,
              (SELECT COUNT(*) FROM class_subjects cs WHERE cs.class_id = cl.id) AS subject_count,
              (SELECT COUNT(*) FROM grades g
               JOIN class_subjects cs ON cs.id = g.class_subject_id
               WHERE cs.class_id = cl.id AND g.academic_year = ? AND g.semester = ? AND g.final_score IS NOT NULL) AS graded_cells,
              (SELECT ROUND(AVG(g.final_score), 1) FROM grades g
               JOIN class_subjects cs ON cs.id = g.class_subject_id
               WHERE cs.class_id = cl.id AND g.academic_year = ? AND g.semester = ? AND g.final_score IS NOT NULL) AS avg_score,
              (SELECT COUNT(*) FROM grades g
               JOIN class_subjects cs ON cs.id = g.class_subject_id
               WHERE cs.class_id = cl.id AND g.academic_year = ? AND g.semester = ? AND g.passed = 1) AS passed_cells
       FROM classes cl
       JOIN curricula cu ON cu.id = cl.curriculum_id
       LEFT JOIN users u ON u.id = cl.homeroom_teacher_id
       ${jenjangWhere}
       ORDER BY CASE cl.jenjang WHEN 'SD' THEN 1 WHEN 'SMP' THEN 2 ELSE 3 END, cl.grade_level ASC, cl.name ASC`,
      [year, semester, year, semester, year, semester, ...jenjangParams]
    );

    const predicateDist = queryAll<{ predicate: string; count: number }>(
      db,
      `SELECT g.predicate, COUNT(*) AS count
       FROM grades g
       JOIN class_subjects cs ON cs.id = g.class_subject_id
       JOIN classes cl ON cl.id = cs.class_id
       WHERE g.academic_year = ? AND g.semester = ? AND g.final_score IS NOT NULL
       ${validJenjang ? "AND cl.jenjang = ?" : ""}
       GROUP BY g.predicate`,
      validJenjang ? [year, semester, validJenjang] : [year, semester]
    );

    const jenjangSummary = queryAll<{ jenjang: string; classes: number; students: number }>(
      db,
      `SELECT cl.jenjang,
              COUNT(DISTINCT cl.id) AS classes,
              COUNT(DISTINCT st.id) AS students
       FROM classes cl
       LEFT JOIN students st ON st.class_id = cl.id AND st.active = 1
       GROUP BY cl.jenjang`
    );

    const teacherCount = queryOne<{ c: number }>(db, "SELECT COUNT(*) AS c FROM users WHERE active = 1")?.c ?? 0;
    const curriculumCount = queryOne<{ c: number }>(db, "SELECT COUNT(*) AS c FROM curricula")?.c ?? 0;

    const totalStudents = classStats.reduce((s, c) => s + Number(c.student_count), 0);
    const totalExpectedCells = classStats.reduce(
      (s, c) => s + Number(c.student_count) * Number(c.subject_count),
      0
    );
    const totalGradedCells = classStats.reduce((s, c) => s + Number(c.graded_cells), 0);
    const totalPassedCells = classStats.reduce((s, c) => s + Number(c.passed_cells), 0);

    const avgAllRow = queryOne<{ avg_val: number | null }>(
      db,
      `SELECT ROUND(AVG(g.final_score), 1) AS avg_val
       FROM grades g
       JOIN class_subjects cs ON cs.id = g.class_subject_id
       JOIN classes cl ON cl.id = cs.class_id
       WHERE g.academic_year = ? AND g.semester = ? AND g.final_score IS NOT NULL
       ${validJenjang ? "AND cl.jenjang = ?" : ""}`,
      validJenjang ? [year, semester, validJenjang] : [year, semester]
    );

    return {
      user,
      school,
      sqliteVersion: sqliteVer,
      storageMode: getStorageMode(),
      kpis: {
        totalStudents,
        totalClasses: classStats.length,
        teacherCount: Number(teacherCount),
        curriculumCount: Number(curriculumCount),
        averageScore: avgAllRow?.avg_val ?? 0,
        completionRate:
          totalExpectedCells > 0
            ? Math.round((totalGradedCells / totalExpectedCells) * 100)
            : 0,
        passRate:
          totalGradedCells > 0
            ? Math.round((totalPassedCells / totalGradedCells) * 100)
            : 0,
        totalGradedCells,
        totalExpectedCells,
      },
      classStats,
      predicateDist,
      jenjangSummary,
    };
  });

  return NextResponse.json(data);
}
