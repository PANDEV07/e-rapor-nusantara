"use client";

import React, { useEffect, useState } from "react";
import { Plus, Save, Trash2, CheckCircle2, AlertCircle, Sliders, Layers } from "lucide-react";
import AppShell from "@/components/AppShell";
import type { Curriculum, CurriculumComponent, GradingScaleItem } from "@/lib/types";

interface CurriculumWithCount extends Curriculum {
  class_count?: number;
}

const EMPTY_SCALE: GradingScaleItem[] = [
  { grade: "A", min: 90, max: 100, label: "Sangat Baik", prefixHigh: "Menunjukkan penguasaan yang sangat baik dalam", prefixLow: "Pertahankan konsistensi pada" },
  { grade: "B", min: 80, max: 89.9, label: "Baik", prefixHigh: "Menunjukkan penguasaan yang baik dalam", prefixLow: "Perlu penguatan rutin pada" },
  { grade: "C", min: 70, max: 79.9, label: "Cukup", prefixHigh: "Menunjukkan penguasaan yang cukup baik dalam", prefixLow: "Perlu pendampingan tambahan pada" },
  { grade: "D", min: 0, max: 69.9, label: "Perlu Bimbingan", prefixHigh: "Mulai memahami dasar dalam", prefixLow: "Memerlukan bimbingan intensif pada" },
];

