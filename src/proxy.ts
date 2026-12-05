import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "./lib/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("erapor_session")?.value;
  const user = verifySessionToken(token);

  if (pathname === "/login") {
    if (user) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/nilai/:path*",
    "/wali-kelas/:path*",
    "/leger/:path*",
    "/rapor/:path*",
    "/siswa/:path*",
    "/kelas/:path*",
    "/kurikulum/:path*",
    "/pengaturan/:path*",
  ],
};
