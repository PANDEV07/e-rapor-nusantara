"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  Database,
  Download,
  Upload,
  RefreshCcw,
  Play,
  Plus,
  Trash2,
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import type { School, User, UserRole } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/grading";

interface DbStats {
  sqliteVersion: string;
  storageMode: "vercel-blob" | "local-sqlite";
  sizeBytes: number;
  tableCounts: Array<{ table: string; count: number }>;
}

const SAMPLE_QUERIES = [
  { label: "Daftar Siswa & Kelas", sql: "SELECT s.nis, s.name, c.jenjang, c.name AS kelas FROM students s JOIN classes c ON c.id = s.class_id ORDER BY c.jenjang, s.name" },
  { label: "Template Kurikulum", sql: "SELECT id, code, name, type, kkm_default, show_p5, show_attitude FROM curricula" },
  { label: "Rata-Rata per Mapel", sql: "SELECT s.jenjang, s.name AS mapel, COUNT(g.id) AS jumlah_nilai, ROUND(AVG(g.final_score), 1) AS rata_rata FROM grades g JOIN class_subjects cs ON cs.id = g.class_subject_id JOIN subjects s ON s.id = cs.subject_id GROUP BY s.id ORDER BY rata_rata DESC" },
  { label: "Struktur Tabel SQLite", sql: "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name" },
];

