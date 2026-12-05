import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, queryOne, execRun } from "@/lib/db";
import { jsonError, requireAuth, safeJsonParse } from "@/lib/api-helpers";
import type { Jenjang, Subject } from "@/lib/types";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const classId = searchParams.get("classId");
  const jenjang = searchParams.get("jenjang");

  const result = await withDbRead((db) => {
    const subjects = queryAll<Subject>(
      db,
      jenjang && ["SD", "SMP", "SMA"].includes(jenjang)
        ? "SELECT * FROM subjects WHERE jenjang = ? ORDER BY category ASC, name ASC"
        : "SELECT * FROM subjects ORDER BY jenjang ASC, category ASC, name ASC",
      jenjang && ["SD", "SMP", "SMA"].includes(jenjang) ? [jenjang] : []
    );

    const csWhere = classId ? "WHERE cs.class_id = ?" : "";
    const csParams = classId ? [Number(classId)] : [];

    const classSubjects = queryAll<Record<string, unknown>>(
      db,
      `SELECT cs.id, cs.class_id, cs.subject_id, cs.teacher_id, cs.kkm_override, cs.tp_list_json,
              cl.name AS class_name, cl.jenjang, cl.grade_level, cl.curriculum_id,
              s.code AS subject_code, s.name AS subject_name, s.category AS subject_category, s.kkm AS default_kkm,
              u.name AS teacher_name
       FROM class_subjects cs
       JOIN classes cl ON cl.id = cs.class_id
       JOIN subjects s ON s.id = cs.subject_id
       LEFT JOIN users u ON u.id = cs.teacher_id
       ${csWhere}
       ORDER BY cl.jenjang ASC, cl.grade_level ASC, cl.name ASC, s.name ASC`,
      csParams
    ).map((r) => ({
      id: Number(r.id),
      class_id: Number(r.class_id),
      class_name: String(r.class_name),
      jenjang: String(r.jenjang) as Jenjang,
      grade_level: Number(r.grade_level),
      curriculum_id: Number(r.curriculum_id),
      subject_id: Number(r.subject_id),
      subject_code: String(r.subject_code),
      subject_name: String(r.subject_name),
      subject_category: String(r.subject_category),
      teacher_id: r.teacher_id ? Number(r.teacher_id) : null,
      teacher_name: r.teacher_name ? String(r.teacher_name) : null,
      kkm: Number(r.kkm_override ?? r.default_kkm ?? 75),
      tp_list: safeJsonParse<string[]>(r.tp_list_json, []),
    }));

    return { subjects, classSubjects };
  });

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin", "wali_kelas"]);
  if (error) return error;

  try {
    const body = await req.json();

    // Mode 1: Create new master subject and optionally attach to class
    if (body.mode === "create_subject") {
      const code = String(body.code || "").trim().toUpperCase();
      const name = String(body.name || "").trim();
      const jenjang: Jenjang = ["SD", "SMP", "SMA"].includes(body.jenjang) ? body.jenjang : "SD";
      const category = ["Wajib", "Pilihan", "Muatan Lokal"].includes(body.category)
        ? body.category
        : "Wajib";
      const kkm = Math.max(0, Math.min(100, Number(body.kkm ?? 75)));
      if (!code || !name) return jsonError("Kode dan nama mata pelajaran wajib diisi.");

      const subjectId = await withDbWrite((db) => {
        const res = execRun(
          db,
          `INSERT INTO subjects (code, name, jenjang, category, kkm, description) VALUES (?, ?, ?, ?, ?, ?)`,
          [code, name, jenjang, category, kkm, String(body.description || "")]
        );
        const sid = res.lastInsertRowid;
        if (body.class_id) {
          execRun(
            db,
            `INSERT OR IGNORE INTO class_subjects (class_id, subject_id, teacher_id, kkm_override, tp_list_json)
             VALUES (?, ?, ?, ?, ?)`,
            [
              Number(body.class_id),
              sid,
              body.teacher_id ? Number(body.teacher_id) : null,
              kkm,
              JSON.stringify([`memahami konsep dasar ${name}`]),
            ]
          );
        }
        return sid;
      });
      return NextResponse.json({ id: subjectId }, { status: 201 });
    }

    // Mode 2: Attach existing subject to class
    const classId = Number(body.class_id);
    const subjectId = Number(body.subject_id);
    if (!classId || !subjectId) {
      return jsonError("Kelas dan mata pelajaran wajib dipilih.");
    }

    const csId = await withDbWrite((db) => {
      const subj = queryOne<{ name: string; kkm: number }>(
        db,
        "SELECT name, kkm FROM subjects WHERE id = ?",
        [subjectId]
      );
      const kkm = body.kkm !== undefined ? Number(body.kkm) : (subj?.kkm ?? 75);
      const tpList = Array.isArray(body.tp_list)
        ? body.tp_list
        : [`memahami materi inti ${subj?.name || "mata pelajaran"}`];

      const res = execRun(
        db,
        `INSERT INTO class_subjects (class_id, subject_id, teacher_id, kkm_override, tp_list_json)
         VALUES (?, ?, ?, ?, ?)`,
        [
          classId,
          subjectId,
          body.teacher_id ? Number(body.teacher_id) : null,
          kkm,
          JSON.stringify(tpList),
        ]
      );
      return res.lastInsertRowid;
    });

    return NextResponse.json({ id: csId }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return jsonError("Mata pelajaran tersebut sudah terdaftar di kelas ini.", 409);
    }
    return jsonError("Gagal menambahkan mata pelajaran.", 500);
  }
}

export async function PUT(req: Request) {
  const { error } = await requireAuth(["admin", "wali_kelas", "guru_mapel"]);
  if (error) return error;

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return jsonError("ID penugasan mata pelajaran tidak valid.");

    const kkm = Math.max(0, Math.min(100, Number(body.kkm ?? 75)));
    const tpList = Array.isArray(body.tp_list)
      ? body.tp_list.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    await withDbWrite((db) => {
      if (body.teacher_id !== undefined) {
        execRun(
          db,
          `UPDATE class_subjects SET teacher_id = ?, kkm_override = ?, tp_list_json = ? WHERE id = ?`,
          [body.teacher_id ? Number(body.teacher_id) : null, kkm, JSON.stringify(tpList), id]
        );
      } else {
        execRun(
          db,
          `UPDATE class_subjects SET kkm_override = ?, tp_list_json = ? WHERE id = ?`,
          [kkm, JSON.stringify(tpList), id]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Update ClassSubject Error]", err);
    return jsonError("Gagal memperbarui pengaturan mata pelajaran.", 500);
  }
}

export async function DELETE(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) return jsonError("ID tidak valid.");

  await withDbWrite((db) => {
    execRun(db, "DELETE FROM class_subjects WHERE id = ?", [id]);
  });
  return NextResponse.json({ ok: true });
}
