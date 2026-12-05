import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { withDbRead, queryOne } from "@/lib/db";
import type { School } from "@/lib/types";

export async function GET() {
  const user = await getSessionUser();
  const school = await withDbRead((db) =>
    queryOne<School>(db, "SELECT * FROM schools WHERE id = 1")
  );
  return NextResponse.json({ user, school });
}
