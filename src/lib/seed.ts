import type { Database } from "sql.js";
import { hashPassword } from "./auth";
import { computeGradeFromScores, generateCompetencyDescription } from "./grading";
import type { CurriculumComponent, GradingScaleItem } from "./types";

export const DEFAULT_MERDEKA_COMPONENTS: CurriculumComponent[] = [
  { key: "formatif", label: "Asesmen Formatif", shortLabel: "Formatif", weight: 30, category: "umum" },
  { key: "sumatif_lm", label: "Sumatif Lingkup Materi", shortLabel: "Sumatif LM", weight: 40, category: "umum" },
  { key: "sas", label: "Sumatif Akhir Semester", shortLabel: "SAS", weight: 30, category: "umum" },
];

export const DEFAULT_K13_COMPONENTS: CurriculumComponent[] = [
  { key: "uh", label: "Ulangan Harian (KI-3)", shortLabel: "UH", weight: 30, category: "pengetahuan" },
  { key: "pts", label: "Penilaian Tengah Semester (KI-3)", shortLabel: "PTS", weight: 20, category: "pengetahuan" },
  { key: "pas", label: "Penilaian Akhir Semester (KI-3)", shortLabel: "PAS", weight: 25, category: "pengetahuan" },
  { key: "keterampilan", label: "Praktik / Proyek (KI-4)", shortLabel: "KI-4", weight: 25, category: "keterampilan" },
];

export const DEFAULT_CUSTOM_COMPONENTS: CurriculumComponent[] = [
  { key: "tugas", label: "Tugas & Partisipasi", shortLabel: "Tugas", weight: 25, category: "umum" },
  { key: "proyek", label: "Proyek / Portofolio", shortLabel: "Proyek", weight: 25, category: "keterampilan" },
  { key: "ujian_tengah", label: "Evaluasi Tengah Semester", shortLabel: "ETS", weight: 20, category: "pengetahuan" },
  { key: "ujian_akhir", label: "Evaluasi Akhir Semester", shortLabel: "EAS", weight: 30, category: "pengetahuan" },
];

export const DEFAULT_GRADING_SCALE: GradingScaleItem[] = [
  {
    grade: "A",
    min: 90,
    max: 100,
    label: "Sangat Baik",
    prefixHigh: "Menunjukkan penguasaan yang sangat baik dalam",
    prefixLow: "Pertahankan konsistensi dan kembangkan eksplorasi lanjutan pada",
  },
  {
    grade: "B",
    min: 80,
    max: 89.9,
    label: "Baik",
    prefixHigh: "Menunjukkan penguasaan yang baik dalam",
    prefixLow: "Perlu penguatan dan latihan rutin pada",
  },
  {
    grade: "C",
    min: 70,
    max: 79.9,
    label: "Cukup",
    prefixHigh: "Menunjukkan penguasaan yang cukup baik dalam",
    prefixLow: "Perlu pendampingan tambahan dan latihan terstruktur pada",
  },
  {
    grade: "D",
    min: 0,
    max: 69.9,
    label: "Perlu Bimbingan",
    prefixHigh: "Mulai memahami dasar-dasar dalam",
    prefixLow: "Memerlukan bimbingan intensif dan remedial pada",
  },
];

