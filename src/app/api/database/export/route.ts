import { NextResponse } from "next/server";
import { exportSqliteBytes } from "@/lib/db";
import { requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const { error } = await requireAuth(["admin"]);
  if (error) return error;

  const bytes = await exportSqliteBytes();
  const dateStr = new Date().toISOString().slice(0, 10);

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/x-sqlite3",
      "Content-Disposition": `attachment; filename="erapor-nusantara-${dateStr}.sqlite"`,
      "Cache-Control": "no-store",
    },
  });
}
