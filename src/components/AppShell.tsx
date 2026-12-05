"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardEdit,
  BookOpenCheck,
  Table2,
  FileText,
  Users,
  School as SchoolIcon,
  Sliders,
  Settings,
  LogOut,
  Menu,
  X,
  Database,
  GraduationCap,
} from "lucide-react";
import type { School, SessionUser } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/grading";

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

const NAV_GROUPS = [
  {
    label: "Utama",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Penilaian & Rapor",
    items: [
      { href: "/nilai", label: "Input Nilai Mapel", icon: ClipboardEdit, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/wali-kelas", label: "Wali Kelas & P5", icon: BookOpenCheck, roles: ["admin", "wali_kelas"] },
      { href: "/leger", label: "Leger Nilai Kelas", icon: Table2, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/rapor", label: "Cetak E-Rapor", icon: FileText, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Data Akademik",
    items: [
      { href: "/siswa", label: "Data Siswa", icon: Users, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/kelas", label: "Kelas & Mapel", icon: SchoolIcon, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/kurikulum", label: "Kurikulum Adaptif", icon: Sliders, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Administrasi",
    items: [
      { href: "/pengaturan", label: "Pengaturan & SQLite", icon: Settings, roles: ["admin"] },
    ],
  },
];

export function JenjangBadge({ jenjang }: { jenjang: string }) {
  const styles: Record<string, string> = {
    SD: "bg-rose-50 text-rose-700 border-rose-200",
    SMP: "bg-blue-50 text-blue-700 border-blue-200",
    SMA: "bg-indigo-50 text-indigo-700 border-indigo-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-md border ${
        styles[jenjang] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {jenjang}
    </span>
  );
}

export default function AppShell({ children, title, subtitle, actions }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (!data.user) {
          router.replace("/login");
          return;
        }
        setUser(data.user);
        setSchool(data.school || null);
        setLoading(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center animate-pulse">
            <GraduationCap className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-500">Memuat E-Rapor Nusantara...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 no-print ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-900/40 shrink-0">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base tracking-tight text-white leading-tight">
                E-Rapor Nusantara
              </h1>
              <p className="text-[11px] text-emerald-300 font-medium truncate">
                SD • SMP • SMA Adaptif
              </p>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* School summary chip */}
        {school && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <p className="text-xs font-semibold text-white truncate">{school.name}</p>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
              <span>TA {school.academic_year}</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                Sem {school.semester === 1 ? "Ganjil" : "Genap"}
              </span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((it) =>
              user ? it.roles.includes(user.role) : false
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer: User & SQLite Badge */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/60 text-[11px] text-slate-300">
            <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Database: SQLite Engine</span>
          </div>
          {user && (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {ROLE_LABELS[user.role] || user.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Keluar"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 no-print">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Buka menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                {title && (
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
