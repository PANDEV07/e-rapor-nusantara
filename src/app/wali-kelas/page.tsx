"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save, Plus, Trash2, FileText } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type {
  Curriculum,
  ExtracurricularItem,
  AchievementItem,
  P5Item,
  SchoolClass,
  Student,
  StudentReportMeta,
} from "@/lib/types";

export default function WaliKelasPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number>(0);
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [meta, setMeta] = useState<StudentReportMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => {
        const list: SchoolClass[] = d.classes || [];
        setClasses(list);
        if (list[0]) setSelectedClassId(list[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedClassId) return;
    fetch(`/api/students?classId=${selectedClassId}`)
      .then((r) => r.json())
      .then((d) => {
        const list: Student[] = d.students || [];
        setStudents(list);
        if (list[0]) setSelectedStudentId(list[0].id);
        else {
          setSelectedStudentId(0);
          setMeta(null);
        }
      });
  }, [selectedClassId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    let active = true;
    setToast("");
    fetch(`/api/reports?studentId=${selectedStudentId}`)
      .then(async (r) => (r.ok ? await r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setCurriculum(d.curriculum || null);
        setMeta(d.reportMeta || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedStudentId]);

  const handleSave = async () => {
    if (!meta) return;
    setSaving(true);
    setToast("");
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(meta),
    });
    setSaving(false);
    if (res.ok) {
      setToast("Data wali kelas, absensi, ekstrakurikuler, dan P5 berhasil disimpan.");
    } else {
      const d = await res.json();
      alert(d.error || "Gagal menyimpan.");
    }
  };

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || null;

  return (
    <AppShell
      title="Portal wali kelas, ekskul, dan P5"
      subtitle="Lengkapi ketidakhadiran, Projek P5, sikap, ekstrakurikuler, prestasi, dan catatan wali kelas"
      actions={
        selectedStudentId > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/rapor/${selectedStudentId}`} className="hm-btn-secondary">
              <FileText className="w-4 h-4" aria-hidden="true" />
              Preview rapor
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="hm-btn-primary"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {saving ? "Menyimpan…" : "Simpan data siswa"}
            </button>
          </div>
        )
      }
    >
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Class & Student Selector */}
        <div className="lg:col-span-4 space-y-5">
          <div className="hm-well p-4 space-y-1.5">
            <label htmlFor="wk-class" className="block text-xs font-semibold text-ink">
              Pilih kelas
            </label>
            <select
              id="wk-class"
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

          <div className="space-y-2">
            <h2 className="font-display text-sm font-bold text-ink">
              Daftar siswa ({students.length})
            </h2>
            <div className="divide-y divide-rule border-t-2 border-b border-ink max-h-[540px] overflow-y-auto">
              {students.map((st) => {
                const active = selectedStudentId === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStudentId(st.id)}
                    className={`w-full text-left px-4 py-3 transition-colors active:bg-paper-3 ${
                      active ? "bg-field text-field-ink" : "bg-paper hover:bg-paper-2 text-ink"
                    }`}
                  >
                    <p className="font-semibold text-sm">{st.name}</p>
                    <p className={`text-xs num ${active ? "text-field-ink/80" : "text-muted"}`}>
                      NIS {st.nis}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Homeroom Editor */}
        <div className="lg:col-span-8 space-y-8">
          {toast && (
            <div role="status" className="px-4 py-3 bg-paper-2 border-l-4 border-field text-ink text-sm font-medium">
              {toast}
            </div>
          )}

          {meta && selectedStudent ? (
            <>
              <div className="hm-well p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {selectedStudent.jenjang && <JenjangBadge jenjang={selectedStudent.jenjang} />}
                    <h2 className="font-display font-bold text-ink text-xl">{selectedStudent.name}</h2>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Kelas {selectedStudent.class_name}, {curriculum?.name}
                  </p>
                </div>
                <div className="space-y-1">
                  <label htmlFor="wk-promo" className="block text-xs font-medium text-muted">
                    Status kenaikan atau kelulusan
                  </label>
                  <select
                    id="wk-promo"
                    value={meta.promotion_status}
                    onChange={(e) => setMeta({ ...meta, promotion_status: e.target.value })}
                    className="hm-select"
                  >
                    <option value="Lanjut Semester">Lanjut Semester (Semester Ganjil)</option>
                    <option value="Naik Kelas">Naik Kelas</option>
                    <option value="Tinggal Kelas">Tinggal Kelas</option>
                    <option value="Lulus">Lulus Satuan Pendidikan</option>
                  </select>
                </div>
              </div>

              {/* Absensi */}
              <section className="space-y-3 pb-6 border-b border-rule">
                <h3 className="font-display text-base font-bold text-ink">Ketidakhadiran (hari)</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-ink">Sakit</label>
                    <input
                      type="number"
                      min={0}
                      value={meta.sick_days}
                      onChange={(e) => setMeta({ ...meta, sick_days: Number(e.target.value) })}
                      className="hm-input num"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-ink">Izin</label>
                    <input
                      type="number"
                      min={0}
                      value={meta.permission_days}
                      onChange={(e) => setMeta({ ...meta, permission_days: Number(e.target.value) })}
                      className="hm-input num"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-ink">Tanpa keterangan</label>
                    <input
                      type="number"
                      min={0}
                      value={meta.absent_days}
                      onChange={(e) => setMeta({ ...meta, absent_days: Number(e.target.value) })}
                      className="hm-input num"
                    />
                  </div>
                </div>
              </section>

              {/* Sikap KI-1 & KI-2 */}
              {curriculum?.show_attitude && (
                <section className="space-y-3 pb-6 border-b border-rule">
                  <h3 className="font-display text-base font-bold text-ink">
                    Penilaian sikap spiritual (KI-1) dan sosial (KI-2)
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-ink">Sikap spiritual</label>
                      <textarea
                        rows={2}
                        value={meta.attitude_spiritual}
                        onChange={(e) => setMeta({ ...meta, attitude_spiritual: e.target.value })}
                        className="hm-textarea text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-ink">Sikap sosial</label>
                      <textarea
                        rows={2}
                        value={meta.attitude_social}
                        onChange={(e) => setMeta({ ...meta, attitude_social: e.target.value })}
                        className="hm-textarea text-xs"
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* Projek P5 */}
              {curriculum?.show_p5 && (
                <section className="space-y-3 pb-6 border-b border-rule">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-ink">
                      Projek Penguatan Profil Pelajar Pancasila (P5)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setMeta({
                          ...meta,
                          p5: [
                            ...meta.p5,
                            {
                              theme: "Gaya Hidup Berkelanjutan",
                              project_title: "Projek Sekolah Hijau",
                              dimension: "Gotong Royong dan Kreatif",
                              rating: "BSH",
                              note: "",
                            },
                          ],
                        })
                      }
                      className="hm-btn-secondary min-h-[34px] px-3 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Tambah projek P5
                    </button>
                  </div>

                  {meta.p5.map((item: P5Item, idx: number) => (
                    <div key={idx} className="p-4 hm-well space-y-2.5">
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          value={item.theme}
                          placeholder="Tema P5"
                          onChange={(e) => {
                            const next = [...meta.p5];
                            next[idx] = { ...next[idx], theme: e.target.value };
                            setMeta({ ...meta, p5: next });
                          }}
                          className="hm-input"
                        />
                        <input
                          value={item.project_title}
                          placeholder="Judul projek"
                          onChange={(e) => {
                            const next = [...meta.p5];
                            next[idx] = { ...next[idx], project_title: e.target.value };
                            setMeta({ ...meta, p5: next });
                          }}
                          className="hm-input"
                        />
                        <div className="flex gap-1.5">
                          <select
                            value={item.rating}
                            onChange={(e) => {
                              const next = [...meta.p5];
                              next[idx] = {
                                ...next[idx],
                                rating: e.target.value as P5Item["rating"],
                              };
                              setMeta({ ...meta, p5: next });
                            }}
                            className="hm-select flex-1"
                          >
                            <option value="MB">MB (Mulai Berkembang)</option>
                            <option value="SB">SB (Sedang Berkembang)</option>
                            <option value="BSH">BSH (Berkembang Sesuai Harapan)</option>
                            <option value="SAB">SAB (Sangat Berkembang)</option>
                          </select>
                          <button
                            type="button"
                            aria-label="Hapus projek P5"
                            onClick={() =>
                              setMeta({ ...meta, p5: meta.p5.filter((_, i) => i !== idx) })
                            }
                            className="p-2 text-muted hover:text-mark"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <input
                        value={item.dimension}
                        placeholder="Dimensi Profil Pelajar Pancasila"
                        onChange={(e) => {
                          const next = [...meta.p5];
                          next[idx] = { ...next[idx], dimension: e.target.value };
                          setMeta({ ...meta, p5: next });
                        }}
                        className="hm-input"
                      />
                      <textarea
                        rows={2}
                        value={item.note}
                        placeholder="Catatan proses dan refleksi projek…"
                        onChange={(e) => {
                          const next = [...meta.p5];
                          next[idx] = { ...next[idx], note: e.target.value };
                          setMeta({ ...meta, p5: next });
                        }}
                        className="hm-textarea text-xs"
                      />
                    </div>
                  ))}
                </section>
              )}

              {/* Ekstrakurikuler */}
              <section className="space-y-3 pb-6 border-b border-rule">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">
                    Kegiatan ekstrakurikuler
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setMeta({
                        ...meta,
                        extracurriculars: [
                          ...meta.extracurriculars,
                          { name: "Pramuka", predicate: "Baik", note: "" },
                        ],
                      })
                    }
                    className="hm-btn-secondary min-h-[34px] px-3 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Tambah ekskul
                  </button>
                </div>
                {meta.extracurriculars.map((ex: ExtracurricularItem, idx: number) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={ex.name}
                      placeholder="Nama ekskul"
                      onChange={(e) => {
                        const next = [...meta.extracurriculars];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setMeta({ ...meta, extracurriculars: next });
                      }}
                      className="hm-input sm:col-span-4"
                    />
                    <select
                      value={ex.predicate}
                      onChange={(e) => {
                        const next = [...meta.extracurriculars];
                        next[idx] = {
                          ...next[idx],
                          predicate: e.target.value as ExtracurricularItem["predicate"],
                        };
                        setMeta({ ...meta, extracurriculars: next });
                      }}
                      className="hm-select sm:col-span-3"
                    >
                      <option value="Sangat Baik">Sangat Baik</option>
                      <option value="Baik">Baik</option>
                      <option value="Cukup">Cukup</option>
                    </select>
                    <input
                      value={ex.note}
                      placeholder="Keterangan"
                      onChange={(e) => {
                        const next = [...meta.extracurriculars];
                        next[idx] = { ...next[idx], note: e.target.value };
                        setMeta({ ...meta, extracurriculars: next });
                      }}
                      className="hm-input sm:col-span-4"
                    />
                    <button
                      type="button"
                      aria-label="Hapus ekskul"
                      onClick={() =>
                        setMeta({
                          ...meta,
                          extracurriculars: meta.extracurriculars.filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 p-2 text-muted hover:text-mark justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </section>

              {/* Prestasi & Catatan */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">Prestasi siswa</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setMeta({
                        ...meta,
                        achievements: [
                          ...meta.achievements,
                          { title: "Juara Lomba Akademik", level: "Kota/Kabupaten", note: "" },
                        ],
                      })
                    }
                    className="hm-btn-secondary min-h-[34px] px-3 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Tambah prestasi
                  </button>
                </div>
                {meta.achievements.map((ac: AchievementItem, idx: number) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={ac.title}
                      placeholder="Jenis prestasi"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="hm-input sm:col-span-4"
                    />
                    <input
                      value={ac.level}
                      placeholder="Tingkat"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], level: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="hm-input sm:col-span-3"
                    />
                    <input
                      value={ac.note}
                      placeholder="Keterangan"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], note: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="hm-input sm:col-span-4"
                    />
                    <button
                      type="button"
                      aria-label="Hapus prestasi"
                      onClick={() =>
                        setMeta({
                          ...meta,
                          achievements: meta.achievements.filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 p-2 text-muted hover:text-mark justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                <div className="space-y-1 pt-2">
                  <label htmlFor="wk-note" className="block text-xs font-semibold text-ink">
                    Catatan wali kelas
                  </label>
                  <textarea
                    id="wk-note"
                    rows={3}
                    value={meta.homeroom_note}
                    onChange={(e) => setMeta({ ...meta, homeroom_note: e.target.value })}
                    placeholder="Tulis catatan motivasi dan refleksi perkembangan belajar siswa…"
                    className="hm-textarea"
                  />
                </div>
              </section>
            </>
          ) : (
            <div className="hm-well p-12 text-center text-muted text-sm">
              Pilih kelas dan siswa di sebelah kiri.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
