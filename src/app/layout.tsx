import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-Rapor Nusantara — Sistem Penilaian Siswa SD, SMP & SMA",
  description:
    "Aplikasi e-Rapor digital adaptif Kurikulum Merdeka, K13, dan Kustom untuk guru SD hingga SMA berbasis SQLite.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
