"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  School as SchoolIcon,
  Award,
  CheckCircle2,
  ClipboardEdit,
  Table2,
  FileText,
  Sliders,
  Database,
  ArrowUpRight,
} from "lucide-react";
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
    setLoading(true);
    const q = jenjang === "ALL" ? "" : `?jenjang=${jenjang}`;
    fetch(`/api/dashboard${q}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [jenjang]);

  const predOrder = ["A", "B", "C", "D"];
  const predMap = new Map<string, number>(
    (data?.predicateDist || []).map((p) => [p.predicate, Number(p.count)])
  );
  const totalPred = predOrder.reduce((s, k) => s + (predMap.get(k) || 0), 0);

  return (
    <AppShell
      title="Dashboard Akademik"
      subtitle="Ringkasan pencatatan nilai, ketuntasan KKM/KKTP, dan progres e-Rapor lintas jenjang"
      actions={
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {(["ALL", "SD", "SMP", "SMA"] as const).map((j) => (
            <button
              key={j}
              onClick={() => setJenjang(j)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                jenjang === j
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {j === "ALL" ? "Semua Jenjang" : j}
            </button>
          ))}
        </div>
      }
    >
      {loading || !data ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* SQLite & Storage status banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-900 to-slate-900 text-white">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  SQLite v{data.sqliteVersion} Aktif •{" "}
                  <span className="text-emerald-300">
                    {data.storageMode === "vercel-blob"
                      ? "Tersinkron ke Vercel Private Blob"
                      : "Penyimpanan Lokal (data/erapor.sqlite)"}
                  </span>
                </p>
                <p className="text-xs text-slate-300">
                  {data.kpis.curriculumCount} template kurikulum tersedia (Kurikulum Merdeka, K13, &amp; Kustom) untuk jenjang SD hingga SMA.
                </p>
              </div>
            </div>
            <Link
              href="/nilai"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <ClipboardEdit className="w-4 h-4" />
              Mulai Input Nilai
            </Link>
          </div>

          {/* KPI Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Total Siswa Aktif
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 font-mono">
                {data.kpis.totalStudents}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Tersebar di {data.kpis.totalClasses} rombongan belajar
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Rata-Rata Nilai
                </span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 font-mono">
                {data.kpis.averageScore || "—"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Dari {data.kpis.totalGradedCells} catatan nilai tersimpan
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Ketuntasan (KKM/KKTP)
                </span>
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 font-mono">
                {data.kpis.passRate}%
              </p>
              <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full"
                  style={{ width: `${data.kpis.passRate}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Progres Input Rapor
                </span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <SchoolIcon className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 font-mono">
                {data.kpis.completionRate}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.kpis.totalGradedCells} / {data.kpis.totalExpectedCells} nilai mapel
              </p>
            </div>
          </div>

          {/* Main Grid: Class Progress + Predicate Distribution */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Class Progress Table */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Progres Rombongan Belajar</h3>
                  <p className="text-xs text-slate-500">
                    Status kurikulum, rata-rata nilai, dan kelengkapan input per kelas
                  </p>
                </div>
                <Link
                  href="/kelas"
                  className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                >
                  Kelola Kelas <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.classStats.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Belum ada kelas pada jenjang ini.
                  </div>
                ) : (
                  data.classStats.map((cls) => {
                    const expected = Number(cls.student_count) * Number(cls.subject_count);
                    const pct = expected > 0 ? Math.round((Number(cls.graded_cells) / expected) * 100) : 0;
                    return (
                      <div
                        key={cls.id}
                        className="p-5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <JenjangBadge jenjang={cls.jenjang} />
                            <span className="font-bold text-slate-900">Kelas {cls.name}</span>
                            <span className="text-xs text-slate-400">({cls.fase})</span>
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 text-emerald-700">
                              {cls.curriculum_name}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Wali Kelas: <span className="font-medium text-slate-700">{cls.homeroom_teacher_name || "Belum ditentukan"}</span> •{" "}
                            {cls.student_count} siswa • {cls.subject_count} mapel
                          </p>
                        </div>

                        <div className="flex items-center gap-5 shrink-0">
                          <div className="text-right">
                            <p className="text-xs text-slate-500">Rata-rata</p>
                            <p className="font-mono font-bold text-slate-900">
                              {cls.avg_score ?? "—"}
                            </p>
                          </div>
                          <div className="w-24">
                            <div className="flex justify-between text-[11px] font-semibold mb-1">
                              <span className="text-slate-500">Input</span>
                              <span className="text-emerald-700">{pct}%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/leger?classId=${cls.id}`}
                              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              title="Lihat Leger Kelas"
                            >
                              <Table2 className="w-4 h-4" />
                            </Link>
                            <Link
                              href={`/rapor?classId=${cls.id}`}
                              className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="Cetak Rapor Kelas"
                            >
                              <FileText className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Predicate Chart + Quick Actions */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-900">Distribusi Predikat Nilai</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Sebaran capaian seluruh siswa pada semester berjalan
                </p>
                <div className="space-y-3">
                  {[
                    { key: "A", label: "A — Sangat Baik", bar: "bg-emerald-500" },
                    { key: "B", label: "B — Baik", bar: "bg-blue-500" },
                    { key: "C", label: "C — Cukup", bar: "bg-amber-500" },
                    { key: "D", label: "D — Perlu Bimbingan", bar: "bg-rose-500" },
                  ].map((item) => {
                    const cnt = predMap.get(item.key) || 0;
                    const pct = totalPred > 0 ? Math.round((cnt / totalPred) * 100) : 0;
                    return (
                      <div key={item.key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <span className="font-mono font-semibold text-slate-900">
                            {cnt} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${item.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-900 mb-3">Akses Cepat Guru</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/nilai"
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                  >
                    <ClipboardEdit className="w-5 h-5 text-emerald-600 mb-1.5" />
                    <p className="text-xs font-bold text-slate-800">Input Nilai</p>
                    <p className="text-[11px] text-slate-500">Per mapel &amp; TP</p>
                  </Link>
                  <Link
                    href="/kurikulum"
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                  >
                    <Sliders className="w-5 h-5 text-blue-600 mb-1.5" />
                    <p className="text-xs font-bold text-slate-800">Kurikulum</p>
                    <p className="text-[11px] text-slate-500">Merdeka / K13 / Kustom</p>
                  </Link>
                  <Link
                    href="/leger"
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                  >
                    <Table2 className="w-5 h-5 text-indigo-600 mb-1.5" />
                    <p className="text-xs font-bold text-slate-800">Leger Kelas</p>
                    <p className="text-[11px] text-slate-500">Rekap &amp; peringkat</p>
                  </Link>
                  <Link
                    href="/rapor"
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                  >
                    <FileText className="w-5 h-5 text-rose-600 mb-1.5" />
                    <p className="text-xs font-bold text-slate-800">Cetak Rapor</p>
                    <p className="text-[11px] text-slate-500">Format PDF / A4</p>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
