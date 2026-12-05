"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileText, Printer, ArrowRight } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type { SchoolClass, Student } from "@/lib/types";

function RaporSelectorContent() {
  const searchParams = useSearchParams();
  const initialClassId = Number(searchParams.get("classId") || 0);

  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(initialClassId);
  const [students, setStudents] = useState<Student[]>([]);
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
    fetch(`/api/students?classId=${selectedClassId}`)
      .then((r) => r.json())
      .then((d) => {
        setStudents(d.students || []);
        setLoading(false);
      });
  }, [selectedClassId]);

  const activeClass = classes.find((c) => c.id === selectedClassId) || null;

  return (
    <AppShell
      title="Cetak E-Rapor Resmi"
      subtitle="Pilih kelas dan peserta didik untuk melihat pratinjau serta mencetak rapor format A4/PDF"
    >
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold text-slate-600 uppercase">Pilih Kelas:</label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="px-3.5 py-2 text-sm font-semibold rounded-xl border border-slate-300 bg-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name} ({c.fase}) — {c.curriculum_name}
              </option>
            ))}
          </select>
        </div>
        {activeClass && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <JenjangBadge jenjang={activeClass.jenjang} />
            <span>Kurikulum: <strong className="text-slate-800">{activeClass.curriculum_name}</strong></span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
          Belum ada siswa di kelas ini.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {students.map((st, idx) => (
            <div
              key={st.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-slate-400">#{idx + 1}</span>
                  {st.jenjang && <JenjangBadge jenjang={st.jenjang} />}
                </div>
                <h3 className="mt-2 font-bold text-slate-900 text-base">{st.name}</h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  NIS {st.nis} • NISN {st.nisn || "—"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Orang Tua/Wali: {st.parent_name || "—"}
                </p>
              </div>
              <Link
                href={`/rapor/${st.id}`}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4" />
                Buka &amp; Cetak E-Rapor
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-3">
        <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
        <p>
          <strong>Tips Cetak PDF:</strong> Format E-Rapor otomatis menyesuaikan kurikulum kelas (Kurikulum Merdeka menampilkan Capaian Kompetensi &amp; Projek P5; Kurikulum 2013 menampilkan Nilai Pengetahuan KI-3, Keterampilan KI-4, dan Sikap KI-1/KI-2).
        </p>
      </div>
    </AppShell>
  );
}

export default function RaporPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Memuat daftar rapor...</div>}>
      <RaporSelectorContent />
    </Suspense>
  );
}
