import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, execRun } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";
import type { Student } from "@/lib/types";

export async function GET(req: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const classId = searchParams.get("classId");
  const jenjang = searchParams.get("jenjang");
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const students = await withDbRead((db) => {
    const conditions: string[] = ["s.active = 1"];
    const params: unknown[] = [];

    if (classId) {
      conditions.push("s.class_id = ?");
      params.push(Number(classId));
    }
    if (jenjang && ["SD", "SMP", "SMA"].includes(jenjang)) {
      conditions.push("cl.jenjang = ?");
      params.push(jenjang);
    }
    if (search) {
      conditions.push("(lower(s.name) LIKE ? OR lower(s.nis) LIKE ? OR lower(s.nisn) LIKE ?)");
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    return queryAll<Student>(
      db,
      `SELECT s.*, cl.name AS class_name, cl.jenjang, cl.grade_level, cl.fase
       FROM students s
       JOIN classes cl ON cl.id = s.class_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY cl.jenjang ASC, cl.grade_level ASC, cl.name ASC, s.name ASC`,
      params
    );
  });

  return NextResponse.json({ students });
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin", "wali_kelas"]);
  if (error) return error;

  try {
    const body = await req.json();
    const items = Array.isArray(body.students) ? body.students : [body];

    if (items.length === 0) {
      return jsonError("Data siswa kosong.");
    }

    const insertedIds = await withDbWrite((db) => {
      const ids: number[] = [];
      for (const item of items) {
        const name = String(item.name || "").trim();
        const nis = String(item.nis || "").trim();
        const classId = Number(item.class_id);
        if (!name || !nis || !classId) continue;

        const gender = item.gender === "P" ? "P" : "L";
        const res = execRun(
          db,
          `INSERT INTO students (nis, nisn, name, gender, birth_place, birth_date, parent_name, address, class_id, active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            nis,
            String(item.nisn || "").trim(),
            name,
            gender,
            String(item.birth_place || "").trim(),
            String(item.birth_date || "").trim(),
            String(item.parent_name || "").trim(),
            String(item.address || "").trim(),
            classId,
          ]
        );
        ids.push(res.lastInsertRowid);
      }
      return ids;
    });

    if (insertedIds.length === 0) {
      return jsonError("Tidak ada data siswa valid yang disimpan (pastikan NIS, Nama, dan Kelas terisi).");
    }

    return NextResponse.json({ count: insertedIds.length, ids: insertedIds }, { status: 201 });
  } catch (err) {
    console.error("[Create Student Error]", err);
    return jsonError("Gagal menyimpan data siswa.", 500);
  }
}
