import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import type { Curriculum, CurriculumComponent, GradingScaleItem, SessionUser, UserRole } from "./types";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireAuth(
  allowedRoles?: UserRole[]
): Promise<{ user: SessionUser; error: null } | { user: null; error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Anda tidak memiliki hak akses untuk tindakan ini." },
        { status: 403 }
      ),
    };
  }
  return { user, error: null };
}

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function parseCurriculumRow(row: Record<string, unknown>): Curriculum {
  return {
    id: Number(row.id),
    code: String(row.code || ""),
    name: String(row.name || ""),
    type: String(row.type || "merdeka") as Curriculum["type"],
    description: String(row.description || ""),
    kkm_default: Number(row.kkm_default ?? 75),
    components: safeJsonParse<CurriculumComponent[]>(row.components_json, []),
    grading_scale: safeJsonParse<GradingScaleItem[]>(row.grading_scale_json, []),
    show_p5: Number(row.show_p5) === 1,
    show_attitude: Number(row.show_attitude) === 1,
    is_default: Number(row.is_default) === 1,
  };
}
