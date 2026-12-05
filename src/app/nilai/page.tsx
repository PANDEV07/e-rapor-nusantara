"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Settings2,
} from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type { Curriculum, GradeRecord, SchoolClass } from "@/lib/types";
import { computeGradeFromScores, generateCompetencyDescription } from "@/lib/grading";

interface ClassSubjectOption {
  id: number;
  class_id: number;
  class_name: string;
  jenjang: string;
  subject_code: string;
  subject_name: string;
  teacher_name: string | null;
  kkm: number;
  tp_list: string[];
}

export default function NilaiPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [subjects, setSubjects] = useState<ClassSubjectOption[]>([]);
  const [selectedCsId, setSelectedCsId] = useState<number>(0);

  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [csMeta, setCsMeta] = useState<ClassSubjectOption | null>(null);
  const [rows, setRows] = useState<GradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [showTpEditor, setShowTpEditor] = useState(false);
  const [tpText, setTpText] = useState("");

  // Load classes initially
  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => {
        const list: SchoolClass[] = d.classes || [];
        setClasses(list);
        if (list[0]) setSelectedClassId(list[0].id);
        else setLoading(false);
      });
  }, []);

  // Load subjects when class changes
  useEffect(() => {
    if (!selectedClassId) return;
    fetch(`/api/subjects?classId=${selectedClassId}`)
      .then((r) => r.json())
      .then((d) => {
        const list: ClassSubjectOption[] = d.classSubjects || [];
        setSubjects(list);
        if (list[0]) setSelectedCsId(list[0].id);
        else {
          setSelectedCsId(0);
          setRows([]);
          setLoading(false);
        }
      });
  }, [selectedClassId]);

  // Load gradebook when class_subject changes
  const loadGradebook = async (csId: number) => {
    if (!csId) return;
    setLoading(true);
    const res = await fetch(`/api/grades?classSubjectId=${csId}`);
    const d = await res.json();
    setCurriculum(d.curriculum || null);
    setCsMeta(d.classSubject || null);
    setTpText((d.classSubject?.tp_list || []).join("\n"));
    setRows(d.rows || []);
    setLoading(false);
  };

  useEffect(() => {
    if (selectedCsId) loadGradebook(selectedCsId);
  }, [selectedCsId]);

  const updateScore = (rowIdx: number, compKey: string, value: string) => {
    if (!curriculum || !csMeta) return;
    const next = [...rows];
    const row = { ...next[rowIdx], scores: { ...next[rowIdx].scores } };
    if (value === "") {
      row.scores[compKey] = null;
    } else {
      const n = Number(value);
      row.scores[compKey] = Number.isNaN(n) ? null : Math.max(0, Math.min(100, n));
    }
    const calc = computeGradeFromScores(row.scores, curriculum, csMeta.kkm);
    row.knowledge_score = calc.knowledge_score;
    row.skill_score = calc.skill_score;
    row.final_score = calc.final_score;
    row.predicate = calc.predicate;
    row.passed = calc.passed;
    next[rowIdx] = row;
    setRows(next);
  };

  const generateAllDescriptions = () => {
    if (!curriculum || !csMeta) return;
    const tpList = tpText
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    const next = rows.map((r) => {
      if (r.final_score === null) return r;
      const desc = generateCompetencyDescription({
        studentName: r.student_name || "Peserta didik",
        subjectName: csMeta.subject_name,
        finalScore: r.final_score,
        kkm: csMeta.kkm,
        curriculum,
        tpHigh: r.tp_high || tpList[0],
        tpLow: r.tp_low || tpList[tpList.length - 1],
        tpList,
      });
      return { ...r, final_description: desc };
    });
    setRows(next);
    setToast("Deskripsi capaian kompetensi otomatis selesai dibuat untuk semua siswa.");
  };

  const saveTpList = async () => {
    if (!csMeta) return;
    const tpList = tpText
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    await fetch("/api/subjects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: csMeta.id, kkm: csMeta.kkm, tp_list: tpList }),
    });
    setCsMeta({ ...csMeta, tp_list: tpList });
    setShowTpEditor(false);
    setToast("Tujuan Pembelajaran (TP) berhasil disimpan.");
  };

  const handleSaveAll = async () => {
    if (!selectedCsId) return;
    setSaving(true);
    setToast("");
    try {
      const res = await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classSubjectId: selectedCsId,
          rows: rows.map((r) => ({
            student_id: r.student_id,
            scores: r.scores,
            tp_high: r.tp_high,
            tp_low: r.tp_low,
            final_description: r.final_description,
          })),
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setToast(`Berhasil menyimpan nilai ${d.savedCount} siswa ke SQLite.`);
        await loadGradebook(selectedCsId);
      } else {
        alert(d.error || "Gagal menyimpan nilai.");
      }
    } finally {
      setSaving(false);
    }
  };

  const scoredRows = rows.filter((r) => r.final_score !== null);
  const classAvg =
    scoredRows.length > 0
      ? (
          scoredRows.reduce((s, r) => s + Number(r.final_score), 0) / scoredRows.length
        ).toFixed(1)
      : "—";
  const passedCount = scoredRows.filter((r) => r.passed).length;

  return (
    <AppShell
      title="Input Nilai Mata Pelajaran"
      subtitle="Kolom penilaian otomatis menyesuaikan kurikulum kelas (Merdeka, K13, atau Kustom)"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={generateAllDescriptions}
            disabled={rows.length === 0}
            className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            Generate Deskripsi
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving || rows.length === 0}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Semua Nilai"}
          </button>
        </div>
      }
    >
      {/* Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-5 grid md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Pilih Kelas (SD / SMP / SMA)
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm font-medium rounded-xl border border-slate-300 bg-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name} — {c.curriculum_name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Pilih Mata Pelajaran
          </label>
          <select
            value={selectedCsId}
            onChange={(e) => setSelectedCsId(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm font-medium rounded-xl border border-slate-300 bg-white"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject_code} — {s.subject_name} (KKM {s.kkm})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex justify-end">
          <button
            type="button"
            onClick={() => setShowTpEditor(!showTpEditor)}
            className="w-full md:w-auto px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
          >
            <Settings2 className="w-4 h-4" />
            Atur Tujuan Pembelajaran
          </button>
        </div>
      </div>

      {/* Curriculum Context Banner */}
      {curriculum && csMeta && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <JenjangBadge jenjang={csMeta.jenjang} />
            <span className="font-bold text-sm">
              {csMeta.subject_name} — Kelas {csMeta.class_name}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
              {curriculum.name}
            </span>
            <span className="text-slate-300">
              KKM/KKTP: <strong className="font-mono text-white">{csMeta.kkm}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono">
            <span>
              Rata-rata: <strong className="text-emerald-300">{classAvg}</strong>
            </span>
            <span>
              Tuntas:{" "}
              <strong className="text-emerald-300">
                {passedCount}/{scoredRows.length}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Optional TP Editor Drawer */}
      {showTpEditor && csMeta && (
        <div className="mb-5 bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <BookOpen className="w-4 h-4" />
              Tujuan Pembelajaran (TP) — {csMeta.subject_name}
            </div>
            <button
              onClick={saveTpList}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              Simpan TP
            </button>
          </div>
          <p className="text-xs text-amber-800">
            Tulis 1 Tujuan Pembelajaran per baris. Daftar ini otomatis dipakai tombol{" "}
            <strong>Generate Deskripsi</strong> untuk merangkai narasi capaian rapor.
          </p>
          <textarea
            rows={4}
            value={tpText}
            onChange={(e) => setTpText(e.target.value)}
            className="w-full p-3 text-xs rounded-xl border border-amber-300 bg-white"
          />
        </div>
      )}

      {toast && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Gradebook Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-3 text-left w-10">No</th>
                <th className="py-3 px-3 text-left min-w-44">Siswa</th>
                {(curriculum?.components || []).map((comp) => (
                  <th key={comp.key} className="py-3 px-2 text-center w-24">
                    <div>{comp.shortLabel}</div>
                    <div className="text-[10px] font-normal text-slate-400">
                      Bobot {comp.weight}%
                    </div>
                  </th>
                ))}
                {curriculum?.type === "k13" && (
                  <>
                    <th className="py-3 px-2 text-center w-16 bg-blue-50/50">KI-3</th>
                    <th className="py-3 px-2 text-center w-16 bg-indigo-50/50">KI-4</th>
                  </>
                )}
                <th className="py-3 px-2 text-center w-20 bg-emerald-50/50">Akhir</th>
                <th className="py-3 px-2 text-center w-24">Status</th>
                <th className="py-3 px-3 text-left min-w-72">
                  Deskripsi Capaian Kompetensi Rapor
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-400">
                    Memuat buku nilai...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-400">
                    Belum ada siswa di kelas ini. Tambahkan siswa di menu Data Siswa.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={row.student_id} className="hover:bg-slate-50/60 align-top">
                    <td className="py-3 px-3 text-xs font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 leading-snug">
                        {row.student_name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        NIS {row.student_nis}
                      </div>
                    </td>

                    {(curriculum?.components || []).map((comp) => (
                      <td key={comp.key} className="py-2.5 px-1.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={row.scores[comp.key] ?? ""}
                          onChange={(e) => updateScore(idx, comp.key, e.target.value)}
                          placeholder="—"
                          className="w-16 px-2 py-1.5 text-center text-sm font-mono font-semibold rounded-lg border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </td>
                    ))}

                    {curriculum?.type === "k13" && (
                      <>
                        <td className="py-3 px-2 text-center font-mono text-xs font-bold text-blue-700 bg-blue-50/30">
                          {row.knowledge_score ?? "—"}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-xs font-bold text-indigo-700 bg-indigo-50/30">
                          {row.skill_score ?? "—"}
                        </td>
                      </>
                    )}

                    <td className="py-3 px-2 text-center bg-emerald-50/30">
                      <div className="font-mono font-extrabold text-base text-slate-900">
                        {row.final_score ?? "—"}
                      </div>
                      <div className="text-[11px] font-bold text-emerald-700">
                        Predikat {row.predicate}
                      </div>
                    </td>

                    <td className="py-3 px-2 text-center">
                      {row.final_score === null ? (
                        <span className="text-xs text-slate-400">Kosong</span>
                      ) : row.passed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Tuntas
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-3 h-3" /> Remedial
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <textarea
                        rows={2}
                        value={row.final_description}
                        onChange={(e) => {
                          const next = [...rows];
                          next[idx] = { ...next[idx], final_description: e.target.value };
                          setRows(next);
                        }}
                        placeholder="Klik 'Generate Deskripsi' atau tulis narasi capaian siswa..."
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:border-emerald-500 outline-none leading-relaxed"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
