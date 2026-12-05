"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Upload, Download, Pencil, Trash2, FileText, X } from "lucide-react";
import AppShell, { JenjangBadge } from "@/components/AppShell";
import type { SchoolClass, Student } from "@/lib/types";

export default function SiswaPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [userRole, setUserRole] = useState("guru_mapel");
  const [filterJenjang, setFilterJenjang] = useState("ALL");
  const [filterClassId, setFilterClassId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState({
    nis: "",
    nisn: "",
    name: "",
    gender: "L" as "L" | "P",
    birth_place: "",
    birth_date: "",
    parent_name: "",
    address: "",
    class_id: 0,
  });

  const [importOpen, setImportOpen] = useState(false);
  const [importClassId, setImportClassId] = useState(0);
  const [csvText, setCsvText] = useState(
    "NIS,NISN,Nama Lengkap,JK,Tempat Lahir,Tanggal Lahir,Nama Orang Tua\n250101,0159001122,Bima Sakti Putra,L,Jakarta,2016-05-10,Andi Putra\n250102,0159001123,Dewi Kartika Sari,P,Bandung,2016-08-21,Surya Sari"
  );

  const loadData = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterJenjang !== "ALL") params.set("jenjang", filterJenjang);
    if (filterClassId) params.set("classId", filterClassId);
    if (search.trim()) params.set("search", search.trim());

    const [meRes, clsRes, stRes] = await Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/classes").then((r) => r.json()),
      fetch(`/api/students?${params.toString()}`).then((r) => r.json()),
    ]);
    if (meRes.user) setUserRole(meRes.user.role);
    const clsList: SchoolClass[] = clsRes.classes || [];
    setClasses(clsList);
    if (clsList[0] && !importClassId) setImportClassId(clsList[0].id);
    setStudents(stRes.students || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterJenjang, filterClassId]);

  const canEdit = userRole === "admin" || userRole === "wali_kelas";

  const openAdd = () => {
    setEditing(null);
    setForm({
      nis: "",
      nisn: "",
      name: "",
      gender: "L",
      birth_place: "",
      birth_date: "",
      parent_name: "",
      address: "",
      class_id: classes[0]?.id || 0,
    });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      nis: s.nis,
      nisn: s.nisn,
      name: s.name,
      gender: s.gender,
      birth_place: s.birth_place,
      birth_date: s.birth_date,
      parent_name: s.parent_name,
      address: s.address,
      class_id: s.class_id,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/students/${editing.id}` : "/api/students";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      loadData();
    } else {
      const d = await res.json();
      alert(d.error || "Gagal menyimpan data siswa.");
    }
  };

  const handleDelete = async (s: Student) => {
    if (!confirm(`Hapus siswa ${s.name}? Semua nilai milik siswa ini juga akan dihapus.`)) return;
    await fetch(`/api/students/${s.id}`, { method: "DELETE" });
    loadData();
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      alert("Minimal harus ada baris header dan 1 data siswa.");
      return;
    }
    const parsed = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      return {
        nis: cols[0] || "",
        nisn: cols[1] || "",
        name: cols[2] || "",
        gender: cols[3]?.toUpperCase() === "P" ? "P" : "L",
        birth_place: cols[4] || "",
        birth_date: cols[5] || "",
        parent_name: cols[6] || "",
        class_id: importClassId,
      };
    });
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ students: parsed }),
    });
    const d = await res.json();
    if (res.ok) {
      setImportOpen(false);
      alert(`Berhasil mengimpor ${d.count} siswa ke database SQLite.`);
      loadData();
    } else {
      alert(d.error || "Gagal mengimpor CSV.");
    }
  };

  const exportCsv = () => {
    const header = "NIS,NISN,Nama Lengkap,JK,Jenjang,Kelas,Tempat Lahir,Tanggal Lahir,Orang Tua";
    const rows = students.map((s) =>
      [s.nis, s.nisn, `"${s.name}"`, s.gender, s.jenjang, `"${s.class_name}"`, s.birth_place, s.birth_date, `"${s.parent_name}"`].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data-siswa-erapor.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Data peserta didik"
      subtitle="Kelola identitas siswa lintas jenjang SD, SMP, dan SMA lengkap dengan impor dan ekspor CSV"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={exportCsv} className="hm-btn-secondary">
            <Download className="w-4 h-4" aria-hidden="true" />
            Ekspor CSV
          </button>
          {canEdit && (
            <>
              <button type="button" onClick={() => setImportOpen(true)} className="hm-btn-secondary">
                <Upload className="w-4 h-4" aria-hidden="true" />
                Impor CSV
              </button>
              <button type="button" onClick={openAdd} className="hm-btn-primary">
                <Plus className="w-4 h-4" aria-hidden="true" />
                Tambah siswa
              </button>
            </>
          )}
        </div>
      }
    >
      {/* Filters Well */}
      <div className="hm-well p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search
            className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            value={search}
            aria-label="Cari nama, NIS, atau NISN"
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadData()}
            placeholder="Cari nama, NIS, atau NISN lalu tekan Enter…"
            className="hm-input pl-9"
          />
        </div>
        <select
          aria-label="Filter jenjang"
          value={filterJenjang}
          onChange={(e) => {
            setFilterJenjang(e.target.value);
            setFilterClassId("");
          }}
          className="hm-select w-auto min-w-36"
        >
          <option value="ALL">Semua jenjang</option>
          <option value="SD">SD</option>
          <option value="SMP">SMP</option>
          <option value="SMA">SMA</option>
        </select>
        <select
          aria-label="Filter kelas"
          value={filterClassId}
          onChange={(e) => setFilterClassId(e.target.value)}
          className="hm-select w-auto min-w-44"
        >
          <option value="">Semua kelas</option>
          {classes
            .filter((c) => filterJenjang === "ALL" || c.jenjang === filterJenjang)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.jenjang}: Kelas {c.name}
              </option>
            ))}
        </select>
        <button type="button" onClick={loadData} className="hm-btn-primary">
          Cari
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="hm-table">
          <thead>
            <tr>
              <th>NIS / NISN</th>
              <th>Nama peserta didik</th>
              <th>L/P</th>
              <th>Kelas</th>
              <th>Orang tua atau wali</th>
              <th className="text-right">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-muted">
                  Memuat data siswa…
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-muted">
                  Tidak ada data siswa yang cocok.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id}>
                  <td className="num text-xs">
                    <div className="font-semibold text-ink">{s.nis}</div>
                    <div className="text-muted">{s.nisn || "-"}</div>
                  </td>
                  <td>
                    <div className="font-semibold text-ink">{s.name}</div>
                    <div className="text-xs text-muted">
                      {s.birth_place ? `${s.birth_place}, ${s.birth_date}` : ""}
                    </div>
                  </td>
                  <td className="text-xs font-semibold text-ink-2">{s.gender}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {s.jenjang && <JenjangBadge jenjang={s.jenjang} />}
                      <span className="font-semibold text-ink">{s.class_name}</span>
                    </div>
                  </td>
                  <td className="text-xs text-ink-2">{s.parent_name || "-"}</td>
                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Link href={`/rapor/${s.id}`} className="hm-link-action text-xs">
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        Rapor
                      </Link>
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="p-1.5 text-muted hover:text-ink transition-colors"
                            title="Edit"
                            aria-label={`Edit ${s.name}`}
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(s)}
                            className="p-1.5 text-muted hover:text-mark transition-colors"
                            title="Hapus"
                            aria-label={`Hapus ${s.name}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-paper border-2 border-ink max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <h3 className="font-display font-bold text-ink">
                {editing ? "Edit data siswa" : "Tambah siswa baru"}
              </h3>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setModalOpen(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">NIS</label>
                <input
                  required
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  className="hm-input num"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">NISN</label>
                <input
                  value={form.nisn}
                  onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                  className="hm-input num"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-ink">Nama lengkap</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="hm-input"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Kelas</label>
                <select
                  required
                  value={form.class_id}
                  onChange={(e) => setForm({ ...form, class_id: Number(e.target.value) })}
                  className="hm-select"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.jenjang}: Kelas {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Jenis kelamin</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as "L" | "P" })}
                  className="hm-select"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Tempat lahir</label>
                <input
                  value={form.birth_place}
                  onChange={(e) => setForm({ ...form, birth_place: e.target.value })}
                  className="hm-input"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Tanggal lahir</label>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                  className="hm-input"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-ink">Nama orang tua atau wali</label>
                <input
                  value={form.parent_name}
                  onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
                  className="hm-input"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="hm-btn-secondary">
                Batal
              </button>
              <button type="submit" className="hm-btn-primary">
                Simpan siswa
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleImportCsv}
            className="bg-paper border-2 border-ink max-w-xl w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <h3 className="font-display font-bold text-ink">Impor massal siswa (CSV)</h3>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setImportOpen(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Masukkan ke kelas</label>
              <select
                value={importClassId}
                onChange={(e) => setImportClassId(Number(e.target.value))}
                className="hm-select"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.jenjang}: Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">
                Tempel data CSV (NIS, NISN, Nama, JK, Tempat Lahir, Tgl Lahir, Orang Tua)
              </label>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="hm-textarea text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setImportOpen(false)} className="hm-btn-secondary">
                Batal
              </button>
              <button type="submit" className="hm-btn-primary">
                Impor ke SQLite
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
