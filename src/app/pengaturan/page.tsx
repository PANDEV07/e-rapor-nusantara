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
  {
    label: "Daftar siswa dan kelas",
    sql: "SELECT s.nis, s.name, c.jenjang, c.name AS kelas FROM students s JOIN classes c ON c.id = s.class_id ORDER BY c.jenjang, s.name",
  },
  {
    label: "Template kurikulum",
    sql: "SELECT id, code, name, type, kkm_default, show_p5, show_attitude FROM curricula",
  },
  {
    label: "Rata-rata per mapel",
    sql: "SELECT s.jenjang, s.name AS mapel, COUNT(g.id) AS jumlah_nilai, ROUND(AVG(g.final_score), 1) AS rata_rata FROM grades g JOIN class_subjects cs ON cs.id = g.class_subject_id JOIN subjects s ON s.id = cs.subject_id GROUP BY s.id ORDER BY rata_rata DESC",
  },
  {
    label: "Struktur tabel SQLite",
    sql: "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name",
  },
];

export default function PengaturanPage() {
  const [tab, setTab] = useState<"school" | "users" | "sqlite">("school");
  const [school, setSchool] = useState<School | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [dbStats, setDbStats] = useState<DbStats | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    nip: "",
    role: "guru_mapel" as UserRole,
    password: "",
  });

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
    if (!confirm(`Pulihkan database SQLite dari berkas "${file.name}"? Data saat ini akan diganti.`)) {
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
      title="Pengaturan sekolah dan SQLite"
      subtitle="Kelola identitas sekolah, akun guru multi-peran, serta backup, restore, dan eksplorasi database SQLite"
    >
      {/* Swiss Tab Bar */}
      <div className="flex flex-wrap border-b-2 border-ink mb-8" role="tablist">
        {[
          { id: "school", label: "Profil sekolah dan semester", icon: Building2 },
          { id: "users", label: "Akun guru dan staf", icon: Users },
          { id: "sqlite", label: "Database SQLite dan backup", icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(t.id as "school" | "users" | "sqlite");
                setMsg(null);
              }}
              className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                active
                  ? "bg-ink text-paper"
                  : "bg-paper text-ink-2 hover:bg-paper-2 hover:text-mark"
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div
          role="status"
          className={`mb-6 px-4 py-3 text-sm font-medium border-l-4 ${
            msg.type === "ok"
              ? "bg-paper-2 border-field text-ink"
              : "bg-mark text-mark-ink border-ink"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* TAB 1: SCHOOL PROFILE */}
      {tab === "school" && school && (
        <form onSubmit={saveSchool} className="max-w-3xl space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-semibold text-ink">Nama satuan pendidikan atau sekolah</label>
              <input
                required
                value={school.name}
                onChange={(e) => setSchool({ ...school, name: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">NPSN</label>
              <input
                value={school.npsn}
                onChange={(e) => setSchool({ ...school, npsn: e.target.value })}
                className="hm-input num"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Jenjang utama</label>
              <select
                value={school.jenjang_default}
                onChange={(e) =>
                  setSchool({ ...school, jenjang_default: e.target.value as School["jenjang_default"] })
                }
                className="hm-select"
              >
                <option value="SD">SD / MI</option>
                <option value="SMP">SMP / MTs</option>
                <option value="SMA">SMA / MA / SMK</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-semibold text-ink">Alamat sekolah</label>
              <input
                value={school.address}
                onChange={(e) => setSchool({ ...school, address: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Kota atau kabupaten</label>
              <input
                value={school.city}
                onChange={(e) => setSchool({ ...school, city: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Tahun pelajaran aktif</label>
              <input
                value={school.academic_year}
                onChange={(e) => setSchool({ ...school, academic_year: e.target.value })}
                className="hm-input num"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Semester aktif</label>
              <select
                value={school.semester}
                onChange={(e) => setSchool({ ...school, semester: Number(e.target.value) })}
                className="hm-select"
              >
                <option value={1}>Semester 1 (Ganjil)</option>
                <option value={2}>Semester 2 (Genap)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Tempat dan tanggal rapor</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={school.report_place}
                  onChange={(e) => setSchool({ ...school, report_place: e.target.value })}
                  placeholder="Kota"
                  className="hm-input"
                />
                <input
                  value={school.report_date}
                  onChange={(e) => setSchool({ ...school, report_date: e.target.value })}
                  placeholder="19 Desember 2026"
                  className="hm-input"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Nama kepala sekolah</label>
              <input
                value={school.principal_name}
                onChange={(e) => setSchool({ ...school, principal_name: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">NIP kepala sekolah</label>
              <input
                value={school.principal_nip}
                onChange={(e) => setSchool({ ...school, principal_nip: e.target.value })}
                className="hm-input num"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <button type="submit" className="hm-btn-primary">
              <Save className="w-4 h-4" aria-hidden="true" />
              Simpan profil sekolah
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: USERS */}
      {tab === "users" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-ink">
              Daftar akun guru dan admin ({users.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="hm-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Peran</th>
                    <th>Email dan NIP</th>
                    <th className="text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="font-semibold text-ink">{u.name}</td>
                      <td>
                        <span className="text-xs font-semibold px-2 py-0.5 bg-paper-2 text-ink whitespace-nowrap">
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td className="text-xs text-muted num">
                        <div>{u.email}</div>
                        {u.nip && <div>NIP {u.nip}</div>}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          aria-label={`Hapus ${u.name}`}
                          onClick={() => deleteUser(u.id)}
                          className="p-2 text-muted hover:text-mark transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={addUser} className="lg:col-span-5 hm-well p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Plus className="w-4 h-4 text-mark" aria-hidden="true" />
              Tambah akun guru atau staf
            </h3>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Nama lengkap dan gelar</label>
              <input
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Email login</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="hm-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">NIP (opsional)</label>
                <input
                  value={newUser.nip}
                  onChange={(e) => setNewUser({ ...newUser, nip: e.target.value })}
                  className="hm-input num"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-ink">Peran</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                  className="hm-select"
                >
                  <option value="guru_mapel">Guru Mapel</option>
                  <option value="wali_kelas">Wali Kelas</option>
                  <option value="admin">Admin Sekolah</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-ink">Kata sandi (minimal 6 karakter)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="hm-input"
              />
            </div>
            <button type="submit" className="hm-btn-primary w-full">
              Buat akun baru
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: SQLITE CONSOLE & BACKUP */}
      {tab === "sqlite" && dbStats && (
        <div className="space-y-8">
          <div className="grid sm:grid-cols-3 border-t-2 border-b border-ink">
            <div className="py-5 sm:pr-6 sm:border-r border-rule">
              <p className="text-sm font-medium text-muted">Engine SQLite</p>
              <p className="mt-2 font-display text-3xl font-bold num text-ink">
                v{dbStats.sqliteVersion}
              </p>
              <p className="text-xs text-field mt-1 font-medium">Official sqlite/sqlite WASM</p>
            </div>
            <div className="py-5 sm:px-6 border-t sm:border-t-0 sm:border-r border-rule">
              <p className="text-sm font-medium text-muted">Penyimpanan online</p>
              <p className="mt-2 font-display text-xl font-bold text-ink">
                {dbStats.storageMode === "vercel-blob" ? "Vercel Private Blob" : "Berkas SQLite lokal"}
              </p>
              <p className="text-xs text-muted mt-1 num">
                Ukuran: {(dbStats.sizeBytes / 1024).toFixed(1)}&nbsp;KB
              </p>
            </div>
            <div className="py-5 sm:pl-6 border-t sm:border-t-0 border-rule space-y-2.5">
              <p className="text-sm font-medium text-muted">Backup dan pemulihan</p>
              <div className="flex flex-wrap gap-2">
                <a href="/api/database/export" className="hm-btn-primary min-h-[36px] px-3 text-xs">
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Unduh .sqlite
                </a>
                <label className="hm-btn-secondary min-h-[36px] px-3 text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Pulihkan .sqlite
                  <input
                    type="file"
                    accept=".sqlite,.db,.sqlite3"
                    onChange={handleRestoreSqlite}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="hm-btn-ghost text-error text-xs"
                >
                  <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset demo
                </button>
              </div>
            </div>
          </div>

          {/* Table Row Counts */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-bold text-ink">Ringkasan tabel SQLite</h2>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
              {dbStats.tableCounts.map((t) => (
                <div key={t.table} className="p-3 hm-well text-center">
                  <p className="text-xs text-muted truncate">{t.table}</p>
                  <p className="font-display text-xl font-bold num text-ink mt-0.5">{t.count}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SQLite Read-Only Explorer */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink">
                SQLite Query Explorer (baca saja)
              </h2>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_QUERIES.map((sq) => (
                  <button
                    key={sq.label}
                    type="button"
                    onClick={() => {
                      setSqlText(sq.sql);
                      runSql(sq.sql);
                    }}
                    className="hm-btn-secondary min-h-[32px] px-2.5 text-xs"
                  >
                    {sq.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              aria-label="Kueri SQL SELECT atau PRAGMA"
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              className="w-full p-4 text-xs bg-ink text-paper border-0"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => runSql()}
                disabled={runningSql}
                className="hm-btn-primary"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {runningSql ? "Menjalankan…" : "Jalankan query SELECT"}
              </button>
            </div>

            {sqlResult && (
              <div className="overflow-x-auto">
                <table className="hm-table">
                  <thead>
                    <tr>
                      {sqlResult.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sqlResult.rows.map((r, i) => (
                      <tr key={i}>
                        {sqlResult.columns.map((col) => (
                          <td key={col} className="text-xs num text-ink-2">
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