export const STANDARD_SUBJECTS_BY_JENJANG = {
  SD: [
    { code: "PABP", name: "Pendidikan Agama dan Budi Pekerti", category: "Wajib", kkm: 75 },
    { code: "PP", name: "Pendidikan Pancasila", category: "Wajib", kkm: 75 },
    { code: "BIND", name: "Bahasa Indonesia", category: "Wajib", kkm: 75 },
    { code: "MTK", name: "Matematika", category: "Wajib", kkm: 72 },
    { code: "IPAS", name: "Ilmu Pengetahuan Alam dan Sosial (IPAS)", category: "Wajib", kkm: 75 },
    { code: "PJOK", name: "Pendidikan Jasmani, Olahraga, dan Kesehatan", category: "Wajib", kkm: 75 },
    { code: "SENI", name: "Seni Budaya (Seni Rupa)", category: "Wajib", kkm: 75 },
    { code: "BING", name: "Bahasa Inggris", category: "Pilihan", kkm: 75 },
  ],
  SMP: [
    { code: "PABP", name: "Pendidikan Agama dan Budi Pekerti", category: "Wajib", kkm: 75 },
    { code: "PP", name: "Pendidikan Pancasila", category: "Wajib", kkm: 75 },
    { code: "BIND", name: "Bahasa Indonesia", category: "Wajib", kkm: 75 },
    { code: "MTK", name: "Matematika", category: "Wajib", kkm: 75 },
    { code: "IPA", name: "Ilmu Pengetahuan Alam", category: "Wajib", kkm: 75 },
    { code: "IPS", name: "Ilmu Pengetahuan Sosial", category: "Wajib", kkm: 75 },
    { code: "BING", name: "Bahasa Inggris", category: "Wajib", kkm: 75 },
    { code: "INF", name: "Informatika", category: "Wajib", kkm: 75 },
    { code: "PJOK", name: "PJOK", category: "Wajib", kkm: 75 },
  ],
  SMA: [
    { code: "PABP", name: "Pendidikan Agama dan Budi Pekerti", category: "Wajib", kkm: 78 },
    { code: "PP", name: "Pendidikan Pancasila", category: "Wajib", kkm: 78 },
    { code: "BIND", name: "Bahasa Indonesia", category: "Wajib", kkm: 78 },
    { code: "MTK", name: "Matematika", category: "Wajib", kkm: 75 },
    { code: "BING", name: "Bahasa Inggris", category: "Wajib", kkm: 78 },
    { code: "FIS", name: "Fisika", category: "Pilihan", kkm: 75 },
    { code: "KIM", name: "Kimia", category: "Pilihan", kkm: 75 },
    { code: "BIO", name: "Biologi", category: "Pilihan", kkm: 76 },
    { code: "EKO", name: "Ekonomi", category: "Pilihan", kkm: 76 },
    { code: "INF", name: "Informatika", category: "Pilihan", kkm: 78 },
  ],
} as const;

const TP_SAMPLES: Record<string, string[]> = {
  MTK: [
    "menyelesaikan operasi hitung bilangan dan pemecahan masalah kontekstual",
    "menganalisis pola, bangun geometri, serta pengukuran satuan baku",
    "menyajikan dan menafsirkan data dalam bentuk tabel dan diagram",
  ],
  BIND: [
    "memahami ide pokok dan informasi tersirat dari teks bacaan",
    "menulis teks narasi dan deskripsi dengan ejaan serta tanda baca yang tepat",
    "menyampaikan gagasan secara lisan dengan runtut dan santun",
  ],
  IPAS: [
    "mengidentifikasi bagian tubuh tumbuhan, siklus hidup, dan ekosistem sekitar",
    "menjelaskan perubahan wujud zat serta pemanfaatan energi dalam kehidupan sehari-hari",
    "mengenal keragaman budaya dan sejarah lokal Indonesia",
  ],
  IPA: [
    "menganalisis sistem organ tubuh manusia dan keterkaitannya dengan kesehatan",
    "menerapkan konsep gaya, gerak, dan energi dalam percobaan sederhana",
    "menyusun laporan hasil pengamatan ilmiah secara sistematis",
  ],
  IPS: [
    "menganalisis interaksi sosial dan dinamika kependudukan di Indonesia",
    "menjelaskan kegiatan ekonomi produksi, distribusi, dan konsumsi masyarakat",
  ],
  BING: [
    "memahami kosakata dan ungkapan komunikatif dalam percakapan sehari-hari",
    "menyusun teks pendek berbahasa Inggris dengan struktur tata bahasa yang tepat",
  ],
  FIS: [
    "menerapkan hukum Newton dan dinamika gerak pada sistem benda",
    "menganalisis konsep usaha, energi mekanik, dan hukum kekekalan energi",
    "melakukan pengukuran besaran fisika dengan ketelitian alat ukur",
  ],
  KIM: [
    "menganalisis struktur atom, sistem periodik unsur, dan ikatan kimia",
    "menyelesaikan perhitungan stoikiometri reaksi kimia sederhana",
  ],
  BIO: [
    "menganalisis struktur sel, jaringan, dan mekanisme transpor membran",
    "mengevaluasi keanekaragaman hayati dan upaya pelestarian ekosistem",
  ],
  INF: [
    "merancang algoritma pemecahan masalah dengan berpikir komputasional",
    "mengelola data terstruktur serta menerapkan etika keamanan digital",
  ],
  PP: [
    "menerapkan nilai-nilai Pancasila dalam kehidupan di sekolah dan masyarakat",
    "memahami hak, kewajiban, serta semangat gotong royong dalam keberagaman",
  ],
  PABP: [
    "mempraktikkan akhlak mulia, kejujuran, dan kepedulian terhadap sesama",
    "memahami ajaran ibadah pokok serta penerapannya dalam keseharian",
  ],
};

