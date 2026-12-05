"use client";

import React, { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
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
      title="Kurikulum adaptif"
      subtitle="Sesuaikan komponen penilaian, bobot persentase, KKM atau KKTP, predikat, P5, dan sikap untuk SD hingga SMA"
      actions={
        isAdmin && (
          <button type="button" onClick={startNewCurriculum} className="hm-btn-primary">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Buat kurikulum baru
          </button>
        )
      }
    >
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Curriculum Index List */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="font-display text-base font-bold text-ink">
            Daftar template kurikulum ({curricula.length})
          </h2>
          {loading ? (
            <div className="h-40 bg-paper-2 motion-safe:animate-pulse" />
          ) : (
            <div className="divide-y divide-rule border-t-2 border-b border-ink">
              {curricula.map((c) => {
                const active = selectedId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCurriculum(c)}
                    className={`w-full text-left p-4 transition-colors ${
                      active ? "bg-field text-field-ink" : "bg-paper hover:bg-paper-2 text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm">{c.name}</span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 whitespace-nowrap ${
                          active ? "bg-paper text-ink" : "bg-paper-2 text-ink"
                        }`}
                      >
                        {c.code}
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1.5 line-clamp-2 ${
                        active ? "text-field-ink/85" : "text-muted"
                      }`}
                    >
                      {c.description}
                    </p>
                    <div
                      className={`mt-2.5 flex flex-wrap items-center gap-3 text-xs num ${
                        active ? "text-field-ink/90" : "text-muted"
                      }`}
                    >
                      <span className="whitespace-nowrap">{c.components.length} komponen</span>
                      <span className="whitespace-nowrap">KKM {c.kkm_default}</span>
                      <span className="ml-auto whitespace-nowrap">{c.class_count || 0} kelas</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Editor */}
        <div className="lg:col-span-8 space-y-6">
          <div className="pb-4 border-b-2 border-ink flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                {selectedId === "new" ? "Template kurikulum baru" : name}
              </h2>
              <p className="text-sm text-muted mt-0.5">
                {isAdmin
                  ? "Perubahan bobot dan skala predikat otomatis diterapkan di buku nilai guru."
                  : "Mode baca saja. Hubungi Admin Sekolah untuk mengubah struktur kurikulum."}
              </p>
            </div>
            {isAdmin && typeof selectedId === "number" && (
              <button
                type="button"
                onClick={() => handleDelete(selectedId)}
                className="hm-btn-ghost text-error"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Hapus
              </button>
            )}
          </div>

          {feedback && (
            <div
              role="status"
              className={`p-3.5 text-sm font-medium border-l-4 ${
                feedback.type === "ok"
                  ? "bg-paper-2 border-field text-ink"
                  : "bg-mark text-mark-ink border-ink"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          {/* Metadata */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="cur-code" className="block text-xs font-semibold text-ink">
                Kode kurikulum
              </label>
              <input
                id="cur-code"
                value={code}
                disabled={!isAdmin || selectedId !== "new"}
                onChange={(e) => setCode(e.target.value)}
                className="hm-input num"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="cur-name" className="block text-xs font-semibold text-ink">
                Nama kurikulum
              </label>
              <input
                id="cur-name"
                value={name}
                disabled={!isAdmin}
                onChange={(e) => setName(e.target.value)}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="cur-type" className="block text-xs font-semibold text-ink">
                Mode rapor
              </label>
              <select
                id="cur-type"
                value={type}
                disabled={!isAdmin}
                onChange={(e) => setType(e.target.value as "merdeka" | "k13" | "custom")}
                className="hm-select"
              >
                <option value="merdeka">Kurikulum Merdeka (Nilai akhir dan CP/TP)</option>
                <option value="k13">Kurikulum 2013 (KI-3 Pengetahuan dan KI-4 Keterampilan)</option>
                <option value="custom">Kustom fleksibel</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="cur-kkm" className="block text-xs font-semibold text-ink">
                KKM atau KKTP default
              </label>
              <input
                id="cur-kkm"
                type="number"
                min={0}
                max={100}
                value={kkmDefault}
                disabled={!isAdmin}
                onChange={(e) => setKkmDefault(Number(e.target.value))}
                className="hm-input num"
              />
            </div>
            <div className="flex flex-wrap items-end gap-4 pb-2">
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={showP5}
                  disabled={!isAdmin}
                  onChange={(e) => setShowP5(e.target.checked)}
                />
                Tampilkan Projek P5
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAttitude}
                  disabled={!isAdmin}
                  onChange={(e) => setShowAttitude(e.target.checked)}
                />
                Sikap KI-1 dan KI-2
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="cur-desc" className="block text-xs font-semibold text-ink">
              Deskripsi kurikulum
            </label>
            <textarea
              id="cur-desc"
              rows={2}
              value={description}
              disabled={!isAdmin}
              onChange={(e) => setDescription(e.target.value)}
              className="hm-textarea"
            />
          </div>

          {/* Assessment Components */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-ink">
                Komponen dan bobot penilaian
              </h3>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 num ${
                    Math.abs(totalWeight - 100) < 0.01
                      ? "bg-paper-2 text-ink"
                      : "bg-mark text-mark-ink"
                  }`}
                >
                  Total bobot: {totalWeight}%
                </span>
                {isAdmin && (
                  <button type="button" onClick={addComponent} className="hm-btn-secondary min-h-[34px] px-3 text-xs">
                    Tambah komponen
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {components.map((comp, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center p-3 hm-well"
                >
                  <div className="col-span-4">
                    <input
                      value={comp.label}
                      disabled={!isAdmin}
                      aria-label="Nama komponen"
                      placeholder="Nama komponen"
                      onChange={(e) => {
                        const next = [...components];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setComponents(next);
                      }}
                      className="hm-input"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      value={comp.shortLabel}
                      disabled={!isAdmin}
                      aria-label="Singkatan komponen"
                      placeholder="Singkatan"
                      onChange={(e) => {
                        const next = [...components];
                        next[idx] = { ...next[idx], shortLabel: e.target.value };
                        setComponents(next);
                      }}
                      className="hm-input"
                    />
                  </div>
                  <div className="col-span-3">
                    <select
                      value={comp.category}
                      disabled={!isAdmin}
                      aria-label="Kategori komponen"
                      onChange={(e) => {
                        const next = [...components];
                        next[idx] = {
                          ...next[idx],
                          category: e.target.value as CurriculumComponent["category"],
                        };
                        setComponents(next);
                      }}
                      className="hm-select"
                    >
                      <option value="umum">Umum atau Merdeka</option>
                      <option value="pengetahuan">Pengetahuan (KI-3)</option>
                      <option value="keterampilan">Keterampilan (KI-4)</option>
                    </select>
                  </div>
                  <div className="col-span-2 relative">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      aria-label="Bobot persen"
                      value={comp.weight}
                      disabled={!isAdmin}
                      onChange={(e) => {
                        const next = [...components];
                        next[idx] = { ...next[idx], weight: Number(e.target.value) };
                        setComponents(next);
                      }}
                      className="hm-input num pr-6"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">%</span>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {isAdmin && components.length > 1 && (
                      <button
                        type="button"
                        aria-label="Hapus komponen"
                        onClick={() => setComponents(components.filter((_, i) => i !== idx))}
                        className="p-2 text-muted hover:text-mark transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grading Scale */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display text-base font-bold text-ink">
              Skala predikat dan awalan deskripsi
            </h3>
            <div className="overflow-x-auto">
              <table className="hm-table">
                <thead>
                  <tr>
                    <th className="w-16">Predikat</th>
                    <th className="w-20">Min</th>
                    <th className="w-20">Maks</th>
                    <th className="w-36">Sebutan</th>
                    <th>Awalan narasi capaian</th>
                  </tr>
                </thead>
                <tbody>
                  {gradingScale.map((sc, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          value={sc.grade}
                          disabled={!isAdmin}
                          aria-label={`Predikat baris ${idx + 1}`}
                          onChange={(e) => {
                            const next = [...gradingScale];
                            next[idx] = { ...next[idx], grade: e.target.value };
                            setGradingScale(next);
                          }}
                          className="hm-input text-center font-bold"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.1"
                          value={sc.min}
                          disabled={!isAdmin}
                          aria-label={`Nilai minimum ${sc.grade}`}
                          onChange={(e) => {
                            const next = [...gradingScale];
                            next[idx] = { ...next[idx], min: Number(e.target.value) };
                            setGradingScale(next);
                          }}
                          className="hm-input num"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.1"
                          value={sc.max}
                          disabled={!isAdmin}
                          aria-label={`Nilai maksimum ${sc.grade}`}
                          onChange={(e) => {
                            const next = [...gradingScale];
                            next[idx] = { ...next[idx], max: Number(e.target.value) };
                            setGradingScale(next);
                          }}
                          className="hm-input num"
                        />
                      </td>
                      <td>
                        <input
                          value={sc.label}
                          disabled={!isAdmin}
                          aria-label={`Sebutan ${sc.grade}`}
                          onChange={(e) => {
                            const next = [...gradingScale];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setGradingScale(next);
                          }}
                          className="hm-input"
                        />
                      </td>
                      <td>
                        <input
                          value={sc.prefixHigh}
                          disabled={!isAdmin}
                          aria-label={`Awalan narasi ${sc.grade}`}
                          onChange={(e) => {
                            const next = [...gradingScale];
                            next[idx] = { ...next[idx], prefixHigh: e.target.value };
                            setGradingScale(next);
                          }}
                          className="hm-input"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {isAdmin && (
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="hm-btn-primary"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                {saving ? "Menyimpan…" : "Simpan kurikulum"}
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
