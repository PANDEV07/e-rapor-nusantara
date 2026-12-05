import { NextResponse } from "next/server";
import { withDbRead, withDbWrite, queryAll, execRun } from "@/lib/db";
import { jsonError, parseCurriculumRow, requireAuth } from "@/lib/api-helpers";
import { DEFAULT_GRADING_SCALE } from "@/lib/seed";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const rows = await withDbRead((db) =>
    queryAll<Record<string, unknown>>(
      db,
      `SELECT c.*, (SELECT COUNT(*) FROM classes cl WHERE cl.curriculum_id = c.id) AS class_count
       FROM curricula c
       ORDER BY c.is_default DESC, c.id ASC`
    )
  );

  const curricula = rows.map((r) => ({
    ...parseCurriculumRow(r),
    class_count: Number(r.class_count ?? 0),
  }));

  return NextResponse.json({ curricula });
}

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase().replace(/\s+/g, "-");
    const name = String(body.name || "").trim();
    const type = ["merdeka", "k13", "custom"].includes(body.type) ? body.type : "custom";
    const description = String(body.description || "").trim();
    const kkmDefault = Math.max(0, Math.min(100, Number(body.kkm_default ?? 75)));
    const components = Array.isArray(body.components) ? body.components : [];
    const gradingScale =
      Array.isArray(body.grading_scale) && body.grading_scale.length > 0
        ? body.grading_scale
        : DEFAULT_GRADING_SCALE;

    if (!code || !name) {
      return jsonError("Kode dan nama kurikulum wajib diisi.");
    }
    if (components.length === 0) {
      return jsonError("Minimal harus ada 1 komponen penilaian.");
    }

    const totalWeight = components.reduce(
      (sum: number, c: { weight?: number }) => sum + (Number(c.weight) || 0),
      0
    );
    if (Math.abs(totalWeight - 100) > 0.01) {
      return jsonError(`Total bobot komponen harus 100% (saat ini ${totalWeight}%).`);
    }

    const id = await withDbWrite((db) => {
      const res = execRun(
        db,
        `INSERT INTO curricula (code, name, type, description, kkm_default, components_json, grading_scale_json, show_p5, show_attitude, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          code,
          name,
          type,
          description,
          kkmDefault,
          JSON.stringify(components),
          JSON.stringify(gradingScale),
          body.show_p5 ? 1 : 0,
          body.show_attitude ? 1 : 0,
        ]
      );
      return res.lastInsertRowid;
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return jsonError("Kode kurikulum sudah digunakan.", 409);
    }
    return jsonError("Gagal membuat kurikulum baru.", 500);
  }
}
