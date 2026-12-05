"use client";

import React from "react";
import Link from "next/link";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-6">
        <div className="hm-wordmark">
          <span className="hm-wordmark-mark" aria-hidden="true" />
          <span className="flex flex-col">
            <span className="font-bold text-ink">E-Rapor</span>
            <span className="font-normal text-ink-2">Nusantara</span>
          </span>
        </div>
        <div className="space-y-2 border-t-2 border-ink pt-5">
          <h1 className="font-display text-2xl font-bold text-ink">
            Halaman tidak dapat dimuat
          </h1>
          <p className="text-sm text-muted">
            Terjadi gangguan saat memuat data sesi atau server. Silakan muat ulang halaman atau masuk kembali.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="hm-btn-primary">
            Muat ulang halaman
          </button>
          <Link href="/login" className="hm-btn-secondary">
            Kembali ke login
          </Link>
        </div>
      </div>
    </div>
  );
}
