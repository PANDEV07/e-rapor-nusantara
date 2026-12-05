"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardEdit, Table2, FileText, Database } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";

interface DashboardData {
  sqliteVersion: string;
  storageMode: "vercel-blob" | "local-sqlite";
  kpis: {
    totalStudents: number;
    totalClasses: number;
    teacherCount: number;
    curriculumCount: number;
    averageScore: number;
    completionRate: number;
    passRate: number;
    totalGradedCells: number;
    totalExpectedCells: number;
  };
  classStats: Array<{
    id: number;
    name: string;
    jenjang: string;
    grade_level: number;
    fase: string;
    curriculum_name: string;
    curriculum_type: string;
    homeroom_teacher_name: string | null;
    student_count: number;
    subject_count: number;
    graded_cells: number;
    avg_score: number | null;
    passed_cells: number;
  }>;
  predicateDist: Array<{ predicate: string; count: number }>;
  jenjangSummary: Array<{ jenjang: string; classes: number; students: number }>;
}

export default function DashboardPage() {
  const [jenjang, setJenjang] = useState<"ALL" | "SD" | "SMP" | "SMA">("ALL");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const q = jenjang === "ALL" ? "" : `?jenjang=${jenjang}`;
    fetch(`/api/dashboard${q}`)
      .then(async (r) => {
        if (!r.ok) return null;
        return (await r.json()) as DashboardData;
      })
      .then((d) => {
        if (!active) return;
        if (d && d.kpis) {
          setData(d);
        } else {
          setData(null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setData(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [jenjang]);

  const predOrder = ["A", "B", "C", "D"];
  const predMap = new Map<string, number>(
    (data?.predicateDist || []).map((p) => [p.predicate, Number(p.count)])
  );
  const totalPred = predOrder.reduce((s, k) => s + (predMap.get(k) || 0), 0);

  return (
    <AppShell
      title="Dashboard akademik"
      subtitle="Ringkasan pencatatan nilai, ketuntasan KKM atau KKTP, dan progres e-Rapor lintas jenjang"
      actions={
        <div className="flex items-center border border-rule bg-paper" role="group" aria-label="Filter jenjang">
          {(["ALL", "SD", "SMP", "SMA"] as const).map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setJenjang(j)}
              className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                jenjang === j
                  ? "bg-ink text-paper"
                  : "bg-paper text-ink-2 hover:bg-paper-2 hover:text-mark"
              }`}
            >
              {j === "ALL" ? "Semua jenjang" : j}
            </button>
          ))}
        </div>
      }
    >
      {loading || !data ? (
        <div className="space-y-6">
          <div className="h-24 bg-paper-2 motion-safe:animate-pulse" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-paper-2 motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Ultramarine Status Band (Grid flat field, no gradient) */}
          <section className="hm-field p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="num">
                  SQLite v{data.sqliteVersion} ({data.storageMode === "vercel-blob" ? "Vercel Private Blob" : "Berkas SQLite lokal"})
                </span>
              </div>
              <p className="text-sm text-field-ink/90 max-w-2xl">
                {data.kpis.curriculumCount} template kurikulum aktif (Kurikulum Merdeka, K13, dan kustom) siap dipakai dari SD sampai SMA.
              </p>
            </div>
            <Link
              href="/nilai"
              className="hm-btn-primary shrink-0"
            >
              <ClipboardEdit className="w-4 h-4" aria-hidden="true" />
              Mulai input nilai
            </Link>
          </section>

          {/* Hairline-parted Stat Row (no boxed icon cards) */}
          <section
            aria-label="Statistik utama"
            className="grid sm:grid-cols-2 lg:grid-cols-4 border-t-2 border-b border-ink"
          >
            <div className="py-5 sm:pr-6 lg:border-r border-rule">
              <p className="text-sm font-medium text-muted">Total siswa aktif</p>
              <p className="mt-2 font-display text-4xl font-bold text-ink num leading-none">
                {data.kpis.totalStudents}
              </p>
              <p className="mt-2 text-xs text-muted num">
                Tersebar di {data.kpis.totalClasses} rombongan belajar
              </p>
            </div>

            <div className="py-5 sm:px-6 border-t sm:border-t-0 lg:border-r border-rule">
              <p className="text-sm font-medium text-muted">Rata-rata nilai</p>
              <p className="mt-2 font-display text-4xl font-bold text-ink num leading-none">
                {data.kpis.averageScore || "-"}
              </p>
              <p className="mt-2 text-xs text-muted num">
                Dari {data.kpis.totalGradedCells} catatan nilai tersimpan
              </p>
            </div>

            <div className="py-5 sm:pr-6 lg:px-6 border-t lg:border-t-0 lg:border-r border-rule">
              <p className="text-sm font-medium text-muted">Ketuntasan KKM atau KKTP</p>
              <p className="mt-2 font-display text-4xl font-bold text-ink num leading-none">
                {data.kpis.passRate}%
              </p>
              <div className="mt-3 h-1.5 bg-paper-3">
                <div
                  className="h-full bg-field"
                  style={{ width: `${data.kpis.passRate}%` }}
                />
              </div>
            </div>

            <div className="py-5 sm:pl-6 border-t lg:border-t-0 border-rule">
              <p className="text-sm font-medium text-muted">Progres input rapor</p>
              <p className="mt-2 font-display text-4xl font-bold text-ink num leading-none">
                {data.kpis.completionRate}%
              </p>
              <p className="mt-2 text-xs text-muted num">
                {data.kpis.totalGradedCells} dari {data.kpis.totalExpectedCells} nilai mapel
              </p>
            </div>
          </section>

          {/* Main Grid: Class Progress Table + Predicate Distribution */}
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            {/* Class Progress Table */}
            <section className="lg:col-span-8 space-y-4 min-w-0">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Progres rombongan belajar
                  </h2>
                  <p className="text-sm text-muted mt-0.5">
                    Kurikulum kelas, rata-rata nilai, dan kelengkapan input per rombel
                  </p>
                </div>
                <Link href="/kelas" className="hm-link-action">
                  Kelola kelas
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="hm-table">
                  <thead>
                    <tr>
                      <th>Kelas</th>
                      <th>Kurikulum</th>
                      <th>Wali kelas</th>
                      <th className="text-right">Siswa</th>
                      <th className="text-right">Rata-rata</th>
                      <th className="text-right">Progres</th>
                      <th className="text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.classStats.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-muted">
                          Belum ada kelas pada jenjang ini.
                        </td>
                      </tr>
                    ) : (
                      data.classStats.map((cls) => {
                        const expected = Number(cls.student_count) * Number(cls.subject_count);
                        const pct = expected > 0 ? Math.round((Number(cls.graded_cells) / expected) * 100) : 0;
                        return (
                          <tr key={cls.id}>
                            <td className="whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <JenjangBadge jenjang={cls.jenjang} />
                                <span className="font-semibold text-ink">Kelas {cls.name}</span>
                                <span className="text-xs text-muted">({cls.fase})</span>
                              </div>
                            </td>
                            <td className="text-ink-2">{cls.curriculum_name}</td>
                            <td className="text-muted">
                              {cls.homeroom_teacher_name || "Belum ditentukan"}
                            </td>
                            <td className="text-right num font-medium text-ink">
                              {cls.student_count}
                            </td>
                            <td className="text-right num font-bold text-ink">
                              {cls.avg_score ?? "-"}
                            </td>
                            <td className="text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <div className="w-16 h-1.5 bg-paper-3">
                                  <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="num text-xs font-semibold text-ink">{pct}%</span>
                              </div>
                            </td>
                            <td className="text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-3">
                                <Link
                                  href={`/leger?classId=${cls.id}`}
                                  className="hm-link-action text-xs"
                                  title="Lihat leger kelas"
                                >
                                  <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Leger
                                </Link>
                                <Link
                                  href={`/rapor?classId=${cls.id}`}
                                  className="hm-link-action text-xs"
                                  title="Cetak rapor kelas"
                                >
                                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                                  Rapor
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Right Column: Predicate Distribution & Quick Directory */}
            <aside className="lg:col-span-4 space-y-8 min-w-0">
              <div className="hm-well p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Distribusi predikat nilai
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Sebaran capaian seluruh siswa pada semester berjalan
                  </p>
                </div>
                <div className="space-y-3.5">
                  {[
                    { key: "A", label: "Predikat A (Sangat baik)", bar: "bg-field" },
                    { key: "B", label: "Predikat B (Baik)", bar: "bg-ink" },
                    { key: "C", label: "Predikat C (Cukup)", bar: "bg-muted" },
                    { key: "D", label: "Predikat D (Perlu bimbingan)", bar: "bg-mark" },
                  ].map((item) => {
                    const cnt = predMap.get(item.key) || 0;
                    const pct = totalPred > 0 ? Math.round((cnt / totalPred) * 100) : 0;
                    return (
                      <div key={item.key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-ink-2">{item.label}</span>
                          <span className="num font-semibold text-ink">
                            {cnt} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-paper-3">
                          <div className={`h-full ${item.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold text-ink">Akses cepat guru</h2>
                <div className="divide-y divide-rule border-t border-b border-rule">
                  {[
                    { href: "/nilai", title: "Input nilai mapel", sub: "Buku nilai per komponen dan TP" },
                    { href: "/kurikulum", title: "Kurikulum adaptif", sub: "Merdeka, K13, atau kustom" },
                    { href: "/leger", title: "Leger nilai kelas", sub: "Rekap nilai, peringkat, dan ekspor CSV" },
                    { href: "/rapor", title: "Cetak e-Rapor", sub: "Format A4 resmi siap simpan PDF" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="py-3 flex items-center justify-between gap-4 hover:bg-paper-2 px-2 transition-colors group"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink group-hover:text-mark transition-colors">
                          {item.title}
                        </p>
                        <p className="text-xs text-muted">{item.sub}</p>
                      </div>
                      <span className="text-xs font-semibold text-muted group-hover:text-mark transition-colors">
                        Buka
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
