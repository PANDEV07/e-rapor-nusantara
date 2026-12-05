"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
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
      title="Cetak e-Rapor resmi"
      subtitle="Pilih kelas dan peserta didik untuk pratinjau serta mencetak rapor format A4 atau PDF"
    >
      <div className="hm-well p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="rapor-class" className="text-sm font-semibold text-ink">
            Pilih kelas
          </label>
          <select
            id="rapor-class"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="hm-select w-auto min-w-64"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name} ({c.fase}), {c.curriculum_name}
              </option>
            ))}
          </select>
        </div>
        {activeClass && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <JenjangBadge jenjang={activeClass.jenjang} />
            <span>
              Kurikulum: <strong className="text-ink">{activeClass.curriculum_name}</strong>
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-48 bg-paper-2 motion-safe:animate-pulse" />
      ) : students.length === 0 ? (
        <div className="hm-well p-12 text-center text-muted text-sm">
          Belum ada siswa di kelas ini.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="hm-table">
            <thead>
              <tr>
                <th className="w-12">No</th>
                <th>Nama peserta didik</th>
                <th>NIS / NISN</th>
                <th>Jenjang</th>
                <th>Orang tua atau wali</th>
                <th className="text-right">Cetak rapor</th>
              </tr>
            </thead>
            <tbody>
              {students.map((st, idx) => (
                <tr key={st.id}>
                  <td className="num text-xs text-muted">{idx + 1}</td>
                  <td className="font-semibold text-ink">{st.name}</td>
                  <td className="num text-xs text-muted">
                    {st.nis} / {st.nisn || "-"}
                  </td>
                  <td>{st.jenjang && <JenjangBadge jenjang={st.jenjang} />}</td>
                  <td className="text-xs text-ink-2">{st.parent_name || "-"}</td>
                  <td className="text-right whitespace-nowrap">
                    <Link href={`/rapor/${st.id}`} className="hm-btn-primary min-h-[34px] px-3 text-xs">
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      Buka rapor
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-6 text-xs text-muted border-l-2 border-field pl-3">
        Format e-Rapor otomatis menyesuaikan kurikulum kelas: Kurikulum Merdeka menampilkan capaian kompetensi dan Projek P5, sedangkan Kurikulum 2013 menampilkan KI-3, KI-4, serta Sikap KI-1 dan KI-2.
      </p>
    </AppShell>
  );
}

export default function RaporPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Memuat daftar rapor…</div>}>
      <RaporSelectorContent />
    </Suspense>
  );
}
