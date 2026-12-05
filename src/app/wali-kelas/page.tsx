"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save, Plus, Trash2, FileText, CheckCircle2, Sparkles } from "lucide-react";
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
    setToast("");
    fetch(`/api/reports?studentId=${selectedStudentId}`)
      .then((r) => r.json())
      .then((d) => {
        setCurriculum(d.curriculum || null);
        setMeta(d.reportMeta || null);
      });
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
      setToast("Data Wali Kelas, Absensi, Ekskul & P5 berhasil disimpan.");
    } else {
      const d = await res.json();
      alert(d.error || "Gagal menyimpan.");
    }
  };

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || null;

  return (
    <AppShell
      title="Portal Wali Kelas, Ekskul & P5"
      subtitle="Lengkapi ketidakhadiran, Projek Profil Pelajar Pancasila (P5), sikap, ekstrakurikuler, prestasi, dan catatan wali kelas"
      actions={
        selectedStudentId > 0 && (
          <div className="flex items-center gap-2">
            <Link
              href={`/rapor/${selectedStudentId}`}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" /> Preview Rapor
            </Link>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? "Menyimpan..." : "Simpan Data Siswa"}
            </button>
          </div>
        )
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Class & Student Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Pilih Kelas</label>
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

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold uppercase text-slate-500">
              Daftar Siswa ({students.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {students.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedStudentId(st.id)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    selectedStudentId === st.id
                      ? "bg-emerald-50 border-l-4 border-l-emerald-600"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <p className="font-semibold text-sm text-slate-900">{st.name}</p>
                  <p className="text-xs font-mono text-slate-400">NIS {st.nis}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Homeroom Editor */}
        <div className="lg:col-span-8 space-y-5">
          {toast && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast}
            </div>
          )}

          {meta && selectedStudent ? (
            <>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {selectedStudent.jenjang && <JenjangBadge jenjang={selectedStudent.jenjang} />}
                    <h3 className="font-bold text-slate-900 text-lg">{selectedStudent.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kelas {selectedStudent.class_name} • Kurikulum {curriculum?.name}
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Status Kenaikan / Kelulusan
                  </label>
                  <select
                    value={meta.promotion_status}
                    onChange={(e) => setMeta({ ...meta, promotion_status: e.target.value })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Lanjut Semester">Lanjut Semester (Semester Ganjil)</option>
                    <option value="Naik Kelas">Naik Kelas</option>
                    <option value="Tinggal Kelas">Tinggal Kelas</option>
                    <option value="Lulus">Lulus Satuan Pendidikan</option>
                  </select>
                </div>
              </div>

              {/* Absensi */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <h4 className="font-bold text-sm text-slate-900">Ketidakhadiran (Hari)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Sakit</label>
                    <input
                      type="number"
                      min={0}
                      value={meta.sick_days}
                      onChange={(e) => setMeta({ ...meta, sick_days: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Izin</label>
                    <input
                      type="number"
                      min={0}
                      value={meta.permission_days}
                      onChange={(e) => setMeta({ ...meta, permission_days: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Tanpa Keterangan (Alpa)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={meta.absent_days}
                      onChange={(e) => setMeta({ ...meta, absent_days: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              {/* Sikap KI-1 & KI-2 (for K13 or Custom with attitude) */}
              {curriculum?.show_attitude && (
                <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-3">
                  <h4 className="font-bold text-sm text-blue-900">
                    Penilaian Sikap Spiritual (KI-1) &amp; Sosial (KI-2)
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Sikap Spiritual
                      </label>
                      <textarea
                        rows={2}
                        value={meta.attitude_spiritual}
                        onChange={(e) => setMeta({ ...meta, attitude_spiritual: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Sikap Sosial
                      </label>
                      <textarea
                        rows={2}
                        value={meta.attitude_social}
                        onChange={(e) => setMeta({ ...meta, attitude_social: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Projek P5 (Kurikulum Merdeka) */}
              {curriculum?.show_p5 && (
                <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <h4 className="font-bold text-sm text-emerald-950">
                        Projek Penguatan Profil Pelajar Pancasila (P5)
                      </h4>
                    </div>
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
                              dimension: "Gotong Royong & Kreatif",
                              rating: "BSH",
                              note: "",
                            },
                          ],
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tambah Projek P5
                    </button>
                  </div>

                  {meta.p5.map((item: P5Item, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          value={item.theme}
                          placeholder="Tema P5"
                          onChange={(e) => {
                            const next = [...meta.p5];
                            next[idx] = { ...next[idx], theme: e.target.value };
                            setMeta({ ...meta, p5: next });
                          }}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          value={item.project_title}
                          placeholder="Judul Projek"
                          onChange={(e) => {
                            const next = [...meta.p5];
                            next[idx] = { ...next[idx], project_title: e.target.value };
                            setMeta({ ...meta, p5: next });
                          }}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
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
                            className="flex-1 px-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="MB">MB — Mulai Berkembang</option>
                            <option value="SB">SB — Sedang Berkembang</option>
                            <option value="BSH">BSH — Berkembang Sesuai Harapan</option>
                            <option value="SAB">SAB — Sangat Berkembang</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setMeta({ ...meta, p5: meta.p5.filter((_, i) => i !== idx) })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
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
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                      <textarea
                        rows={2}
                        value={item.note}
                        placeholder="Catatan proses & refleksi projek..."
                        onChange={(e) => {
                          const next = [...meta.p5];
                          next[idx] = { ...next[idx], note: e.target.value };
                          setMeta({ ...meta, p5: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Ekstrakurikuler */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">Kegiatan Ekstrakurikuler</h4>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Ekskul
                  </button>
                </div>
                {meta.extracurriculars.map((ex: ExtracurricularItem, idx: number) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={ex.name}
                      placeholder="Nama Ekskul"
                      onChange={(e) => {
                        const next = [...meta.extracurriculars];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setMeta({ ...meta, extracurriculars: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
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
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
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
                      className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMeta({
                          ...meta,
                          extracurriculars: meta.extracurriculars.filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 p-1.5 text-slate-400 hover:text-rose-600 justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Prestasi & Catatan Wali Kelas */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">Prestasi Siswa</h4>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Prestasi
                  </button>
                </div>
                {meta.achievements.map((ac: AchievementItem, idx: number) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={ac.title}
                      placeholder="Jenis Prestasi"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      value={ac.level}
                      placeholder="Tingkat"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], level: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      value={ac.note}
                      placeholder="Keterangan"
                      onChange={(e) => {
                        const next = [...meta.achievements];
                        next[idx] = { ...next[idx], note: e.target.value };
                        setMeta({ ...meta, achievements: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMeta({
                          ...meta,
                          achievements: meta.achievements.filter((_, i) => i !== idx),
                        })
                      }
                      className="sm:col-span-1 p-1.5 text-slate-400 hover:text-rose-600 justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Catatan Wali Kelas
                  </label>
                  <textarea
                    rows={3}
                    value={meta.homeroom_note}
                    onChange={(e) => setMeta({ ...meta, homeroom_note: e.target.value })}
                    placeholder="Tulis catatan motivasi dan refleksi perkembangan belajar siswa..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
              Pilih kelas dan siswa di sebelah kiri.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
