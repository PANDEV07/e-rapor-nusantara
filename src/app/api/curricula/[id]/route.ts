import { NextResponse } from "next/server";
import { withDbWrite, queryOne, execRun } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!id) return jsonError("ID kurikulum tidak valid.");

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const type = ["merdeka", "k13", "custom"].includes(body.type) ? body.type : "custom";
    const description = String(body.description || "").trim();
    const kkmDefault = Math.max(0, Math.min(100, Number(body.kkm_default ?? 75)));
    const components = Array.isArray(body.components) ? body.components : [];
    const gradingScale = Array.isArray(body.grading_scale) ? body.grading_scale : [];

    if (!name || components.length === 0) {
      return jsonError("Nama kurikulum dan minimal 1 komponen wajib diisi.");
    }
    const totalWeight = components.reduce(
      (sum: number, c: { weight?: number }) => sum + (Number(c.weight) || 0),
      0
    );
    if (Math.abs(totalWeight - 100) > 0.01) {
      return jsonError(`Total bobot komponen harus 100% (saat ini ${totalWeight}%).`);
    }

    await withDbWrite((db) => {
      execRun(
        db,
        `UPDATE curricula
         SET name = ?, type = ?, description = ?, kkm_default = ?,
             components_json = ?, grading_scale_json = ?, show_p5 = ?, show_attitude = ?
         WHERE id = ?`,
        [
          name,
          type,
          description,
          kkmDefault,
          JSON.stringify(components),
          JSON.stringify(gradingScale),
          body.show_p5 ? 1 : 0,
          body.show_attitude ? 1 : 0,
          id,
        ]
      );
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Curriculum Update Error]", err);
    return jsonError("Gagal memperbarui kurikulum.", 500);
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
  if (!id) return jsonError("ID kurikulum tidak valid.");

  try {
    await withDbWrite((db) => {
      const used = queryOne<{ cnt: number }>(
        db,
        "SELECT COUNT(*) AS cnt FROM classes WHERE curriculum_id = ?",
        [id]
      );
      if (used && Number(used.cnt) > 0) {
        throw new Error("IN_USE");
      }
      execRun(db, "DELETE FROM curricula WHERE id = ?", [id]);
    });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "IN_USE") {
      return jsonError("Kurikulum sedang digunakan oleh kelas aktif. Pindahkan kelas ke kurikulum lain terlebih dahulu.", 400);
    }
    return jsonError("Gagal menghapus kurikulum.", 500);
  }
}