export default function PengaturanPage() {
  const [tab, setTab] = useState<"school" | "users" | "sqlite">("school");
  const [school, setSchool] = useState<School | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [dbStats, setDbStats] = useState<DbStats | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // New user form
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    nip: "",
    role: "guru_mapel" as UserRole,
    password: "",
  });

  // SQL Explorer
  const [sqlText, setSqlText] = useState(SAMPLE_QUERIES[0].sql);
  const [sqlResult, setSqlResult] = useState<{
    columns: string[];
    rows: Record<string, unknown>[];
    total: number;
  } | null>(null);
  const [runningSql, setRunningSql] = useState(false);

  const loadAll = async () => {
    const [sRes, uRes, dRes] = await Promise.all([
      fetch("/api/school").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
      fetch("/api/database").then((r) => r.json()),
    ]);
    if (sRes.school) setSchool(sRes.school);
    if (uRes.users) setUsers(uRes.users);
    if (!dRes.error) setDbStats(dRes);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setMsg(null);
    const res = await fetch("/api/school", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(school),
    });
    const d = await res.json();
    if (res.ok) {
      setSchool(d.school);
      setMsg({ type: "ok", text: "Profil sekolah dan semester aktif berhasil disimpan ke SQLite." });
    } else {
      setMsg({ type: "err", text: d.error || "Gagal menyimpan." });
    }
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const d = await res.json();
    if (res.ok) {
      setNewUser({ name: "", email: "", nip: "", role: "guru_mapel", password: "" });
      setMsg({ type: "ok", text: "Akun guru baru berhasil ditambahkan." });
      loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal menambah akun." });
    }
  };

  const deleteUser = async (id: number) => {
    if (!confirm("Hapus akun pengguna ini?")) return;
    const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: d.error || "Gagal menghapus akun." });
    } else {
      loadAll();
    }
  };

  const runSql = async (queryStr?: string) => {
    const q = queryStr ?? sqlText;
    setRunningSql(true);
    setMsg(null);
    try {
      const res = await fetch("/api/database", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "query", sql: q }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Query gagal." });
      } else {
        setSqlResult(d);
      }
    } finally {
      setRunningSql(false);
    }
  };

  const handleRestoreSqlite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm(`Pulihkan database SQLite dari file "${file.name}"? Data saat ini akan diganti.`)) {
      e.target.value = "";
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/database/import", { method: "POST", body: fd });
    const d = await res.json();
    e.target.value = "";
    if (res.ok) {
      setMsg({ type: "ok", text: d.message });
      loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal memulihkan database." });
    }
  };

  const handleResetDemo = async () => {
    if (!confirm("Reset seluruh database SQLite kembali ke data demo SD, SMP, dan SMA?")) return;
    const res = await fetch("/api/database", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg({ type: "ok", text: d.message });
      loadAll();
    } else {
      setMsg({ type: "err", text: d.error || "Gagal mereset database." });
    }
  };

  return (
    <AppShell
      title="Pengaturan Sekolah & Database SQLite"
      subtitle="Kelola identitas sekolah, akun guru multi-peran, serta backup, restore & eksplorasi database SQLite"
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "school", label: "Profil Sekolah & Semester", icon: Building2 },
          { id: "users", label: "Akun Guru & Staf", icon: Users },
          { id: "sqlite", label: "Database SQLite & Backup", icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id as "school" | "users" | "sqlite");
                setMsg(null);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                tab === t.id
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div
          className={`mb-5 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 ${
            msg.type === "ok"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-800 border border-rose-200"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {msg.text}
        </div>
      )}

      {/* TAB 1: SCHOOL PROFILE */}
      {tab === "school" && school && (
        <form
          onSubmit={saveSchool}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Satuan Pendidikan / Sekolah</label>
              <input
                required
                value={school.name}
                onChange={(e) => setSchool({ ...school, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NPSN</label>
              <input
                value={school.npsn}
                onChange={(e) => setSchool({ ...school, npsn: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang Utama</label>
              <select
                value={school.jenjang_default}
                onChange={(e) =>
                  setSchool({ ...school, jenjang_default: e.target.value as School["jenjang_default"] })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                <option value="SD">SD / MI</option>
                <option value="SMP">SMP / MTs</option>
                <option value="SMA">SMA / MA / SMK</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Sekolah</label>
              <input
                value={school.address}
                onChange={(e) => setSchool({ ...school, address: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kota / Kabupaten</label>
              <input
                value={school.city}
                onChange={(e) => setSchool({ ...school, city: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Pelajaran Aktif</label>
              <input
                value={school.academic_year}
                onChange={(e) => setSchool({ ...school, academic_year: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester Aktif</label>
              <select
                value={school.semester}
                onChange={(e) => setSchool({ ...school, semester: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                <option value={1}>Semester 1 (Ganjil)</option>
                <option value={2}>Semester 2 (Genap)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat &amp; Tanggal Rapor</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={school.report_place}
                  onChange={(e) => setSchool({ ...school, report_place: e.target.value })}
                  placeholder="Kota"
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
                <input
                  value={school.report_date}
                  onChange={(e) => setSchool({ ...school, report_date: e.target.value })}
                  placeholder="19 Desember 2026"
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kepala Sekolah</label>
              <input
                value={school.principal_name}
                onChange={(e) => setSchool({ ...school, principal_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIP Kepala Sekolah</label>
              <input
                value={school.principal_nip}
                onChange={(e) => setSchool({ ...school, principal_nip: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Profil Sekolah
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: USERS */}
      {tab === "users" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900">
              Daftar Akun Guru &amp; Admin ({users.length})
            </div>
            <div className="divide-y divide-slate-100">
              {users.map((u) => (
                <div key={u.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{u.name}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono">
                      {u.email} {u.nip ? `• NIP ${u.nip}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteUser(u.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Hapus akun"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={addUser}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 h-fit"
          >
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" /> Tambah Akun Guru / Staf
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap &amp; Gelar</label>
              <input
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Login</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIP (Opsional)</label>
                <input
                  value={newUser.nip}
                  onChange={(e) => setNewUser({ ...newUser, nip: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="guru_mapel">Guru Mapel</option>
                  <option value="wali_kelas">Wali Kelas</option>
                  <option value="admin">Admin Sekolah</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi (Min. 6 karakter)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Buat Akun Baru
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: SQLITE CONSOLE & BACKUP */}
      {tab === "sqlite" && dbStats && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Engine SQLite</p>
              <p className="mt-2 text-2xl font-extrabold font-mono text-slate-900">
                v{dbStats.sqliteVersion}
              </p>
              <p className="text-xs text-emerald-700 mt-1 font-medium">Official sqlite/sqlite WASM</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Penyimpanan Online</p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {dbStats.storageMode === "vercel-blob"
                  ? "Vercel Private Blob"
                  : "File SQLite Lokal"}
              </p>
              <p className="text-xs text-slate-500 mt-1 font-mono">
                Ukuran: {(dbStats.sizeBytes / 1024).toFixed(1)} KB
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 uppercase">Backup &amp; Restore</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/database/export"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh .sqlite
                </a>
                <label className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Pulihkan .sqlite
                  <input
                    type="file"
                    accept=".sqlite,.db,.sqlite3"
                    onChange={handleRestoreSqlite}
                    className="hidden"
                  />
                </label>
                <button
                  onClick={handleResetDemo}
                  className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCcw className="w-3.5 h-3.5" /> Reset Demo
                </button>
              </div>
            </div>
          </div>

          {/* Table Row Counts */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 mb-3">Ringkasan Tabel SQLite</h3>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {dbStats.tableCounts.map((t) => (
                <div key={t.table} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <p className="text-[11px] font-mono text-slate-500 truncate">{t.table}</p>
                  <p className="text-lg font-extrabold font-mono text-slate-900 mt-0.5">{t.count}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SQLite Read-Only Explorer */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-slate-900">SQLite Query Explorer (Read-Only)</h3>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_QUERIES.map((sq) => (
                  <button
                    key={sq.label}
                    onClick={() => {
                      setSqlText(sq.sql);
                      runSql(sq.sql);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[11px] font-semibold text-slate-600"
                  >
                    {sq.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl border border-slate-300 bg-slate-950 text-emerald-300"
            />
            <div className="flex justify-end">
              <button
                onClick={() => runSql()}
                disabled={runningSql}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                {runningSql ? "Menjalankan..." : "Jalankan Query SELECT"}
              </button>
            </div>

            {sqlResult && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-left">
                      {sqlResult.columns.map((col) => (
                        <th key={col} className="py-2 px-3 font-mono font-bold text-slate-700">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sqlResult.rows.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        {sqlResult.columns.map((col) => (
                          <td key={col} className="py-2 px-3 font-mono text-slate-700">
                            {String(r[col] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
