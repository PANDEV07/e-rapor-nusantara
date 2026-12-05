"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, FileText } from "lucide-react";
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
    let active = true;
    setLoading(true);
    fetch(`/api/leger?classId=${selectedClassId}`)
      .then(async (r) => (r.ok ? ((await r.json()) as LegerData) : null))
      .then((d) => {
        if (!active) return;
        setLeger(d && d.schoolClass ? d : null);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLeger(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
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
      title="Leger nilai kelas"
      subtitle="Rekapitulasi nilai seluruh mata pelajaran, rata-rata, peringkat, dan absensi dalam satu kelas"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih kelas leger"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="hm-select w-auto min-w-44"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!leger}
            className="hm-btn-primary"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Ekspor CSV
          </button>
        </div>
      }
    >
      {loading || !leger ? (
        <div className="h-64 bg-paper-2 motion-safe:animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="hm-field px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <JenjangBadge jenjang={leger.schoolClass.jenjang} />
              <span className="font-display font-bold text-base">
                Kelas {leger.schoolClass.name} ({leger.schoolClass.fase})
              </span>
              <span className="text-xs px-2 py-0.5 bg-paper/15 font-medium">
                {leger.curriculum?.name}
              </span>
            </div>
            <div className="text-xs text-field-ink/90 num">
              Wali kelas: <strong>{leger.schoolClass.homeroom_teacher_name || "-"}</strong>, TA {leger.academicYear} (Semester {leger.semester})
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="hm-table">
              <thead>
                <tr>
                  <th className="text-center w-14">Rank</th>
                  <th className="min-w-44">Nama peserta didik</th>
                  {leger.subjects.map((s) => (
                    <th
                      key={s.class_subject_id}
                      className="text-center"
                      title={`${s.name} (KKM ${s.kkm})`}
                    >
                      <div>{s.code}</div>
                      <div className="text-xs font-normal text-muted num">KKM {s.kkm}</div>
                    </th>
                  ))}
                  <th className="text-center bg-paper-2">Jumlah</th>
                  <th className="text-center bg-paper-3">Rata-rata</th>
                  <th className="text-center">S/I/A</th>
                  <th className="text-right">Rapor</th>
                </tr>
              </thead>
              <tbody>
                {leger.rows.map((r) => (
                  <tr key={r.student_id}>
                    <td className="text-center num font-bold">
                      {r.rank > 0 && r.rank <= 3 ? (
                        <span className="inline-block px-2 py-0.5 bg-ink text-paper text-xs">
                          {r.rank}
                        </span>
                      ) : (
                        r.rank || "-"
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-ink">{r.name}</div>
                      <div className="text-xs text-muted num">NIS {r.nis}</div>
                    </td>
                    {leger.subjects.map((s) => {
                      const cell = r.scores[s.class_subject_id];
                      const val = cell?.final_score;
                      const low = val !== null && val !== undefined && !cell.passed;
                      return (
                        <td
                          key={s.class_subject_id}
                          className={`text-center num font-semibold ${
                            low
                              ? "bg-mark text-mark-ink"
                              : val !== null && val !== undefined
                              ? "text-ink"
                              : "text-muted"
                          }`}
                        >
                          {val ?? "-"}
                        </td>
                      );
                    })}
                    <td className="text-center num font-bold bg-paper-2 text-ink">
                      {r.total || "-"}
                    </td>
                    <td className="text-center num font-display font-bold bg-paper-3 text-ink">
                      {r.average ?? "-"}
                    </td>
                    <td className="text-center num text-xs text-muted">
                      {r.sick_days}/{r.permission_days}/{r.absent_days}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Link href={`/rapor/${r.student_id}`} className="hm-link-action text-xs">
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        Rapor
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">
            Catatan: Sel berwarna merah menandakan nilai di bawah KKM atau KKTP mata pelajaran terkait.
          </p>
        </div>
      )}
    </AppShell>
  );
}

export default function LegerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Memuat leger…</div>}>
      <LegerContent />
    </Suspense>
  );
}