function exec(db: Database, sql: string, params: unknown[] = []): number {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params as never[]);
    stmt.step();
  } finally {
    stmt.free();
  }
  const res = db.exec("SELECT last_insert_rowid() AS id");
  return Number(res[0]?.values[0]?.[0] ?? 0);
}

export function seedDatabaseIfEmpty(db: Database): boolean {
  const existing = db.exec("SELECT COUNT(*) FROM users");
  const count = Number(existing[0]?.values[0]?.[0] ?? 0);
  if (count > 0) return false;

  const year = "2026/2027";
  const sem = 1;

  // 1. School profile
  exec(
    db,
    `INSERT INTO schools (id, name, npsn, jenjang_default, address, city, principal_name, principal_nip, academic_year, semester, report_date, report_place)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "Sekolah Terpadu Nusantara",
      "20109482",
      "SD",
      "Jl. Pendidikan Raya No. 45, Kebayoran Baru",
      "Jakarta Selatan",
      "Dr. Hendra Wijaya, M.Pd.",
      "197405121999031004",
      year,
      sem,
      "19 Desember 2026",
      "Jakarta",
    ]
  );

  // 2. Demo Users (Admin, Wali Kelas SD/SMP/SMA, Guru Mapel)
  const adminHash = hashPassword("admin123");
  const guruHash = hashPassword("guru123");

  const adminId = exec(
    db,
    `INSERT INTO users (name, email, nip, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    ["Rizky Pratama, S.Kom.", "admin@erapor.sch.id", "198902142015041001", adminHash, "admin"]
  );
  const waliSdId = exec(
    db,
    `INSERT INTO users (name, email, nip, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    ["Ibu Siti Rahmawati, S.Pd.SD", "walisd@erapor.sch.id", "198508192010012012", guruHash, "wali_kelas"]
  );
  const waliSmpId = exec(
    db,
    `INSERT INTO users (name, email, nip, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    ["Bapak Budi Santoso, M.Pd.", "walismp@erapor.sch.id", "198203212008011007", guruHash, "wali_kelas"]
  );
  const waliSmaId = exec(
    db,
    `INSERT INTO users (name, email, nip, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    ["Ibu Dewi Lestari, S.Si., M.Pd.", "walisma@erapor.sch.id", "198711042011012009", guruHash, "wali_kelas"]
  );
  const guruMapelId = exec(
    db,
    `INSERT INTO users (name, email, nip, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    ["Bapak Ahmad Fauzi, S.Pd.", "guru@erapor.sch.id", "199106152019031005", guruHash, "guru_mapel"]
  );

  // 3. Curricula (Kurikulum Merdeka, Kurikulum 2013, Kurikulum Kustom Terpadu)
  const merdekaId = exec(
    db,
    `INSERT INTO curricula (code, name, type, description, kkm_default, components_json, grading_scale_json, show_p5, show_attitude, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "KURMER",
      "Kurikulum Merdeka",
      "merdeka",
      "Penilaian berbasis Capaian Pembelajaran (CP) & Tujuan Pembelajaran (TP), nilai akhir tunggal (Formatif + Sumatif LM + SAS), deskripsi capaian kompetensi, serta Projek Penguatan Profil Pelajar Pancasila (P5).",
      75,
      JSON.stringify(DEFAULT_MERDEKA_COMPONENTS),
      JSON.stringify(DEFAULT_GRADING_SCALE),
      1,
      0,
      1,
    ]
  );

  const k13Id = exec(
    db,
    `INSERT INTO curricula (code, name, type, description, kkm_default, components_json, grading_scale_json, show_p5, show_attitude, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "K13",
      "Kurikulum 2013 (K13)",
      "k13",
      "Penilaian terpisah untuk Kompetensi Pengetahuan (KI-3: UH, PTS, PAS), Keterampilan (KI-4: Praktik/Proyek), serta Sikap Spiritual (KI-1) dan Sikap Sosial (KI-2) dengan ketuntasan KKM.",
      75,
      JSON.stringify(DEFAULT_K13_COMPONENTS),
      JSON.stringify(DEFAULT_GRADING_SCALE),
      0,
      1,
      0,
    ]
  );

  exec(
    db,
    `INSERT INTO curricula (code, name, type, description, kkm_default, components_json, grading_scale_json, show_p5, show_attitude, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "CUSTOM-PLUS",
      "Kurikulum Terpadu Sekolah (Kustom)",
      "custom",
      "Template kurikulum fleksibel yang menggabungkan tugas, proyek portofolio, evaluasi tengah & akhir semester, lengkap dengan P5 dan catatan sikap.",
      78,
      JSON.stringify(DEFAULT_CUSTOM_COMPONENTS),
      JSON.stringify(DEFAULT_GRADING_SCALE),
      1,
      1,
      0,
    ]
  );

  // 4. Subjects across SD, SMP, SMA
  const subjectIds: Record<string, number> = {};
  for (const jenjang of ["SD", "SMP", "SMA"] as const) {
    for (const s of STANDARD_SUBJECTS_BY_JENJANG[jenjang]) {
      const sid = exec(
        db,
        `INSERT INTO subjects (code, name, jenjang, category, kkm, description) VALUES (?, ?, ?, ?, ?, ?)`,
        [s.code, s.name, jenjang, s.category, s.kkm, `Mata pelajaran ${s.name} tingkat ${jenjang}`]
      );
      subjectIds[`${jenjang}:${s.code}`] = sid;
    }
  }

  // 5. Classes (SD 4A - Merdeka, SMP 8A - K13, SMA 11 MIPA 1 - Merdeka)
  const classSdId = exec(
    db,
    `INSERT INTO classes (name, jenjang, grade_level, fase, curriculum_id, homeroom_teacher_id, academic_year, semester)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ["4A", "SD", 4, "Fase B", merdekaId, waliSdId, year, sem]
  );
  const classSmpId = exec(
    db,
    `INSERT INTO classes (name, jenjang, grade_level, fase, curriculum_id, homeroom_teacher_id, academic_year, semester)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ["8A", "SMP", 8, "Fase D", k13Id, waliSmpId, year, sem]
  );
  const classSmaId = exec(
    db,
    `INSERT INTO classes (name, jenjang, grade_level, fase, curriculum_id, homeroom_teacher_id, academic_year, semester)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ["11 MIPA 1", "SMA", 11, "Fase F", merdekaId, waliSmaId, year, sem]
  );

  // 6. Attach Subjects to Classes
  const sdCodes = ["PABP", "PP", "BIND", "MTK", "IPAS", "BING"];
  const smpCodes = ["PABP", "BIND", "MTK", "IPA", "IPS", "BING", "INF"];
  const smaCodes = ["BIND", "MTK", "BING", "FIS", "KIM", "BIO", "INF"];

  const classSubjectMap: Record<string, { csId: number; code: string; name: string; kkm: number; tpList: string[] }[]> = {
    SD: [],
    SMP: [],
    SMA: [],
  };

  const attachSubjects = (
    jenjang: "SD" | "SMP" | "SMA",
    classId: number,
    codes: string[],
    homeroomId: number
  ) => {
    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];
      const meta = STANDARD_SUBJECTS_BY_JENJANG[jenjang].find((s) => s.code === code)!;
      const teacherId = code === "MTK" || code === "IPA" || code === "FIS" || code === "INF" ? guruMapelId : homeroomId;
      const tpList = TP_SAMPLES[code] || [`menguasai konsep dasar ${meta.name}`, `menerapkan pemahaman ${meta.name} dalam latihan`];
      const csId = exec(
        db,
        `INSERT INTO class_subjects (class_id, subject_id, teacher_id, kkm_override, tp_list_json) VALUES (?, ?, ?, ?, ?)`,
        [classId, subjectIds[`${jenjang}:${code}`], teacherId, meta.kkm, JSON.stringify(tpList)]
      );
      classSubjectMap[jenjang].push({ csId, code, name: meta.name, kkm: meta.kkm, tpList });
    }
  };

  attachSubjects("SD", classSdId, sdCodes, waliSdId);
  attachSubjects("SMP", classSmpId, smpCodes, waliSmpId);
  attachSubjects("SMA", classSmaId, smaCodes, waliSmaId);

  // 7. Students across SD, SMP, SMA
  const sdStudents = [
    { nis: "240101", nisn: "0156123401", name: "Aisyah Putri Ramadhani", gender: "P", birth_place: "Jakarta", birth_date: "2016-04-12", parent_name: "Budi Hartono", base: 91 },
    { nis: "240102", nisn: "0156123402", name: "Bagas Adi Nugroho", gender: "L", birth_place: "Bandung", birth_date: "2016-07-23", parent_name: "Slamet Nugroho", base: 83 },
    { nis: "240103", nisn: "0156123403", name: "Citra Kirana Maharani", gender: "P", birth_place: "Depok", birth_date: "2016-02-09", parent_name: "Agus Setiawan", base: 88 },
    { nis: "240104", nisn: "0156123404", name: "Dimas Pratama Putra", gender: "L", birth_place: "Jakarta", birth_date: "2016-11-18", parent_name: "Hendra Putra", base: 74 },
    { nis: "240105", nisn: "0156123405", name: "Nayla Azzahra Kusuma", gender: "P", birth_place: "Tangerang", birth_date: "2016-06-03", parent_name: "Dedi Kusuma", base: 94 },
    { nis: "240106", nisn: "0156123406", name: "Rafa Alfarizi Hakim", gender: "L", birth_place: "Bekasi", birth_date: "2016-09-27", parent_name: "Fajar Hakim", base: 80 },
  ];

  const smpStudents = [
    { nis: "220801", nisn: "0128456701", name: "Arjuna Mahendra Wijaya", gender: "L", birth_place: "Jakarta", birth_date: "2012-03-14", parent_name: "Yudi Wijaya", base: 86 },
    { nis: "220802", nisn: "0128456702", name: "Bunga Melati Sari", gender: "P", birth_place: "Bogor", birth_date: "2012-08-22", parent_name: "Suharto", base: 92 },
    { nis: "220803", nisn: "0128456703", name: "Farhan Maulana Rizki", gender: "L", birth_place: "Jakarta", birth_date: "2012-01-30", parent_name: "Mulyadi", base: 78 },
    { nis: "220804", nisn: "0128456704", name: "Keisha Anindita Putri", gender: "P", birth_place: "Surabaya", birth_date: "2012-10-11", parent_name: "Arif Budiman", base: 89 },
    { nis: "220805", nisn: "0128456705", name: "Reza Pahlevi Saputra", gender: "L", birth_place: "Jakarta", birth_date: "2012-05-05", parent_name: "Joko Saputra", base: 72 },
  ];

  const smaStudents = [
    { nis: "201101", nisn: "0094789101", name: "Alvaro Ramadhan Baskara", gender: "L", birth_place: "Jakarta", birth_date: "2009-09-02", parent_name: "Ir. Baskara", base: 90 },
    { nis: "201102", nisn: "0094789102", name: "Clarissa Aurelia Tan", gender: "P", birth_place: "Semarang", birth_date: "2009-04-19", parent_name: "Wijaya Tan", base: 95 },
    { nis: "201103", nisn: "0094789103", name: "Farel Aditya Kurniawan", gender: "L", birth_place: "Yogyakarta", birth_date: "2009-12-07", parent_name: "Bambang Kurniawan", base: 82 },
    { nis: "201104", nisn: "0094789104", name: "Nadia Khairunnisa", gender: "P", birth_place: "Jakarta", birth_date: "2009-07-15", parent_name: "Syamsul Bahri", base: 88 },
    { nis: "201105", nisn: "0094789105", name: "Satria Bima Prakoso", gender: "L", birth_place: "Malang", birth_date: "2009-02-28", parent_name: "Teguh Prakoso", base: 77 },
  ];

  const clamp = (n: number) => Math.max(55, Math.min(99, Math.round(n)));

  const seedClassStudents = (
    jenjang: "SD" | "SMP" | "SMA",
    classId: number,
    currType: "merdeka" | "k13",
    students: typeof sdStudents
  ) => {
    const components = currType === "merdeka" ? DEFAULT_MERDEKA_COMPONENTS : DEFAULT_K13_COMPONENTS;
    const curriculumMock = {
      type: currType,
      components,
      grading_scale: DEFAULT_GRADING_SCALE,
      kkm_default: 75,
    };

    students.forEach((st, idx) => {
      const studentId = exec(
        db,
        `INSERT INTO students (nis, nisn, name, gender, birth_place, birth_date, parent_name, address, class_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          st.nis,
          st.nisn,
          st.name,
          st.gender,
          st.birth_place,
          st.birth_date,
          st.parent_name,
          "Jl. Melati Indah No. " + (10 + idx * 3) + ", Jakarta Selatan",
          classId,
        ]
      );

      // Seed grades for every subject in this class
      classSubjectMap[jenjang].forEach((cs, sIdx) => {
        const delta = ((idx * 3 + sIdx * 5) % 9) - 4;
        const scores: Record<string, number> =
          currType === "merdeka"
            ? {
                formatif: clamp(st.base + delta + 1),
                sumatif_lm: clamp(st.base + delta - 1),
                sas: clamp(st.base + delta),
              }
            : {
                uh: clamp(st.base + delta),
                pts: clamp(st.base + delta - 2),
                pas: clamp(st.base + delta + 1),
                keterampilan: clamp(st.base + delta + 2),
              };

        const computed = computeGradeFromScores(scores, curriculumMock, cs.kkm);
        const tpHigh = cs.tpList[0] || "";
        const tpLow = cs.tpList[cs.tpList.length - 1] || "";
        const desc = generateCompetencyDescription({
          studentName: st.name,
          subjectName: cs.name,
          finalScore: computed.final_score,
          kkm: cs.kkm,
          curriculum: curriculumMock,
          tpHigh,
          tpLow,
          tpList: cs.tpList,
        });

        exec(
          db,
          `INSERT INTO grades (student_id, class_subject_id, academic_year, semester, scores_json, knowledge_score, skill_score, final_score, predicate, passed, tp_high, tp_low, final_description, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            studentId,
            cs.csId,
            year,
            sem,
            JSON.stringify(scores),
            computed.knowledge_score,
            computed.skill_score,
            computed.final_score,
            computed.predicate,
            computed.passed ? 1 : 0,
            tpHigh,
            tpLow,
            desc,
            adminId,
          ]
        );
      });

      // Seed homeroom report metadata (absensi, ekskul, P5, catatan wali kelas)
      const ekskul =
        jenjang === "SD"
          ? [
              { name: "Pramuka Siaga", predicate: "Sangat Baik", note: "Aktif mengikuti kegiatan dan bekerja sama dalam regu." },
              { name: "Seni Lukis", predicate: "Baik", note: "Kreatif dalam memadukan warna dan bentuk." },
            ]
          : jenjang === "SMP"
          ? [
              { name: "Pramuka Penggalang", predicate: "Sangat Baik", note: "Disiplin dan bertanggung jawab dalam kegiatan lapangan." },
              { name: "Klub Sains & Robotik", predicate: "Baik", note: "Antusias dalam eksperimen kelompok." },
            ]
          : [
              { name: "Karya Ilmiah Remaja (KIR)", predicate: "Sangat Baik", note: "Mampu menyusun gagasan penelitian secara terstruktur." },
              { name: "English Debate Club", predicate: "Baik", note: "Percaya diri menyampaikan argumen secara logis." },
            ];

      const p5 =
        currType === "merdeka"
          ? [
              {
                theme: jenjang === "SD" ? "Gaya Hidup Berkelanjutan" : "Rekayasa dan Teknologi",
                project_title:
                  jenjang === "SD"
                    ? "Kebun Hidroponik & Pilah Sampah Kelas"
                    : "Inovasi Sensor Hemat Energi Sekolah",
                dimension: "Gotong Royong & Bernalar Kritis",
                rating: st.base >= 90 ? "SAB" : st.base >= 80 ? "BSH" : "SB",
                note: "Aktif berkolaborasi dalam kelompok dan mampu merefleksikan manfaat proyek bagi lingkungan sekolah.",
              },
              {
                theme: "Bhinneka Tunggal Ika",
                project_title: "Festival Budaya Nusantara",
                dimension: "Berkebinekaan Global & Kreatif",
                rating: st.base >= 88 ? "SAB" : "BSH",
                note: "Menghargai keragaman budaya dan berpartisipasi aktif dalam pameran karya.",
              },
            ]
          : [];

      const achievements =
        st.base >= 90
          ? [{ title: "Peringkat 3 Besar Akademik Kelas", level: "Sekolah", note: "Konsisten menunjukkan prestasi belajar yang sangat baik." }]
          : [];

      const note =
        st.base >= 88
          ? `${st.name.split(" ")[0]} menunjukkan semangat belajar dan kemandirian yang sangat baik selama semester ini. Pertahankan prestasi dan terus kembangkan rasa ingin tahu.`
          : st.base >= 76
          ? `${st.name.split(" ")[0]} mengikuti pembelajaran dengan baik dan aktif berdiskusi. Tingkatkan ketelitian serta latihan mandiri untuk hasil yang lebih optimal.`
          : `${st.name.split(" ")[0]} memiliki potensi yang baik namun perlu lebih rutin mengulang materi di rumah serta aktif bertanya saat mengalami kesulitan.`;

      exec(
        db,
        `INSERT INTO student_reports (student_id, class_id, academic_year, semester, sick_days, permission_days, absent_days, attitude_spiritual, attitude_social, homeroom_note, promotion_status, extracurriculars_json, achievements_json, p5_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          studentId,
          classId,
          year,
          sem,
          idx % 3,
          idx % 2,
          st.base < 75 ? 1 : 0,
          "Sangat Baik — Taat beribadah, berdoa sebelum belajar, dan menghormati perbedaan keyakinan.",
          "Baik — Santun dalam bertutur kata, disiplin menaati tata tertib, dan peduli terhadap teman.",
          note,
          "Lanjut Semester",
          JSON.stringify(ekskul),
          JSON.stringify(achievements),
          JSON.stringify(p5),
        ]
      );
    });
  };

  seedClassStudents("SD", classSdId, "merdeka", sdStudents);
  seedClassStudents("SMP", classSmpId, "k13", smpStudents);
  seedClassStudents("SMA", classSmaId, "merdeka", smaStudents);

  return true;
}
