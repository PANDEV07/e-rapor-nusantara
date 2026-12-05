"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer, ArrowLeft } from "lucide-react";
import AppShell from "@/components/AppShell";
import type { Curriculum, School, StudentReportMeta } from "@/lib/types";
import { P5_RATING_LABELS } from "@/lib/grading";

interface ReportResponse {
  school: School;
  student: {
    id: number;
    nis: string;
    nisn: string;
    name: string;
    gender: string;
    birth_place: string;
    birth_date: string;
    parent_name: string;
    address: string;
    class_id: number;
    class_name: string;
    jenjang: string;
    grade_level: number;
    fase: string;
    homeroom_teacher_name: string | null;
    homeroom_teacher_nip: string | null;
  };
  curriculum: Curriculum;
  grades: Array<{
    class_subject_id: number;
    subject_code: string;
    subject_name: string;
    subject_category: string;
    kkm: number;
    teacher_name: string;
    knowledge_score: number | null;
    skill_score: number | null;
    final_score: number | null;
    predicate: string;
    passed: boolean;
    final_description: string;
  }>;
  reportMeta: StudentReportMeta;
  summary: {
    totalScore: number;
    averageScore: number | null;
    rank: number | null;
    totalStudentsInClass: number;
    passedCount: number;
    subjectCount: number;
  };
}

