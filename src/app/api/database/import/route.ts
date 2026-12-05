import { NextResponse } from "next/server";
import { importSqliteBytes } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("File database .sqlite wajib diunggah.");
    }
    if (file.size > 4 * 1024 * 1024) {
      return jsonError("Ukuran file maksimal 4 MB.");
    }

    const arrayBuffer = await file.arrayBuffer();
    await importSqliteBytes(new Uint8Array(arrayBuffer));
    return NextResponse.json({
      ok: true,
      message: "Database SQLite berhasil dipulihkan dan disinkronkan.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memulihkan file SQLite.";
    return jsonError(msg, 400);
  }
}
