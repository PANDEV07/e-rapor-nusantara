"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  UserCheck,
  Database,
  ArrowRight,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Admin Sekolah",
    desc: "Akses penuh: kurikulum, kelas, siswa, guru & SQLite",
    email: "admin@erapor.sch.id",
    pass: "admin123",
    badge: "Admin",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    label: "Wali Kelas SD (4A)",
    desc: "Kurikulum Merdeka • Fase B • P5 & Rapor SD",
    email: "walisd@erapor.sch.id",
    pass: "guru123",
    badge: "SD",
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    label: "Wali Kelas SMP (8A)",
    desc: "Kurikulum 2013 (K13) • KI-3/KI-4 & Sikap SMP",
    email: "walismp@erapor.sch.id",
    pass: "guru123",
    badge: "SMP",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    label: "Wali Kelas SMA (11 MIPA 1)",
    desc: "Kurikulum Merdeka • Fase F • Peminatan SMA",
    email: "walisma@erapor.sch.id",
    pass: "guru123",
    badge: "SMA",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    label: "Guru Mata Pelajaran",
    desc: "Input nilai Matematika, IPA, Fisika & Informatika",
    email: "guru@erapor.sch.id",
    pass: "guru123",
    badge: "Mapel",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@erapor.sch.id");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      router.replace("/");
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left Hero Panel */}
      <div className="lg:col-span-6 xl:col-span-7 bg-slate-900 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-950/50">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">E-Rapor Nusantara</h1>
              <p className="text-xs text-emerald-300 font-medium">
                Sistem Pencatatan Nilai Guru SD • SMP • SMA
              </p>
            </div>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight max-w-xl">
            Kelola Nilai Siswa &amp; Cetak Rapor Resmi dengan{" "}
            <span className="text-emerald-400">Kurikulum Fleksibel</span>
          </h2>
          <p className="mt-4 text-slate-300 text-base max-w-lg leading-relaxed">
            Dirancang khusus untuk guru di Indonesia dari jenjang SD hingga SMA. Mendukung
            Kurikulum Merdeka (CP/TP &amp; P5), Kurikulum 2013 (KI-3/KI-4 &amp; Sikap),
            serta Kurikulum Kustom sekolah dalam satu aplikasi online berbasis SQLite.
          </p>

          <div className="mt-10 grid sm:grid-cols-2 gap-4 max-w-xl">
            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <BookOpen className="w-5 h-5 text-emerald-400 mb-2" />
              <h3 className="font-semibold text-sm">Adaptif SD – SMA</h3>
              <p className="text-xs text-slate-400 mt-1">
                Fase A–F, preset mapel standar, bobot komponen &amp; skala predikat dapat disesuaikan.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <Sparkles className="w-5 h-5 text-emerald-400 mb-2" />
              <h3 className="font-semibold text-sm">Deskripsi Rapor Otomatis</h3>
              <p className="text-xs text-slate-400 mt-1">
                Hitung nilai akhir, KKM/KKTP, predikat, dan narasi capaian kompetensi instan.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <Database className="w-5 h-5 text-emerald-400 mb-2" />
              <h3 className="font-semibold text-sm">Database SQLite + Cloud</h3>
              <p className="text-xs text-slate-400 mt-1">
                Menggunakan engine SQLite resmi tersinkron online, siap unduh &amp; pulihkan file .sqlite.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mb-2" />
              <h3 className="font-semibold text-sm">Akses Multi-Peran</h3>
              <p className="text-xs text-slate-400 mt-1">
                Pemisahan peran Admin Sekolah, Wali Kelas, dan Guru Mata Pelajaran.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-semibold">SD (Fase A-C)</span>
          <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-semibold">SMP (Fase D)</span>
          <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold">SMA (Fase E-F)</span>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="lg:col-span-6 xl:col-span-5 p-6 sm:p-10 lg:p-12 flex items-center justify-center">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Masuk ke Portal Guru</h2>
            <p className="text-sm text-slate-500 mt-1">
              Gunakan akun sekolah Anda atau pilih salah satu akun demo di bawah.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
          >
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Guru / Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  placeholder="nama@sekolah.sch.id"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {loading ? "Memverifikasi..." : "Masuk Sekarang"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Login Cepat Akun Demo (Klik Langsung)</span>
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    submitLogin(acc.email, acc.pass);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800 group-hover:text-emerald-800">
                        {acc.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${acc.color}`}
                      >
                        {acc.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{acc.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