export default function KurikulumPage() {
  const [curricula, setCurricula] = useState<CurriculumWithCount[]>([]);
  const [selectedId, setSelectedId] = useState<number | "new" | null>(null);
  const [userRole, setUserRole] = useState<string>("guru_mapel");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Form state
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"merdeka" | "k13" | "custom">("custom");
  const [description, setDescription] = useState("");
  const [kkmDefault, setKkmDefault] = useState(75);
  const [showP5, setShowP5] = useState(true);
  const [showAttitude, setShowAttitude] = useState(false);
  const [components, setComponents] = useState<CurriculumComponent[]>([]);
  const [gradingScale, setGradingScale] = useState<GradingScaleItem[]>(EMPTY_SCALE);

  const loadData = async () => {
    setLoading(true);
    const [meRes, curRes] = await Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/curricula").then((r) => r.json()),
    ]);
    if (meRes.user) setUserRole(meRes.user.role);
    const list: CurriculumWithCount[] = curRes.curricula || [];
    setCurricula(list);
    if (list.length > 0 && selectedId === null) {
      selectCurriculum(list[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCurriculum = (c: CurriculumWithCount) => {
    setSelectedId(c.id);
    setCode(c.code);
    setName(c.name);
    setType(c.type);
    setDescription(c.description);
    setKkmDefault(c.kkm_default);
    setShowP5(c.show_p5);
    setShowAttitude(c.show_attitude);
    setComponents(c.components.map((x) => ({ ...x })));
    setGradingScale(c.grading_scale.map((x) => ({ ...x })));
    setFeedback(null);
  };

  const startNewCurriculum = () => {
    setSelectedId("new");
    setCode("KUR-BARU");
    setName("Kurikulum Kustom Sekolah");
    setType("custom");
    setDescription("Template penilaian khusus sesuai kebijakan kurikulum sekolah.");
    setKkmDefault(75);
    setShowP5(true);
    setShowAttitude(true);
    setComponents([
      { key: "tugas", label: "Tugas Harian", shortLabel: "Tugas", weight: 30, category: "umum" },
      { key: "uts", label: "Ujian Tengah Semester", shortLabel: "UTS", weight: 30, category: "pengetahuan" },
      { key: "uas", label: "Ujian Akhir Semester", shortLabel: "UAS", weight: 40, category: "pengetahuan" },
    ]);
    setGradingScale(EMPTY_SCALE.map((x) => ({ ...x })));
    setFeedback(null);
  };

  const totalWeight = components.reduce((s, c) => s + (Number(c.weight) || 0), 0);
  const isAdmin = userRole === "admin";

  const handleSave = async () => {
    setFeedback(null);
    if (Math.abs(totalWeight - 100) > 0.01) {
      setFeedback({ type: "err", msg: `Total bobot komponen harus tepat 100% (saat ini ${totalWeight}%).` });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code,
        name,
        type,
        description,
        kkm_default: Number(kkmDefault),
        show_p5: showP5,
        show_attitude: showAttitude,
        components,
        grading_scale: gradingScale,
      };
      const url = selectedId === "new" ? "/api/curricula" : `/api/curricula/${selectedId}`;
      const method = selectedId === "new" ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: d.error || "Gagal menyimpan kurikulum." });
      } else {
        setFeedback({ type: "ok", msg: "Konfigurasi kurikulum berhasil disimpan ke SQLite." });
        const curRes = await fetch("/api/curricula").then((r) => r.json());
        const list: CurriculumWithCount[] = curRes.curricula || [];
        setCurricula(list);
        const target = selectedId === "new" ? list.find((x) => x.id === d.id) : list.find((x) => x.id === selectedId);
        if (target) selectCurriculum(target);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus template kurikulum ini?")) return;
    const res = await fetch(`/api/curricula/${id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: d.error || "Gagal menghapus kurikulum." });
      return;
    }
    const curRes = await fetch("/api/curricula").then((r) => r.json());
    const list: CurriculumWithCount[] = curRes.curricula || [];
    setCurricula(list);
    if (list[0]) selectCurriculum(list[0]);
  };

  const addComponent = () => {
    setComponents([
      ...components,
      {
        key: `komp_${components.length + 1}`,
        label: "Komponen Baru",
        shortLabel: `K${components.length + 1}`,
        weight: 0,
        category: "umum",
      },
    ]);
  };

  return (
    <AppShell
      title="Kurikulum Adaptif"
      subtitle="Sesuaikan komponen penilaian, bobot persentase, KKM/KKTP, predikat, P5 & sikap untuk SD hingga SMA"
      actions={
        isAdmin && (
          <button
            onClick={startNewCurriculum}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Buat Kurikulum Baru
          </button>
        )
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Curriculum List */}
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Daftar Template Kurikulum ({curricula.length})
          </p>
          {loading ? (
            <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ) : (
            curricula.map((c) => {
              const active = selectedId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => selectCurriculum(c)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    active
                      ? "bg-emerald-50/70 border-emerald-400 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{c.name}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {c.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{c.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium">
                      {c.components.length} Komponen
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium">
                      KKM {c.kkm_default}
                    </span>
                    {c.show_p5 && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold">
                        P5
                      </span>
                    )}
                    {c.show_attitude && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-semibold">
                        Sikap KI-1/2
                      </span>
                    )}
                    <span className="ml-auto text-slate-400">{c.class_count || 0} kelas</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Editor */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {selectedId === "new" ? "Buat Template Kurikulum Baru" : `Detail Kurikulum: ${name}`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isAdmin
                      ? "Perubahan bobot dan skala predikat akan otomatis diterapkan saat guru menginput nilai."
                      : "Mode baca saja (hubungi Admin Sekolah untuk mengubah struktur kurikulum)."}
                  </p>
                </div>
              </div>
              {isAdmin && typeof selectedId === "number" && (
                <button
                  onClick={() => handleDelete(selectedId)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              )}
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${
                  feedback.type === "ok"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {feedback.type === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                {feedback.msg}
              </div>
            )}

            {/* Metadata */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Kurikulum</label>
                <input
                  value={code}
                  disabled={!isAdmin || selectedId !== "new"}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-50 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kurikulum</label>
                <input
                  value={name}
                  disabled={!isAdmin}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mode Rapor</label>
                <select
                  value={type}
                  disabled={!isAdmin}
                  onChange={(e) => setType(e.target.value as "merdeka" | "k13" | "custom")}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-50"
                >
                  <option value="merdeka">Kurikulum Merdeka (Nilai Akhir + CP/TP)</option>
                  <option value="k13">Kurikulum 2013 (KI-3 Pengetahuan + KI-4 Keterampilan)</option>
                  <option value="custom">Kustom Fleksibel</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">KKM / KKTP Default</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={kkmDefault}
                  disabled={!isAdmin}
                  onChange={(e) => setKkmDefault(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-50 font-mono"
                />
              </div>
              <div className="flex items-end gap-4 pb-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showP5}
                    disabled={!isAdmin}
                    onChange={(e) => setShowP5(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  Tampilkan Projek P5
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAttitude}
                    disabled={!isAdmin}
                    onChange={(e) => setShowAttitude(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  Sikap KI-1 &amp; KI-2
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Kurikulum</label>
              <textarea
                rows={2}
                value={description}
                disabled={!isAdmin}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-50"
              />
            </div>

            {/* Assessment Components */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-sm font-bold text-slate-900">Komponen &amp; Bobot Penilaian</h4>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg ${
                      Math.abs(totalWeight - 100) < 0.01
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    Total Bobot: {totalWeight}%
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={addComponent}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      + Komponen
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {components.map((comp, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div className="col-span-4">
                      <input
                        value={comp.label}
                        disabled={!isAdmin}
                        placeholder="Nama Komponen"
                        onChange={(e) => {
                          const next = [...components];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setComponents(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        value={comp.shortLabel}
                        disabled={!isAdmin}
                        placeholder="Singkatan"
                        onChange={(e) => {
                          const next = [...components];
                          next[idx] = { ...next[idx], shortLabel: e.target.value };
                          setComponents(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div className="col-span-3">
                      <select
                        value={comp.category}
                        disabled={!isAdmin}
                        onChange={(e) => {
                          const next = [...components];
                          next[idx] = {
                            ...next[idx],
                            category: e.target.value as CurriculumComponent["category"],
                          };
                          setComponents(next);
                        }}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="umum">Umum / Merdeka</option>
                        <option value="pengetahuan">Pengetahuan (KI-3)</option>
                        <option value="keterampilan">Keterampilan (KI-4)</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={comp.weight}
                          disabled={!isAdmin}
                          onChange={(e) => {
                            const next = [...components];
                            next[idx] = { ...next[idx], weight: Number(e.target.value) };
                            setComponents(next);
                          }}
                          className="w-full pl-2.5 pr-6 py-1.5 text-xs font-mono rounded-lg border border-slate-300 bg-white"
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
                      </div>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      {isAdmin && components.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setComponents(components.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Grading Scale */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-slate-900">Skala Predikat &amp; Awalan Deskripsi</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-left">
                      <th className="py-2 pr-2 w-16">Predikat</th>
                      <th className="py-2 px-2 w-20">Min</th>
                      <th className="py-2 px-2 w-20">Max</th>
                      <th className="py-2 px-2 w-32">Sebutan</th>
                      <th className="py-2 pl-2">Awalan Narasi Capaian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {gradingScale.map((sc, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-2">
                          <input
                            value={sc.grade}
                            disabled={!isAdmin}
                            onChange={(e) => {
                              const next = [...gradingScale];
                              next[idx] = { ...next[idx], grade: e.target.value };
                              setGradingScale(next);
                            }}
                            className="w-full px-2 py-1 font-bold font-mono text-center rounded-lg border border-slate-300"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.1"
                            value={sc.min}
                            disabled={!isAdmin}
                            onChange={(e) => {
                              const next = [...gradingScale];
                              next[idx] = { ...next[idx], min: Number(e.target.value) };
                              setGradingScale(next);
                            }}
                            className="w-full px-2 py-1 font-mono rounded-lg border border-slate-300"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.1"
                            value={sc.max}
                            disabled={!isAdmin}
                            onChange={(e) => {
                              const next = [...gradingScale];
                              next[idx] = { ...next[idx], max: Number(e.target.value) };
                              setGradingScale(next);
                            }}
                            className="w-full px-2 py-1 font-mono rounded-lg border border-slate-300"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            value={sc.label}
                            disabled={!isAdmin}
                            onChange={(e) => {
                              const next = [...gradingScale];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setGradingScale(next);
                            }}
                            className="w-full px-2 py-1 rounded-lg border border-slate-300"
                          />
                        </td>
                        <td className="py-2 pl-2">
                          <input
                            value={sc.prefixHigh}
                            disabled={!isAdmin}
                            onChange={(e) => {
                              const next = [...gradingScale];
                              next[idx] = { ...next[idx], prefixHigh: e.target.value };
                              setGradingScale(next);
                            }}
                            className="w-full px-2 py-1 rounded-lg border border-slate-300"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {isAdmin && (
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Menyimpan..." : "Simpan Kurikulum"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
