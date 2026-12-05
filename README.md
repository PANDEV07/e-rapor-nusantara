# E-Rapor Nusantara (SD • SMP • SMA)

Aplikasi **E-Rapor Digital Adaptif** untuk membantu guru dari jenjang **SD, SMP, hingga SMA** mencatat nilai siswa, menyusun deskripsi capaian kompetensi otomatis, mengelola absensi/ekskul/P5, mencetak leger kelas, dan mencetak rapor resmi (PDF/A4).

## Fitur Utama

- **Multi-Jenjang (SD – SMA)**: Mendukung Kelas 1–6 (Fase A–C), Kelas 7–9 (Fase D), dan Kelas 10–12 (Fase E–F) lengkap dengan preset mata pelajaran standar.
- **Kurikulum Adaptif**:
  - **Kurikulum Merdeka**: Formatif, Sumatif Lingkup Materi, SAS, Tujuan Pembelajaran (TP), Deskripsi Capaian Kompetensi otomatis, dan **Projek P5**.
  - **Kurikulum 2013 (K13)**: Penilaian Pengetahuan (KI-3), Keterampilan (KI-4), Sikap Spiritual (KI-1) & Sosial (KI-2), serta KKM.
  - **Kurikulum Kustom**: Admin sekolah dapat membuat template kurikulum sendiri (atur komponen, bobot 100%, rentang predikat, P5/Sikap).
- **Multi-Peran Guru**: Autentikasi aman dengan peran **Admin Sekolah**, **Wali Kelas**, dan **Guru Mata Pelajaran**.
- **Database SQLite (`sqlite/sqlite`) + Vercel Private Blob**:
  - Menggunakan engine resmi SQLite (`sql.js` WebAssembly).
  - Penyimpanan lokal di `data/erapor.sqlite` saat development, dan otomatis tersinkron ke **Vercel Private Blob** saat online di Vercel.
  - Dilengkapi fitur **Unduh Backup `.sqlite`**, **Pulihkan `.sqlite`**, dan **SQLite Query Explorer**.
- **Leger & Cetak E-Rapor A4/PDF**: Ekspor leger CSV dan tampilan rapor resmi siap cetak (`@media print`).

## Akun Demo Siap Pakai

| Peran | Email | Kata Sandi |
| --- | --- | --- |
| Admin Sekolah | `admin@erapor.sch.id` | `admin123` |
| Wali Kelas SD (4A - Merdeka) | `walisd@erapor.sch.id` | `guru123` |
| Wali Kelas SMP (8A - K13) | `walismp@erapor.sch.id` | `guru123` |
| Wali Kelas SMA (11 MIPA 1 - Merdeka) | `walisma@erapor.sch.id` | `guru123` |
| Guru Mata Pelajaran | `guru@erapor.sch.id` | `guru123` |

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Database SQLite otomatis dibuat dan diisi data contoh SD, SMP, dan SMA di `data/erapor.sqlite`.
