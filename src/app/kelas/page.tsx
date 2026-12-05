"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Save, X, Users } from "lucide-react";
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

  const [newName, setNewName] = useState("");
  const [newJenjang, setNewJenjang] = useState<Jenjang>("SD");
  const [newGradeLevel, setNewGradeLevel] = useState(1);
  const [newCurriculumId, setNewCurriculumId] = useState<number>(0);
  const [newHomeroomId, setNewHomeroomId] = useState<string>("");
  const [autoPopulate, setAutoPopulate] = useState(true);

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
    setStatusMsg("Kurikulum dan wali kelas berhasil diperbarui.");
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
        code: subjCode.toUpperCase(),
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
      title="Kelas dan mata pelajaran"
      subtitle="Atur rombongan belajar SD, SMP, SMA, kurikulum kelas, wali kelas, KKM, dan Tujuan Pembelajaran"
      actions={
        isAdmin && (
          <button
            type="button"
            onClick={() => setShowNewClassModal(true)}
            className="hm-btn-primary"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah kelas baru
          </button>
        )
      }
    >
      {statusMsg && (
        <div
          role="status"
          className="mb-5 px-4 py-3 bg-paper-2 border-l-4 border-field text-ink text-sm font-medium flex items-center justify-between"
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg("")}
            aria-label="Tutup pesan"
            className="p-1 text-muted hover:text-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Class Index */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="font-display text-base font-bold text-ink">
            Rombongan belajar ({classes.length})
          </h2>
          <div className="divide-y divide-rule border-t-2 border-b border-ink">
            {classes.map((cls) => {
              const active = selectedClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => {
                    setSelectedClassId(cls.id);
                    loadClassDetail(cls.id);
                  }}
                  className={`w-full text-left p-4 transition-colors active:bg-paper-3 ${
                    active ? "bg-field text-field-ink" : "bg-paper hover:bg-paper-2 text-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <JenjangBadge jenjang={cls.jenjang} />
                      <span className="font-display font-bold">Kelas {cls.name}</span>
                    </div>
                    <span className={`text-xs ${active ? "text-field-ink/80" : "text-muted"}`}>
                      {cls.fase}
                    </span>
                  </div>
                  <p className={`mt-1.5 text-xs font-medium ${active ? "text-field-ink" : "text-field"}`}>
                    {cls.curriculum_name}
                  </p>
                  <div
                    className={`mt-2 flex items-center justify-between text-xs ${
                      active ? "text-field-ink/85" : "text-muted"
                    }`}
                  >
                    <span className="truncate">{cls.homeroom_teacher_name || "Belum ada wali kelas"}</span>
                    <span className="shrink-0 flex items-center gap-1 num">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" /> {cls.student_count}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Class Details & Subjects */}
        <div className="lg:col-span-8 space-y-8">
          {selectedClass ? (
            <>
              <div className="hm-well p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <JenjangBadge jenjang={selectedClass.jenjang} />
                    <h2 className="font-display text-xl font-bold text-ink">
                      Kelas {selectedClass.name} ({selectedClass.fase})
                    </h2>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(selectedClass.id)}
                      className="hm-btn-ghost text-error"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Hapus kelas
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="cls-cur" className="block text-xs font-semibold text-ink">
                      Kurikulum kelas
                    </label>
                    <select
                      id="cls-cur"
                      value={selectedClass.curriculum_id}
                      disabled={!isAdmin}
                      onChange={(e) =>
                        handleUpdateClassMeta(Number(e.target.value), selectedClass.homeroom_teacher_id)
                      }
                      className="hm-select"
                    >
                      {curricula.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cls-wali" className="block text-xs font-semibold text-ink">
                      Wali kelas
                    </label>
                    <select
                      id="cls-wali"
                      value={selectedClass.homeroom_teacher_id || ""}
                      disabled={!isAdmin}
                      onChange={(e) =>
                        handleUpdateClassMeta(
                          selectedClass.curriculum_id,
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                      className="hm-select"
                    >
                      <option value="">Belum ditentukan</option>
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
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-ink">
                  <h3 className="font-display text-lg font-bold text-ink">
                    Mata pelajaran dan Tujuan Pembelajaran ({classSubjects.length})
                  </h3>
                  {(isAdmin || userRole === "wali_kelas") && (
                    <button
                      type="button"
                      onClick={() => setShowNewSubjectModal(true)}
                      className="hm-btn-secondary"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Tambah mapel
                    </button>
                  )}
                </div>

                <div className="divide-y divide-rule border-b border-rule">
                  {classSubjects.map((cs, idx) => (
                    <div key={cs.id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 bg-paper-2 text-ink num">
                            {cs.subject_code}
                          </span>
                          <span className="font-display font-bold text-base text-ink">
                            {cs.subject_name}
                          </span>
                          <span className="text-xs text-muted">
                            ({cs.subject_category})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveClassSubject(cs)}
                            className="hm-btn-primary min-h-[34px] px-3 text-xs"
                          >
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            Simpan
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              aria-label={`Hapus ${cs.subject_name}`}
                              onClick={() => handleRemoveSubject(cs.id)}
                              className="p-2 text-muted hover:text-mark transition-colors"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="block text-xs font-medium text-muted">
                            Guru pengampu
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
                            className="hm-select"
                          >
                            <option value="">Pilih guru</option>
                            {users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-muted">
                            KKM atau KKTP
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
                            className="hm-input num"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-muted">
                          Daftar Tujuan Pembelajaran (1 baris untuk 1 TP)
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
                          className="hm-textarea text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="hm-well p-12 text-center text-muted text-sm">
              Pilih kelas di sebelah kiri untuk melihat detailnya.
            </div>
          )}
        </div>
      </div>

      {/* Modal: New Class */}
      {showNewClassModal && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClass}
            className="bg-paper border-2 border-ink max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <h3 className="font-display font-bold text-ink">Tambah kelas baru</h3>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setShowNewClassModal(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Jenjang</label>
                <select
                  value={newJenjang}
                  onChange={(e) => {
                    const j = e.target.value as Jenjang;
                    setNewJenjang(j);
                    setNewGradeLevel(getGradeLevelsByJenjang(j)[0]);
                  }}
                  className="hm-select"
                >
                  <option value="SD">SD (Kelas 1 sampai 6)</option>
                  <option value="SMP">SMP (Kelas 7 sampai 9)</option>
                  <option value="SMA">SMA (Kelas 10 sampai 12)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Tingkat</label>
                <select
                  value={newGradeLevel}
                  onChange={(e) => setNewGradeLevel(Number(e.target.value))}
                  className="hm-select"
                >
                  {getGradeLevelsByJenjang(newJenjang).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Kelas {lvl} ({getFaseByGrade(newJenjang, lvl)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Nama rombel atau kelas</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: 5B, 9C, atau 12 IPS 1"
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Kurikulum</label>
              <select
                value={newCurriculumId}
                onChange={(e) => setNewCurriculumId(Number(e.target.value))}
                className="hm-select"
              >
                {curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Wali kelas</label>
              <select
                value={newHomeroomId}
                onChange={(e) => setNewHomeroomId(e.target.value)}
                className="hm-select"
              >
                <option value="">Pilih nanti</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={autoPopulate}
                onChange={(e) => setAutoPopulate(e.target.checked)}
              />
              Otomatis isi mata pelajaran standar jenjang {newJenjang}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClassModal(false)}
                className="hm-btn-secondary"
              >
                Batal
              </button>
              <button type="submit" className="hm-btn-primary">
                Buat kelas
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Custom Subject */}
      {showNewSubjectModal && selectedClass && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCustomSubject}
            className="bg-paper border-2 border-ink max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <h3 className="font-display font-bold text-ink">
                Tambah mata pelajaran: Kelas {selectedClass.name}
              </h3>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setShowNewSubjectModal(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Kode</label>
                <input
                  required
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  placeholder="BSUNDA"
                  className="hm-input"
                />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-ink">Nama mata pelajaran</label>
                <input
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Bahasa Daerah atau Koding"
                  className="hm-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Kelompok</label>
                <select
                  value={subjCategory}
                  onChange={(e) => setSubjCategory(e.target.value as "Wajib" | "Pilihan" | "Muatan Lokal")}
                  className="hm-select"
                >
                  <option value="Wajib">Wajib</option>
                  <option value="Pilihan">Pilihan atau Peminatan</option>
                  <option value="Muatan Lokal">Muatan Lokal</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">KKM atau KKTP</label>
                <input
                  type="number"
                  value={subjKkm}
                  onChange={(e) => setSubjKkm(Number(e.target.value))}
                  className="hm-input num"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Guru pengampu</label>
              <select
                value={subjTeacherId}
                onChange={(e) => setSubjTeacherId(e.target.value)}
                className="hm-select"
              >
                <option value="">Pilih guru</option>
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
                className="hm-btn-secondary"
              >
                Batal
              </button>
              <button type="submit" className="hm-btn-primary">
                Simpan mapel
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