export default function StudentReportDetailPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params?.studentId;
  const [data, setData] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    fetch(`/api/reports?studentId=${studentId}`)
      .then(async (r) => (r.ok ? ((await r.json()) as ReportResponse) : null))
      .then((d) => {
        if (!active) return;
        if (d && d.student) setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const isK13 = data?.curriculum.type === "k13";

  return (
    <AppShell
      title={data ? `E-Rapor: ${data.student.name}` : "Preview e-Rapor"}
      subtitle={
        data
          ? `${data.student.jenjang} Kelas ${data.student.class_name} (${data.student.fase}), ${data.curriculum.name}`
          : "Memuat dokumen rapor…"
      }
      actions={
        <div className="flex items-center gap-2 no-print">
          <Link
            href={data ? `/rapor?classId=${data.student.class_id}` : "/rapor"}
            className="hm-btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Kembali
          </Link>
          <button type="button" onClick={() => window.print()} className="hm-btn-primary">
            <Printer className="w-4 h-4" aria-hidden="true" />
            Cetak atau simpan PDF
          </button>
        </div>
      }
    >
      {loading || !data ? (
        <div className="hm-well p-12 text-center text-muted text-sm">
          Memuat laporan hasil belajar…
        </div>
      ) : (
        <article className="print-container bg-paper max-w-[210mm] mx-auto p-6 sm:p-10 border border-ink text-ink space-y-6">
          {/* Kop Sekolah */}
          <header className="border-b-2 border-ink pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 bg-mark shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-xl font-bold text-ink leading-tight max-w-none">
                  {data.school.name}
                </h2>
                <p className="text-xs text-muted num">
                  Laporan Hasil Belajar Peserta Didik, NPSN {data.school.npsn}, {data.school.address}, {data.school.city}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 text-xs font-bold border-2 border-ink shrink-0">
              {data.student.jenjang}
            </span>
          </header>

          {/* Identitas Peserta Didik */}
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs bg-paper-2 p-4">
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">Nama peserta didik</dt>
              <dd className="col-span-7 font-bold text-ink">: {data.student.name}</dd>
            </div>
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">Kelas dan fase</dt>
              <dd className="col-span-7 font-bold text-ink">
                : {data.student.class_name} ({data.student.fase})
              </dd>
            </div>
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">NIS / NISN</dt>
              <dd className="col-span-7 font-semibold num text-ink">
                : {data.student.nis} / {data.student.nisn || "-"}
              </dd>
            </div>
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">Semester</dt>
              <dd className="col-span-7 font-semibold text-ink">
                : {data.reportMeta.semester === 1 ? "1 (Ganjil)" : "2 (Genap)"}
              </dd>
            </div>
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">Kurikulum</dt>
              <dd className="col-span-7 font-semibold text-ink">: {data.curriculum.name}</dd>
            </div>
            <div className="grid grid-cols-12">
              <dt className="col-span-5 text-muted">Tahun pelajaran</dt>
              <dd className="col-span-7 font-semibold num text-ink">: {data.reportMeta.academic_year}</dd>
            </div>
          </dl>

          {/* Sikap (K13 / Custom) */}
          {data.curriculum.show_attitude && (
            <section className="space-y-2 print-break-avoid">
              <h3 className="font-display text-sm font-bold text-ink">
                A. Penilaian sikap (KI-1 dan KI-2)
              </h3>
              <table className="w-full text-xs border border-ink border-collapse">
                <tbody>
                  <tr>
                    <td className="border border-ink p-2 font-semibold w-44 bg-paper-2">
                      Sikap spiritual (KI-1)
                    </td>
                    <td className="border border-ink p-2">
                      {data.reportMeta.attitude_spiritual}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-ink p-2 font-semibold bg-paper-2">
                      Sikap sosial (KI-2)
                    </td>
                    <td className="border border-ink p-2">
                      {data.reportMeta.attitude_social}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          )}

          {/* Tabel Nilai Akademik */}
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold text-ink">
              {data.curriculum.show_attitude
                ? "B. Capaian pengetahuan dan keterampilan"
                : "A. Capaian hasil belajar intrakurikuler"}
            </h3>
            <table className="w-full text-xs border border-ink border-collapse">
              <thead>
                <tr className="bg-paper-2 text-ink">
                  <th className="border border-ink py-2 px-2 w-8 text-center">No</th>
                  <th className="border border-ink py-2 px-2.5 text-left w-44">Mata pelajaran</th>
                  <th className="border border-ink py-2 px-1.5 text-center w-12">
                    {isK13 ? "KKM" : "KKTP"}
                  </th>
                  {isK13 ? (
                    <>
                      <th className="border border-ink py-2 px-1.5 text-center w-14">KI-3</th>
                      <th className="border border-ink py-2 px-1.5 text-center w-14">KI-4</th>
                    </>
                  ) : null}
                  <th className="border border-ink py-2 px-1.5 text-center w-16">Nilai akhir</th>
                  <th className="border border-ink py-2 px-1.5 text-center w-14">Predikat</th>
                  <th className="border border-ink py-2 px-2.5 text-left">Capaian kompetensi</th>
                </tr>
              </thead>
              <tbody>
                {data.grades.map((g, idx) => (
                  <tr key={g.class_subject_id} className="align-top">
                    <td className="border border-ink py-2 px-2 text-center num">{idx + 1}</td>
                    <td className="border border-ink py-2 px-2.5">
                      <div className="font-semibold">{g.subject_name}</div>
                      <div className="text-xs text-muted">{g.subject_category}</div>
                    </td>
                    <td className="border border-ink py-2 px-1.5 text-center num">{g.kkm}</td>
                    {isK13 ? (
                      <>
                        <td className="border border-ink py-2 px-1.5 text-center num">
                          {g.knowledge_score ?? "-"}
                        </td>
                        <td className="border border-ink py-2 px-1.5 text-center num">
                          {g.skill_score ?? "-"}
                        </td>
                      </>
                    ) : null}
                    <td className="border border-ink py-2 px-1.5 text-center num font-bold">
                      {g.final_score ?? "-"}
                    </td>
                    <td className="border border-ink py-2 px-1.5 text-center font-bold">
                      {g.predicate}
                    </td>
                    <td className="border border-ink py-2 px-2.5 leading-relaxed">
                      {g.final_description || "-"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-paper-2 font-bold">
                  <td colSpan={isK13 ? 5 : 3} className="border border-ink py-2 px-2.5 text-right">
                    Rata-rata nilai dan ketuntasan mapel
                  </td>
                  <td className="border border-ink py-2 px-1.5 text-center num">
                    {data.summary.averageScore ?? "-"}
                  </td>
                  <td colSpan={2} className="border border-ink py-2 px-2.5 num">
                    Tuntas {data.summary.passedCount} dari {data.summary.subjectCount} mapel
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Projek P5 */}
          {data.curriculum.show_p5 && data.reportMeta.p5.length > 0 && (
            <section className="space-y-2 print-break-avoid">
              <h3 className="font-display text-sm font-bold text-ink">
                Projek Penguatan Profil Pelajar Pancasila (P5)
              </h3>
              <table className="w-full text-xs border border-ink border-collapse">
                <thead>
                  <tr className="bg-paper-2">
                    <th className="border border-ink py-1.5 px-2 text-left w-36">Tema dan judul</th>
                    <th className="border border-ink py-1.5 px-2 text-left w-36">Dimensi</th>
                    <th className="border border-ink py-1.5 px-2 text-center w-24">Capaian</th>
                    <th className="border border-ink py-1.5 px-2 text-left">Catatan proses</th>
                  </tr>
                </thead>
                <tbody>
                  {data.reportMeta.p5.map((p, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="border border-ink py-1.5 px-2">
                        <div className="font-bold">{p.project_title}</div>
                        <div className="text-xs text-muted">{p.theme}</div>
                      </td>
                      <td className="border border-ink py-1.5 px-2">{p.dimension}</td>
                      <td className="border border-ink py-1.5 px-2 text-center font-bold">
                        <div>{p.rating}</div>
                        <div className="text-xs font-normal text-muted">
                          {P5_RATING_LABELS[p.rating]?.full || ""}
                        </div>
                      </td>
                      <td className="border border-ink py-1.5 px-2">{p.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Ekskul & Ketidakhadiran */}
          <div className="grid sm:grid-cols-12 gap-4 print-break-avoid">
            <section className="sm:col-span-7 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-ink">Ekstrakurikuler</h3>
              <table className="w-full text-xs border border-ink border-collapse">
                <thead>
                  <tr className="bg-paper-2">
                    <th className="border border-ink py-1.5 px-2 text-left">Kegiatan</th>
                    <th className="border border-ink py-1.5 px-2 text-center w-24">Predikat</th>
                    <th className="border border-ink py-1.5 px-2 text-left">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.reportMeta.extracurriculars.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="border border-ink py-2 px-2 text-center text-muted">
                        -
                      </td>
                    </tr>
                  ) : (
                    data.reportMeta.extracurriculars.map((ex, i) => (
                      <tr key={i}>
                        <td className="border border-ink py-1.5 px-2 font-semibold">{ex.name}</td>
                        <td className="border border-ink py-1.5 px-2 text-center">{ex.predicate}</td>
                        <td className="border border-ink py-1.5 px-2">{ex.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>

            <section className="sm:col-span-5 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-ink">Ketidakhadiran</h3>
              <table className="w-full text-xs border border-ink border-collapse">
                <tbody>
                  <tr>
                    <td className="border border-ink py-1.5 px-2.5">Sakit</td>
                    <td className="border border-ink py-1.5 px-2.5 text-right num font-semibold">
                      {data.reportMeta.sick_days} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-ink py-1.5 px-2.5">Izin</td>
                    <td className="border border-ink py-1.5 px-2.5 text-right num font-semibold">
                      {data.reportMeta.permission_days} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-ink py-1.5 px-2.5">Tanpa keterangan</td>
                    <td className="border border-ink py-1.5 px-2.5 text-right num font-semibold">
                      {data.reportMeta.absent_days} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          {/* Catatan Wali Kelas & Keputusan */}
          <section className="space-y-2 print-break-avoid">
            <h3 className="font-display text-sm font-bold text-ink">Catatan wali kelas</h3>
            <div className="border border-ink p-3 text-xs leading-relaxed min-h-14">
              {data.reportMeta.homeroom_note || "Tetap semangat belajar dan tingkatkan prestasi."}
            </div>
            {data.reportMeta.promotion_status && data.reportMeta.promotion_status !== "Lanjut Semester" && (
              <div className="border-2 border-ink bg-paper-2 p-3 text-xs">
                <strong>Keputusan:</strong> Berdasarkan pencapaian seluruh kompetensi, peserta didik dinyatakan{" "}
                <strong className="underline">{data.reportMeta.promotion_status}</strong>.
              </div>
            )}
          </section>

          {/* Tanda Tangan */}
          <footer className="pt-4 grid grid-cols-3 gap-6 text-xs text-center print-break-avoid">
            <div>
              <p className="mb-16">
                Mengetahui,
                <br />
                Orang Tua atau Wali
              </p>
              <p className="font-bold underline">{data.student.parent_name || "..........................."}</p>
            </div>
            <div>
              <p className="mb-16">
                Mengetahui,
                <br />
                Kepala Sekolah
              </p>
              <p className="font-bold underline">{data.school.principal_name}</p>
              <p className="text-xs text-muted num">NIP {data.school.principal_nip || "-"}</p>
            </div>
            <div>
              <p className="mb-16">
                {data.school.report_place}, {data.school.report_date}
                <br />
                Wali Kelas {data.student.class_name}
              </p>
              <p className="font-bold underline">
                {data.student.homeroom_teacher_name || "..........................."}
              </p>
              <p className="text-xs text-muted num">
                NIP {data.student.homeroom_teacher_nip || "-"}
              </p>
            </div>
          </footer>
        </article>
      )}
    </AppShell>
  );
}
