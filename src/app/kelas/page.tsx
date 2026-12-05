"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, BookOpen, Save, X, Users } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type { Curriculum, Jenjang, SchoolClass, User } from "@/lib/types";
import { getFaseByGrade, getGradeLevelsByJenjang } from "@/lib/grading";

interface ClassSubjectDetail {
  id: number;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  subject_category: string;
  teacher_id: number | null;
  teacher_name: string | null;
  kkm: number;
  tp_list: string[];
}

export default function KelasPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userRole, setUserRole] = useState("guru_mapel");
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [classSubjects, setClassSubjects] = useState<ClassSubjectDetail[]>([]);
  const [showNewClassModal, setShowNewClassModal] = useState(false);
  const [showNewSubjectModal, setShowNewSubjectModal] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // New class form
  const [newName, setNewName] = useState("");
  const [newJenjang, setNewJenjang] = useState<Jenjang>("SD");
  const [newGradeLevel, setNewGradeLevel] = useState(1);
  const [newCurriculumId, setNewCurriculumId] = useState<number>(0);
  const [newHomeroomId, setNewHomeroomId] = useState<string>("");
  const [autoPopulate, setAutoPopulate] = useState(true);

  // New custom subject form
  const [subjCode, setSubjCode] = useState("");
  const [subjName, setSubjName] = useState("");
  const [subjCategory, setSubjCategory] = useState<"Wajib" | "Pilihan" | "Muatan Lokal">("Muatan Lokal");
  const [subjKkm, setSubjKkm] = useState(75);
  const [subjTeacherId, setSubjTeacherId] = useState("");

  const loadAll = async (keepSelectedId?: number) => {
    const [meRes, clsRes, curRes, usrRes] = await Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/classes").then((r) => r.json()),
      fetch("/api/curricula").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ]);
    if (meRes.user) setUserRole(meRes.user.role);
    const clsList: SchoolClass[] = clsRes.classes || [];
    setClasses(clsList);
    const curList: Curriculum[] = curRes.curricula || [];
    setCurricula(curList);
    if (curList[0] && !newCurriculumId) setNewCurriculumId(curList[0].id);
    setUsers(usrRes.users || []);

    const targetId = keepSelectedId || selectedClassId || clsList[0]?.id || null;
    if (targetId) {
      setSelectedClassId(targetId);
      loadClassDetail(targetId);
    }
  };

  const loadClassDetail = async (id: number) => {
    const res = await fetch(`/api/classes/${id}`).then((r) => r.json());
    setClassSubjects(res.subjects || []);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedClass = classes.find((c) => c.id === selectedClassId) || null;
  const isAdmin = userRole === "admin";

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        jenjang: newJenjang,
        grade_level: newGradeLevel,
        fase: getFaseByGrade(newJenjang, newGradeLevel),
        curriculum_id: newCurriculumId,
        homeroom_teacher_id: newHomeroomId ? Number(newHomeroomId) : null,
        auto_populate_subjects: autoPopulate,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setShowNewClassModal(false);
      setNewName("");
      setStatusMsg("Kelas baru berhasil dibuat beserta daftar mata pelajarannya.");
      await loadAll(d.id);
    } else {
      alert(d.error || "Gagal membuat kelas.");
    }
  };

  const handleDeleteClass = async (id: number) => {
    if (!confirm("Hapus kelas ini beserta seluruh data siswa dan nilainya?")) return;
    await fetch(`/api/classes/${id}`, { method: "DELETE" });
    setSelectedClassId(null);
    await loadAll();
  };

  const handleUpdateClassMeta = async (curriculumId: number, homeroomId: number | null) => {
    if (!selectedClass) return;
    await fetch(`/api/classes/${selectedClass.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: selectedClass.name,
        jenjang: selectedClass.jenjang,
        grade_level: selectedClass.grade_level,
        fase: selectedClass.fase,
        curriculum_id: curriculumId,
        homeroom_teacher_id: homeroomId,
      }),
    });
    setStatusMsg("Kurikulum / Wali Kelas berhasil diperbarui.");
    await loadAll(selectedClass.id);
  };

  const handleSaveClassSubject = async (cs: ClassSubjectDetail) => {
    await fetch("/api/subjects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: cs.id,
        teacher_id: cs.teacher_id,
        kkm: cs.kkm,
        tp_list: cs.tp_list,
      }),
    });
    setStatusMsg(`Pengaturan mapel ${cs.subject_name} tersimpan.`);
  };

  const handleAddCustomSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "create_subject",
        code: subjCode,
        name: subjName,
        jenjang: selectedClass.jenjang,
        category: subjCategory,
        kkm: subjKkm,
        class_id: selectedClass.id,
        teacher_id: subjTeacherId ? Number(subjTeacherId) : null,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d.error || "Gagal menambah mata pelajaran.");
      return;
    }
    setShowNewSubjectModal(false);
    setSubjCode("");
    setSubjName("");
    setStatusMsg("Mata pelajaran baru berhasil ditambahkan ke kelas.");
    await loadClassDetail(selectedClass.id);
    await loadAll(selectedClass.id);
  };

  const handleRemoveSubject = async (csId: number) => {
    if (!confirm("Hapus mata pelajaran ini dari kelas?")) return;
    await fetch(`/api/subjects?id=${csId}`, { method: "DELETE" });
    if (selectedClass) await loadClassDetail(selectedClass.id);
  };

  return (
    <AppShell
      title="Kelas & Mata Pelajaran"
      subtitle="Atur rombongan belajar SD, SMP, SMA, kurikulum kelas, wali kelas, KKM, dan Tujuan Pembelajaran (TP)"
      actions={
        isAdmin && (
          <button
            onClick={() => setShowNewClassModal(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Kelas Baru
          </button>
        )
      }
    >
      {statusMsg && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg("")} className="text-emerald-600 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Class List */}
        <div className="lg:col-span-4 space-y-2.5">
          {classes.map((cls) => (
            <button
              key={cls.id}
              onClick={() => {
                setSelectedClassId(cls.id);
                loadClassDetail(cls.id);
              }}
              className={`w-full text-left p-4 rounded-2xl border transition-all ${
                selectedClassId === cls.id
                  ? "bg-emerald-50/70 border-emerald-400 shadow-sm"
                  : "bg-white border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <JenjangBadge jenjang={cls.jenjang} />
                  <span className="font-bold text-slate-900">Kelas {cls.name}</span>
                </div>
                <span className="text-xs text-slate-400">{cls.fase}</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-emerald-700">{cls.curriculum_name}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span className="truncate">{cls.homeroom_teacher_name || "Belum ada wali kelas"}</span>
                <span className="shrink-0 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> {cls.student_count}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Right: Selected Class Details & Subjects */}
        <div className="lg:col-span-8 space-y-5">
          {selectedClass ? (
            <>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <JenjangBadge jenjang={selectedClass.jenjang} />
                    <h3 className="text-lg font-bold text-slate-900">
                      Kelas {selectedClass.name} ({selectedClass.fase})
                    </h3>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteClass(selectedClass.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Kelas
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Kurikulum yang Digunakan Kelas Ini
                    </label>
                    <select
                      value={selectedClass.curriculum_id}
                      disabled={!isAdmin}
                      onChange={(e) =>
                        handleUpdateClassMeta(Number(e.target.value), selectedClass.homeroom_teacher_id)
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white disabled:bg-slate-50"
                    >
                      {curricula.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Wali Kelas
                    </label>
                    <select
                      value={selectedClass.homeroom_teacher_id || ""}
                      disabled={!isAdmin}
                      onChange={(e) =>
                        handleUpdateClassMeta(
                          selectedClass.curriculum_id,
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white disabled:bg-slate-50"
                    >
                      <option value="">— Belum ditentukan —</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Class Subjects */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <h4 className="font-bold text-slate-900">
                      Mata Pelajaran &amp; Tujuan Pembelajaran ({classSubjects.length})
                    </h4>
                  </div>
                  {(isAdmin || userRole === "wali_kelas") && (
                    <button
                      onClick={() => setShowNewSubjectModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tambah Mapel
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {classSubjects.map((cs, idx) => (
                    <div key={cs.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {cs.subject_code}
                            </span>
                            <span className="font-bold text-sm text-slate-900">
                              {cs.subject_name}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {cs.subject_category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSaveClassSubject(cs)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" /> Simpan
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleRemoveSubject(cs.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Guru Pengampu
                          </label>
                          <select
                            value={cs.teacher_id || ""}
                            onChange={(e) => {
                              const next = [...classSubjects];
                              next[idx] = {
                                ...next[idx],
                                teacher_id: e.target.value ? Number(e.target.value) : null,
                              };
                              setClassSubjects(next);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="">— Pilih Guru —</option>
                            {users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            KKM / KKTP
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={cs.kkm}
                            onChange={(e) => {
                              const next = [...classSubjects];
                              next[idx] = { ...next[idx], kkm: Number(e.target.value) };
                              setClassSubjects(next);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Daftar Tujuan Pembelajaran (1 baris = 1 TP untuk generator deskripsi otomatis)
                        </label>
                        <textarea
                          rows={2}
                          value={cs.tp_list.join("\n")}
                          onChange={(e) => {
                            const next = [...classSubjects];
                            next[idx] = {
                              ...next[idx],
                              tp_list: e.target.value.split("\n"),
                            };
                            setClassSubjects(next);
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
              Pilih kelas di sebelah kiri untuk melihat detailnya.
            </div>
          )}
        </div>
      </div>

      {/* Modal: New Class */}
      {showNewClassModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClass}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Tambah Kelas Baru (SD / SMP / SMA)</h3>
              <button type="button" onClick={() => setShowNewClassModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
                <select
                  value={newJenjang}
                  onChange={(e) => {
                    const j = e.target.value as Jenjang;
                    setNewJenjang(j);
                    setNewGradeLevel(getGradeLevelsByJenjang(j)[0]);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                >
                  <option value="SD">SD (Kelas 1–6)</option>
                  <option value="SMP">SMP (Kelas 7–9)</option>
                  <option value="SMA">SMA (Kelas 10–12)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat</label>
                <select
                  value={newGradeLevel}
                  onChange={(e) => setNewGradeLevel(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                >
                  {getGradeLevelsByJenjang(newJenjang).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Kelas {lvl} ({getFaseByGrade(newJenjang, lvl)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Rombel / Kelas
              </label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: 5B, 9C, atau 12 IPS 1"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kurikulum</label>
              <select
                value={newCurriculumId}
                onChange={(e) => setNewCurriculumId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              >
                {curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Wali Kelas</label>
              <select
                value={newHomeroomId}
                onChange={(e) => setNewHomeroomId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              >
                <option value="">— Pilih nanti —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoPopulate}
                onChange={(e) => setAutoPopulate(e.target.checked)}
                className="rounded text-emerald-600"
              />
              Otomatis isi mata pelajaran standar jenjang {newJenjang}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClassModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Buat Kelas
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Custom Subject */}
      {showNewSubjectModal && selectedClass && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCustomSubject}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Tambah Mata Pelajaran — Kelas {selectedClass.name}
              </h3>
              <button type="button" onClick={() => setShowNewSubjectModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode</label>
                <input
                  required
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  placeholder="BSUNDA"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-mono uppercase"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Mata Pelajaran
                </label>
                <input
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Bahasa Daerah / Coding"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kelompok</label>
                <select
                  value={subjCategory}
                  onChange={(e) => setSubjCategory(e.target.value as "Wajib" | "Pilihan" | "Muatan Lokal")}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                >
                  <option value="Wajib">Wajib</option>
                  <option value="Pilihan">Pilihan / Peminatan</option>
                  <option value="Muatan Lokal">Muatan Lokal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">KKM / KKTP</label>
                <input
                  type="number"
                  value={subjKkm}
                  onChange={(e) => setSubjKkm(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Guru Pengampu</label>
              <select
                value={subjTeacherId}
                onChange={(e) => setSubjTeacherId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              >
                <option value="">— Pilih Guru —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewSubjectModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Simpan Mapel
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
