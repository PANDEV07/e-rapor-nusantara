"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, FileText, Trophy } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type { SchoolClass } from "@/lib/types";

interface LegerData {
  schoolClass: {
    id: number;
    name: string;
    jenjang: string;
    fase: string;
    homeroom_teacher_name: string | null;
  };
  curriculum: { name: string; code: string } | null;
  academicYear: string;
  semester: number;
  subjects: Array<{
    class_subject_id: number;
    code: string;
    name: string;
    kkm: number;
  }>;
  rows: Array<{
    student_id: number;
    nis: string;
    nisn: string;
    name: string;
    gender: string;
    scores: Record<number, { final_score: number | null; predicate: string; passed: boolean }>;
    total: number;
    average: number | null;
    remedialCount: number;
    sick_days: number;
    permission_days: number;
    absent_days: number;
    rank: number;
  }>;
}

function LegerContent() {
  const searchParams = useSearchParams();
  const initialClassId = Number(searchParams.get("classId") || 0);

  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(initialClassId);
  const [leger, setLeger] = useState<LegerData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => {
        const list: SchoolClass[] = d.classes || [];
        setClasses(list);
        if (!initialClassId && list[0]) setSelectedClassId(list[0].id);
      });
  }, [initialClassId]);

  useEffect(() => {
    if (!selectedClassId) return;
    setLoading(true);
    fetch(`/api/leger?classId=${selectedClassId}`)
      .then((r) => r.json())
      .then((d) => {
        setLeger(d);
        setLoading(false);
      });
  }, [selectedClassId]);

  const exportCsv = () => {
    if (!leger) return;
    const headers = [
      "Rank",
      "NIS",
      "Nama Siswa",
      "L/P",
      ...leger.subjects.map((s) => s.code),
      "Jumlah",
      "Rata-Rata",
      "Sakit",
      "Izin",
      "Alpa",
    ];
    const lines = leger.rows.map((r) =>
      [
        r.rank || "-",
        r.nis,
        `"${r.name}"`,
        r.gender,
        ...leger.subjects.map((s) => r.scores[s.class_subject_id]?.final_score ?? ""),
        r.total,
        r.average ?? "",
        r.sick_days,
        r.permission_days,
        r.absent_days,
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leger-kelas-${leger.schoolClass.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Leger Nilai Kelas"
      subtitle="Rekapitulasi nilai seluruh mata pelajaran, rata-rata, peringkat, dan absensi dalam satu kelas"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={exportCsv}
            disabled={!leger}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Ekspor CSV
          </button>
        </div>
      }
    >
      {loading || !leger ? (
        <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <JenjangBadge jenjang={leger.schoolClass.jenjang} />
              <span className="font-bold text-slate-900">
                Kelas {leger.schoolClass.name} ({leger.schoolClass.fase})
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                {leger.curriculum?.name}
              </span>
            </div>
            <div className="text-xs text-slate-500">
              Wali Kelas:{" "}
              <strong className="text-slate-800">
                {leger.schoolClass.homeroom_teacher_name || "—"}
              </strong>{" "}
              • TA {leger.academicYear} (Sem {leger.semester})
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-3 px-3 text-center w-12">Rank</th>
                    <th className="py-3 px-3 text-left min-w-44">Nama Peserta Didik</th>
                    {leger.subjects.map((s) => (
                      <th key={s.class_subject_id} className="py-3 px-2 text-center" title={`${s.name} (KKM ${s.kkm})`}>
                        <div>{s.code}</div>
                        <div className="text-[9px] font-normal text-slate-400">KKM {s.kkm}</div>
                      </th>
                    ))}
                    <th className="py-3 px-2.5 text-center bg-slate-800">Jumlah</th>
                    <th className="py-3 px-2.5 text-center bg-emerald-900">Rata2</th>
                    <th className="py-3 px-2 text-center">S/I/A</th>
                    <th className="py-3 px-3 text-right">Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leger.rows.map((r) => (
                    <tr key={r.student_id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-center font-mono font-bold">
                        {r.rank > 0 && r.rank <= 3 ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            <Trophy className="w-3 h-3" /> {r.rank}
                          </span>
                        ) : (
                          r.rank || "—"
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{r.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">NIS {r.nis}</div>
                      </td>
                      {leger.subjects.map((s) => {
                        const cell = r.scores[s.class_subject_id];
                        const val = cell?.final_score;
                        const low = val !== null && val !== undefined && !cell.passed;
                        return (
                          <td
                            key={s.class_subject_id}
                            className={`py-2.5 px-2 text-center font-mono font-semibold ${
                              low
                                ? "bg-rose-50 text-rose-700"
                                : val !== null && val !== undefined
                                ? "text-slate-800"
                                : "text-slate-300"
                            }`}
                          >
                            {val ?? "—"}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-2.5 text-center font-mono font-bold bg-slate-50 text-slate-800">
                        {r.total || "—"}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono font-extrabold bg-emerald-50/70 text-emerald-800">
                        {r.average ?? "—"}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-slate-500">
                        {r.sick_days}/{r.permission_days}/{r.absent_days}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Link
                          href={`/rapor/${r.student_id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold"
                        >
                          <FileText className="w-3.5 h-3.5" /> Rapor
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Catatan: Sel bernuansa merah menandakan nilai di bawah KKM/KKTP mata pelajaran terkait.
          </p>
        </div>
      )}
    </AppShell>
  );
}

export default function LegerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Memuat leger...</div>}>
      <LegerContent />
    </Suspense>
  );
}
