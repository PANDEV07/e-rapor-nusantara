"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer, ArrowLeft, GraduationCap } from "lucide-react";
import AppShell from "@/components/AppShell";
import type {
  Curriculum,
  School,
  StudentReportMeta,
} from "@/lib/types";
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
    fetch(`/api/reports?studentId=${studentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [studentId]);

  const isK13 = data?.curriculum.type === "k13";

  return (
    <AppShell
      title={data ? `E-Rapor — ${data.student.name}` : "Preview E-Rapor"}
      subtitle={
        data
          ? `${data.student.jenjang} Kelas ${data.student.class_name} (${data.student.fase}) • ${data.curriculum.name}`
          : "Memuat dokumen rapor..."
      }
      actions={
        <div className="flex items-center gap-2 no-print">
          <Link
            href={data ? `/rapor?classId=${data.student.class_id}` : "/rapor"}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali
          </Link>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-4 h-4" /> Cetak / Simpan PDF
          </button>
        </div>
      }
    >
      {loading || !data ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
          Memuat laporan hasil belajar...
        </div>
      ) : (
        <div className="print-container bg-white max-w-[210mm] mx-auto p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-sm text-slate-900 space-y-6">
          {/* KOP SEKOLAH */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div className="flex-1 text-center">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
                Laporan Hasil Belajar Peserta Didik (E-Rapor)
              </p>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-950">
                {data.school.name}
              </h1>
              <p className="text-xs text-slate-600">
                NPSN: {data.school.npsn} • {data.school.address}, {data.school.city}
              </p>
            </div>
            <div className="w-14 text-right">
              <span className="inline-block px-2 py-1 text-xs font-extrabold border-2 border-slate-900 rounded">
                {data.student.jenjang}
              </span>
            </div>
          </div>

          {/* IDENTITAS PESERTA DIDIK */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-xs bg-slate-50/70 p-4 rounded-xl border border-slate-200">
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">Nama Peserta Didik</span>
              <span className="col-span-7 font-bold">: {data.student.name}</span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">Kelas / Fase</span>
              <span className="col-span-7 font-bold">
                : {data.student.class_name} ({data.student.fase})
              </span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">NIS / NISN</span>
              <span className="col-span-7 font-mono font-semibold">
                : {data.student.nis} / {data.student.nisn || "-"}
              </span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">Semester</span>
              <span className="col-span-7 font-semibold">
                : {data.reportMeta.semester === 1 ? "1 (Ganjil)" : "2 (Genap)"}
              </span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">Kurikulum</span>
              <span className="col-span-7 font-semibold">: {data.curriculum.name}</span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-5 text-slate-600">Tahun Pelajaran</span>
              <span className="col-span-7 font-semibold">: {data.reportMeta.academic_year}</span>
            </div>
          </div>

          {/* SIKAP (K13 / Custom with Attitude) */}
          {data.curriculum.show_attitude && (
            <div className="space-y-2 print-break-avoid">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                A. Penilaian Sikap (KI-1 &amp; KI-2)
              </h2>
              <table className="w-full text-xs border border-slate-400 border-collapse">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 p-2 font-bold w-40 bg-slate-50">
                      Sikap Spiritual (KI-1)
                    </td>
                    <td className="border border-slate-400 p-2">
                      {data.reportMeta.attitude_spiritual}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 p-2 font-bold bg-slate-50">
                      Sikap Sosial (KI-2)
                    </td>
                    <td className="border border-slate-400 p-2">
                      {data.reportMeta.attitude_social}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* TABEL NILAI AKADEMIK */}
          <div className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              {data.curriculum.show_attitude
                ? "B. Capaian Pengetahuan & Keterampilan"
                : "A. Capaian Hasil Belajar Intrakurikuler"}
            </h2>
            <table className="w-full text-xs border border-slate-400 border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-400 py-2 px-2 w-8 text-center">No</th>
                  <th className="border border-slate-400 py-2 px-2.5 text-left w-44">
                    Mata Pelajaran
                  </th>
                  <th className="border border-slate-400 py-2 px-1.5 text-center w-12">
                    {isK13 ? "KKM" : "KKTP"}
                  </th>
                  {isK13 ? (
                    <>
                      <th className="border border-slate-400 py-2 px-1.5 text-center w-14">KI-3</th>
                      <th className="border border-slate-400 py-2 px-1.5 text-center w-14">KI-4</th>
                    </>
                  ) : null}
                  <th className="border border-slate-400 py-2 px-1.5 text-center w-16">
                    Nilai Akhir
                  </th>
                  <th className="border border-slate-400 py-2 px-1.5 text-center w-14">
                    Predikat
                  </th>
                  <th className="border border-slate-400 py-2 px-2.5 text-left">
                    Capaian Kompetensi
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.grades.map((g, idx) => (
                  <tr key={g.class_subject_id} className="align-top">
                    <td className="border border-slate-400 py-2 px-2 text-center font-mono">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-400 py-2 px-2.5">
                      <div className="font-semibold">{g.subject_name}</div>
                      <div className="text-[10px] text-slate-500">{g.subject_category}</div>
                    </td>
                    <td className="border border-slate-400 py-2 px-1.5 text-center font-mono">
                      {g.kkm}
                    </td>
                    {isK13 ? (
                      <>
                        <td className="border border-slate-400 py-2 px-1.5 text-center font-mono">
                          {g.knowledge_score ?? "-"}
                        </td>
                        <td className="border border-slate-400 py-2 px-1.5 text-center font-mono">
                          {g.skill_score ?? "-"}
                        </td>
                      </>
                    ) : null}
                    <td className="border border-slate-400 py-2 px-1.5 text-center font-mono font-bold">
                      {g.final_score ?? "-"}
                    </td>
                    <td className="border border-slate-400 py-2 px-1.5 text-center font-bold">
                      {g.predicate}
                    </td>
                    <td className="border border-slate-400 py-2 px-2.5 leading-relaxed">
                      {g.final_description || "-"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td
                    colSpan={isK13 ? 5 : 3}
                    className="border border-slate-400 py-2 px-2.5 text-right"
                  >
                    Rata-Rata Nilai / Ketuntasan Mapel
                  </td>
                  <td className="border border-slate-400 py-2 px-1.5 text-center font-mono">
                    {data.summary.averageScore ?? "-"}
                  </td>
                  <td colSpan={2} className="border border-slate-400 py-2 px-2.5">
                    Tuntas {data.summary.passedCount} dari {data.summary.subjectCount} mapel
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* PROJEK P5 (KURIKULUM MERDEKA) */}
          {data.curriculum.show_p5 && data.reportMeta.p5.length > 0 && (
            <div className="space-y-2 print-break-avoid">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Projek Penguatan Profil Pelajar Pancasila (P5)
              </h2>
              <table className="w-full text-xs border border-slate-400 border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 py-1.5 px-2 text-left w-36">Tema &amp; Judul</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left w-36">Dimensi</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-center w-24">Capaian</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Catatan Proses</th>
                  </tr>
                </thead>
                <tbody>
                  {data.reportMeta.p5.map((p, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="border border-slate-400 py-1.5 px-2">
                        <div className="font-bold">{p.project_title}</div>
                        <div className="text-[10px] text-slate-500">{p.theme}</div>
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2">{p.dimension}</td>
                      <td className="border border-slate-400 py-1.5 px-2 text-center font-bold">
                        {p.rating}
                        <div className="text-[9px] font-normal text-slate-500">
                          {P5_RATING_LABELS[p.rating]?.full || ""}
                        </div>
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2">{p.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* EKSKUL & KETIDAKHADIRAN */}
          <div className="grid sm:grid-cols-12 gap-4 print-break-avoid">
            <div className="sm:col-span-7 space-y-1.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Ekstrakurikuler
              </h2>
              <table className="w-full text-xs border border-slate-400 border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Kegiatan</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-center w-24">Predikat</th>
                    <th className="border border-slate-400 py-1.5 px-2 text-left">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.reportMeta.extracurriculars.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="border border-slate-400 py-2 px-2 text-center text-slate-400">
                        —
                      </td>
                    </tr>
                  ) : (
                    data.reportMeta.extracurriculars.map((ex, i) => (
                      <tr key={i}>
                        <td className="border border-slate-400 py-1.5 px-2 font-semibold">{ex.name}</td>
                        <td className="border border-slate-400 py-1.5 px-2 text-center">{ex.predicate}</td>
                        <td className="border border-slate-400 py-1.5 px-2">{ex.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Ketidakhadiran
              </h2>
              <table className="w-full text-xs border border-slate-400 border-collapse">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-2.5">Sakit</td>
                    <td className="border border-slate-400 py-1.5 px-2.5 text-right font-mono font-semibold">
                      {data.reportMeta.sick_days} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-2.5">Izin</td>
                    <td className="border border-slate-400 py-1.5 px-2.5 text-right font-mono font-semibold">
                      {data.reportMeta.permission_days} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1.5 px-2.5">Tanpa Keterangan</td>
                    <td className="border border-slate-400 py-1.5 px-2.5 text-right font-mono font-semibold">
                      {data.reportMeta.absent_days} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* CATATAN WALI KELAS & KEPUTUSAN */}
          <div className="space-y-2 print-break-avoid">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Catatan Wali Kelas
            </h2>
            <div className="border border-slate-400 p-3 text-xs leading-relaxed min-h-14">
              {data.reportMeta.homeroom_note || "Tetap semangat belajar dan tingkatkan prestasi."}
            </div>
            {data.reportMeta.promotion_status && data.reportMeta.promotion_status !== "Lanjut Semester" && (
              <div className="border border-slate-800 bg-slate-50 p-3 text-xs">
                <strong>Keputusan:</strong> Berdasarkan pencapaian seluruh kompetensi, peserta didik dinyatakan{" "}
                <strong className="uppercase underline">{data.reportMeta.promotion_status}</strong>.
              </div>
            )}
          </div>

          {/* TANDA TANGAN */}
          <div className="pt-4 grid grid-cols-3 gap-6 text-xs text-center print-break-avoid">
            <div>
              <p className="mb-16">Mengetahui,<br />Orang Tua / Wali</p>
              <p className="font-bold underline">{data.student.parent_name || "..........................."}</p>
            </div>
            <div>
              <p className="mb-16">Mengetahui,<br />Kepala Sekolah</p>
              <p className="font-bold underline">{data.school.principal_name}</p>
              <p className="text-[10px] font-mono">NIP. {data.school.principal_nip || "-"}</p>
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
              <p className="text-[10px] font-mono">
                NIP. {data.student.homeroom_teacher_nip || "-"}
              </p>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
