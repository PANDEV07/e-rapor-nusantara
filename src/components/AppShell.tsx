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
    label: "Ringkasan",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Penilaian dan rapor",
    items: [
      { href: "/nilai", label: "Input nilai mapel", icon: ClipboardEdit, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/wali-kelas", label: "Wali kelas dan P5", icon: BookOpenCheck, roles: ["admin", "wali_kelas"] },
      { href: "/leger", label: "Leger nilai kelas", icon: Table2, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/rapor", label: "Cetak e-Rapor", icon: FileText, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Data akademik",
    items: [
      { href: "/siswa", label: "Data siswa", icon: Users, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/kelas", label: "Kelas dan mapel", icon: SchoolIcon, roles: ["admin", "wali_kelas", "guru_mapel"] },
      { href: "/kurikulum", label: "Kurikulum adaptif", icon: Sliders, roles: ["admin", "wali_kelas", "guru_mapel"] },
    ],
  },
  {
    label: "Administrasi",
    items: [
      { href: "/pengaturan", label: "Pengaturan dan SQLite", icon: Settings, roles: ["admin"] },
    ],
  },
];

export function JenjangBadge({ jenjang }: { jenjang: string }) {
  const styles: Record<string, string> = {
    SD: "bg-mark text-mark-ink",
    SMP: "bg-field text-field-ink",
    SMA: "bg-ink text-paper",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
        styles[jenjang] || "bg-paper-3 text-ink"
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
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="flex items-center gap-3">
          <div className="hm-wordmark-mark" aria-hidden="true" />
          <p className="text-sm font-medium text-muted">Memuat E-Rapor Nusantara…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-ink/50 z-40 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Swiss Index Rail */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-paper-2 text-ink border-r border-rule flex flex-col transition-transform duration-200 no-print ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-rule">
          <Link href="/" className="hm-wordmark" aria-label="Beranda E-Rapor Nusantara">
            <span className="hm-wordmark-mark" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-bold text-ink">E-Rapor</span>
              <span className="font-normal text-ink-2">Nusantara</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 text-ink hover:text-mark transition-colors"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* School context block */}
        {school && (
          <div className="px-5 py-4 border-b border-rule bg-paper">
            <p className="text-sm font-semibold text-ink truncate">{school.name}</p>
            <div className="mt-1 flex items-center justify-between text-xs text-muted num">
              <span>TA {school.academic_year}</span>
              <span className="font-medium text-ink">
                Semester {school.semester === 1 ? "Ganjil" : "Genap"}
              </span>
            </div>
          </div>
        )}

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Navigasi utama">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((it) =>
              user ? it.roles.includes(user.role) : false
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-3 mb-2 text-xs font-medium text-muted">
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
                        className={`flex items-center gap-3 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                          isActive
                            ? "bg-ink text-paper"
                            : "text-ink-2 hover:bg-paper-3 hover:text-mark"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer: SQLite indicator & User */}
        <div className="p-4 border-t border-rule bg-paper space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Database className="w-3.5 h-3.5 text-field shrink-0" aria-hidden="true" />
            <span className="truncate">SQLite Engine aktif</span>
          </div>
          {user && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-rule">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">{user.name}</p>
                <p className="text-xs text-muted truncate">
                  {ROLE_LABELS[user.role] || user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar dari akun"
                aria-label="Keluar dari akun"
                className="p-2 text-ink-2 hover:text-mark transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 bg-paper">
        {/* Solid paper top bar (no glass blur) */}
        <header className="sticky top-0 z-30 bg-paper border-b border-rule px-4 sm:px-6 lg:px-8 py-4 no-print">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 text-ink hover:text-mark transition-colors"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                {title && (
                  <h1 className="text-xl sm:text-2xl font-display font-bold text-ink leading-tight max-w-none">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="text-sm text-muted mt-0.5 max-w-none">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
