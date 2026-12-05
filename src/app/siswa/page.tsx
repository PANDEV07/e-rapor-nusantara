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

  // Modal Add/Edit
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

  // Bulk CSV Import modal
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
      title="Data Peserta Didik"
      subtitle="Kelola identitas siswa lintas jenjang SD, SMP, dan SMA lengkap dengan impor & ekspor CSV"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Ekspor CSV
          </button>
          {canEdit && (
            <>
              <button
                onClick={() => setImportOpen(true)}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" /> Impor CSV
              </button>
              <button
                onClick={openAdd}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Tambah Siswa
              </button>
            </>
          )}
        </div>
      }
    >
      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadData()}
            placeholder="Cari nama, NIS, atau NISN lalu tekan Enter..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={filterJenjang}
          onChange={(e) => {
            setFilterJenjang(e.target.value);
            setFilterClassId("");
          }}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="ALL">Semua Jenjang</option>
          <option value="SD">SD</option>
          <option value="SMP">SMP</option>
          <option value="SMA">SMA</option>
        </select>
        <select
          value={filterClassId}
          onChange={(e) => setFilterClassId(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">Semua Kelas</option>
          {classes
            .filter((c) => filterJenjang === "ALL" || c.jenjang === filterJenjang)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.jenjang} — Kelas {c.name}
              </option>
            ))}
        </select>
        <button
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
        >
          Cari
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-bold text-slate-600 uppercase">
                <th className="py-3.5 px-4">NIS / NISN</th>
                <th className="py-3.5 px-4">Nama Peserta Didik</th>
                <th className="py-3.5 px-4">L/P</th>
                <th className="py-3.5 px-4">Kelas</th>
                <th className="py-3.5 px-4">Orang Tua / Wali</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Memuat data siswa...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Tidak ada data siswa yang cocok.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-xs">
                      <div className="font-semibold text-slate-900">{s.nis}</div>
                      <div className="text-slate-400">{s.nisn || "—"}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-400">
                        {s.birth_place ? `${s.birth_place}, ${s.birth_date}` : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-600">{s.gender}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {s.jenjang && <JenjangBadge jenjang={s.jenjang} />}
                        <span className="font-semibold text-slate-800">{s.class_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{s.parent_name || "—"}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/rapor/${s.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" /> Rapor
                        </Link>
                        {canEdit && (
                          <>
                            <button
                              onClick={() => openEdit(s)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(s)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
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
      </div>

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {editing ? "Edit Data Siswa" : "Tambah Siswa Baru"}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIS *</label>
                <input
                  required
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
                <input
                  value={form.nisn}
                  onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas *</label>
                <select
                  required
                  value={form.class_id}
                  onChange={(e) => setForm({ ...form, class_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.jenjang} — Kelas {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as "L" | "P" })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                <input
                  value={form.birth_place}
                  onChange={(e) => setForm({ ...form, birth_place: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Orang Tua / Wali</label>
                <input
                  value={form.parent_name}
                  onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Simpan Siswa
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleImportCsv}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Impor Massal Siswa (Format CSV)</h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Masukkan ke Kelas</label>
              <select
                value={importClassId}
                onChange={(e) => setImportClassId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.jenjang} — Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tempel Data CSV (NIS, NISN, Nama, JK, Tempat Lahir, Tgl Lahir, Orang Tua)
              </label>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Impor ke SQLite
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
