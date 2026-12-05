"use client";

import React, { useEffect, useState } from "react";
import { Save, Sparkles, BookOpen, Settings2 } from "lucide-react";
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

  const loadGradebook = async (csId: number) => {
    if (!csId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/grades?classSubjectId=${csId}`);
      if (!res.ok) {
        setRows([]);
        setLoading(false);
        return;
      }
      const d = await res.json();
      setCurriculum(d.curriculum || null);
      setCsMeta(d.classSubject || null);
      setTpText((d.classSubject?.tp_list || []).join("\n"));
      setRows(d.rows || []);
    } finally {
      setLoading(false);
    }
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
    setToast("Deskripsi capaian kompetensi selesai dibuat untuk semua siswa.");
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
      : "-";
  const passedCount = scoredRows.filter((r) => r.passed).length;

  return (
    <AppShell
      title="Input nilai mata pelajaran"
      subtitle="Kolom penilaian otomatis menyesuaikan kurikulum kelas (Merdeka, K13, atau kustom)"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={generateAllDescriptions}
            disabled={rows.length === 0}
            className="hm-btn-secondary"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Generate deskripsi
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving || rows.length === 0}
            className="hm-btn-primary"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? "Menyimpan…" : "Simpan semua nilai"}
          </button>
        </div>
      }
    >
      {/* Selector Well */}
      <div className="hm-well p-5 mb-6 grid md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1">
          <label htmlFor="nilai-kelas" className="block text-xs font-semibold text-ink">
            Pilih kelas (SD, SMP, SMA)
          </label>
          <select
            id="nilai-kelas"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(Number(e.target.value))}
            className="hm-select"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.jenjang}] Kelas {c.name}, {c.curriculum_name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5 space-y-1">
          <label htmlFor="nilai-mapel" className="block text-xs font-semibold text-ink">
            Pilih mata pelajaran
          </label>
          <select
            id="nilai-mapel"
            value={selectedCsId}
            onChange={(e) => setSelectedCsId(Number(e.target.value))}
            className="hm-select"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject_code}: {s.subject_name} (KKM {s.kkm})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex justify-end">
          <button
            type="button"
            onClick={() => setShowTpEditor(!showTpEditor)}
            className="hm-btn-secondary w-full md:w-auto"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            Atur tujuan pembelajaran
          </button>
        </div>
      </div>

      {/* Ultramarine Context Field */}
      {curriculum && csMeta && (
        <div className="hm-field px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <JenjangBadge jenjang={csMeta.jenjang} />
            <span className="font-display font-bold text-base">
              {csMeta.subject_name}, Kelas {csMeta.class_name}
            </span>
            <span className="text-xs px-2 py-0.5 bg-paper/15 font-medium">
              {curriculum.name}
            </span>
            <span className="text-xs num">
              KKM/KKTP: <strong>{csMeta.kkm}</strong>
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm num">
            <span>
              Rata-rata: <strong>{classAvg}</strong>
            </span>
            <span>
              Tuntas: <strong>{passedCount}/{scoredRows.length}</strong>
            </span>
          </div>
        </div>
      )}

      {/* TP Editor Disclosure */}
      {showTpEditor && csMeta && (
        <div className="mb-6 bg-paper-2 border-l-4 border-mark p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-display font-bold text-ink">
              <BookOpen className="w-4 h-4 text-mark" aria-hidden="true" />
              Tujuan Pembelajaran (TP): {csMeta.subject_name}
            </div>
            <button type="button" onClick={saveTpList} className="hm-btn-primary">
              Simpan TP
            </button>
          </div>
          <p className="text-xs text-ink-2">
            Tulis 1 Tujuan Pembelajaran per baris. Daftar ini otomatis dipakai tombol Generate deskripsi untuk merangkai narasi rapor.
          </p>
          <textarea
            rows={4}
            value={tpText}
            onChange={(e) => setTpText(e.target.value)}
            className="hm-textarea"
          />
        </div>
      )}

      {toast && (
        <div role="status" className="mb-5 px-4 py-3 bg-paper-2 border-l-4 border-field text-ink text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Swiss Gradebook Table */}
      <div className="overflow-x-auto">
        <table className="hm-table">
          <thead>
            <tr>
              <th className="w-10">No</th>
              <th className="min-w-44">Siswa</th>
              {(curriculum?.components || []).map((comp) => (
                <th key={comp.key} className="text-center w-24">
                  <div>{comp.shortLabel}</div>
                  <div className="text-xs font-normal text-muted num">
                    Bobot {comp.weight}%
                  </div>
                </th>
              ))}
              {curriculum?.type === "k13" && (
                <>
                  <th className="text-center w-16 bg-paper-2">KI-3</th>
                  <th className="text-center w-16 bg-paper-2">KI-4</th>
                </>
              )}
              <th className="text-center w-20 bg-paper-2">Akhir</th>
              <th className="text-center w-24">Status</th>
              <th className="min-w-72">Deskripsi capaian kompetensi rapor</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={12} className="py-10 text-center text-muted">
                  Memuat buku nilai…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-10 text-center text-muted">
                  Belum ada siswa di kelas ini. Tambahkan siswa di menu Data siswa.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={row.student_id} className="align-top">
                  <td className="text-xs text-muted num">{idx + 1}</td>
                  <td>
                    <div className="font-semibold text-ink leading-snug">
                      {row.student_name}
                    </div>
                    <div className="text-xs text-muted num">
                      NIS {row.student_nis}
                    </div>
                  </td>

                  {(curriculum?.components || []).map((comp) => (
                    <td key={comp.key} className="text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        aria-label={`Nilai ${comp.shortLabel} untuk ${row.student_name}`}
                        value={row.scores[comp.key] ?? ""}
                        onChange={(e) => updateScore(idx, comp.key, e.target.value)}
                        placeholder="-"
                        className="hm-input w-16 text-center num font-semibold px-1.5"
                      />
                    </td>
                  ))}

                  {curriculum?.type === "k13" && (
                    <>
                      <td className="text-center num text-xs font-bold text-field bg-paper-2">
                        {row.knowledge_score ?? "-"}
                      </td>
                      <td className="text-center num text-xs font-bold text-ink bg-paper-2">
                        {row.skill_score ?? "-"}
                      </td>
                    </>
                  )}

                  <td className="text-center bg-paper-2">
                    <div className="num font-display font-bold text-base text-ink">
                      {row.final_score ?? "-"}
                    </div>
                    <div className="text-xs font-semibold text-field">
                      Predikat {row.predicate}
                    </div>
                  </td>

                  <td className="text-center">
                    {row.final_score === null ? (
                      <span className="text-xs text-muted">Kosong</span>
                    ) : row.passed ? (
                      <span className="text-xs font-semibold text-success">
                        Tuntas
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-mark text-mark-ink">
                        Remedial
                      </span>
                    )}
                  </td>

                  <td>
                    <textarea
                      rows={2}
                      aria-label={`Deskripsi rapor ${row.student_name}`}
                      value={row.final_description}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx] = { ...next[idx], final_description: e.target.value };
                        setRows(next);
                      }}
                      placeholder="Klik Generate deskripsi atau tulis narasi capaian siswa…"
                      className="hm-textarea text-xs leading-relaxed"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
