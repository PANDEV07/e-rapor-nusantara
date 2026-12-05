"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Admin Sekolah",
    desc: "Akses penuh: kurikulum, kelas, siswa, guru, dan SQLite",
    email: "admin@erapor.sch.id",
    pass: "admin123",
    badge: "Admin",
    badgeClass: "bg-ink text-paper",
  },
  {
    label: "Wali Kelas SD (4A)",
    desc: "Kurikulum Merdeka, Fase B, P5, dan rapor SD",
    email: "walisd@erapor.sch.id",
    pass: "guru123",
    badge: "SD",
    badgeClass: "bg-mark text-mark-ink",
  },
  {
    label: "Wali Kelas SMP (8A)",
    desc: "Kurikulum 2013 (K13), KI-3, KI-4, dan sikap SMP",
    email: "walismp@erapor.sch.id",
    pass: "guru123",
    badge: "SMP",
    badgeClass: "bg-field text-field-ink",
  },
  {
    label: "Wali Kelas SMA (11 MIPA 1)",
    desc: "Kurikulum Merdeka, Fase F, peminatan SMA",
    email: "walisma@erapor.sch.id",
    pass: "guru123",
    badge: "SMA",
    badgeClass: "bg-ink text-paper",
  },
  {
    label: "Guru Mata Pelajaran",
    desc: "Input nilai Matematika, IPA, Fisika, dan Informatika",
    email: "guru@erapor.sch.id",
    pass: "guru123",
    badge: "Mapel",
    badgeClass: "bg-paper-3 text-ink",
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
        setError(data.error || "Login gagal. Periksa email dan kata sandi Anda.");
        setLoading(false);
        return;
      }
      router.replace("/");
    } catch {
      setError("Gagal terhubung ke server. Coba beberapa saat lagi.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-paper text-ink">
      {/* Left Swiss Poster Column */}
      <div className="lg:col-span-7 flex flex-col justify-between bg-paper">
        <div className="p-8 sm:p-12 lg:p-16 space-y-10">
          {/* Grid Wordmark */}
          <div className="hm-wordmark">
            <span className="hm-wordmark-mark" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-bold text-ink">E-Rapor</span>
              <span className="font-normal text-ink-2">Nusantara</span>
            </span>
          </div>

          <div className="space-y-5 max-w-2xl">
            <h1 className="font-display font-bold text-ink text-4xl sm:text-5xl lg:text-6xl leading-[0.98] tracking-[-0.035em] max-w-[16ch]">
              Pencatatan nilai siswa dari SD hingga SMA.
            </h1>
            <p className="text-base sm:text-lg text-ink-2 max-w-[48ch] leading-relaxed">
              Buku nilai dan cetak rapor resmi yang menyesuaikan Kurikulum Merdeka,
              Kurikulum 2013, dan kurikulum kustom sekolah dengan penyimpanan SQLite online.
            </p>
          </div>
        </div>

        {/* Bottom Ultramarine Field (Grid signature colour block) */}
        <div className="hm-field p-8 sm:p-12 lg:px-16 lg:py-12 grid sm:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-3xl font-bold num leading-none">SD, SMP, SMA</p>
            <p className="mt-2 text-sm text-field-ink/90">
              Mendukung Fase A sampai Fase F dengan preset mata pelajaran per jenjang.
            </p>
          </div>
          <div>
            <p className="font-display text-3xl font-bold num leading-none">3 Kurikulum</p>
            <p className="mt-2 text-sm text-field-ink/90">
              Kurikulum Merdeka dengan P5, K13 dengan KI-3 dan KI-4, serta template kustom.
            </p>
          </div>
          <div>
            <p className="font-display text-3xl font-bold num leading-none">SQLite</p>
            <p className="mt-2 text-sm text-field-ink/90">
              Tersinkron ke penyimpanan cloud dengan backup dan pemulihan berkas .sqlite.
            </p>
          </div>
        </div>
      </div>

      {/* Right Authentication Well */}
      <div className="lg:col-span-5 bg-paper-2 p-8 sm:p-12 flex flex-col justify-center">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-2xl text-ink">Masuk ke portal guru</h2>
            <p className="text-sm text-muted">
              Gunakan akun sekolah Anda atau pilih salah satu akun demo di bawah.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="p-3 bg-mark text-mark-ink text-sm font-medium"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-ink">
                Email guru atau admin
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="hm-input min-h-[48px]"
                placeholder="nama@sekolah.sch.id"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-ink">
                Kata sandi
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="hm-input min-h-[48px]"
                placeholder="Masukkan kata sandi"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="hm-btn-primary w-full min-h-[52px] text-base"
            >
              {loading ? "Memverifikasi…" : "Masuk sekarang"}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {/* Hairline Demo Account Directory */}
          <div className="pt-6 border-t border-rule space-y-3">
            <h3 className="text-sm font-semibold text-ink">Akun demo siap pakai</h3>
            <div className="divide-y divide-rule border-t border-b border-rule bg-paper">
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
                  className="w-full text-left px-4 py-3 hover:bg-paper-2 active:bg-paper-3 transition-colors flex items-center justify-between gap-3 group disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink group-hover:text-mark transition-colors">
                        {acc.label}
                      </span>
                      <span className={`text-xs font-semibold px-1.5 py-0.5 whitespace-nowrap ${acc.badgeClass}`}>
                        {acc.badge}
                      </span>
                    </div>
                    <p className="text-xs text-muted truncate mt-0.5">{acc.desc}</p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-muted group-hover:text-mark shrink-0 transition-colors"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
