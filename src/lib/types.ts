export type Jenjang = "SD" | "SMP" | "SMA";
export type UserRole = "admin" | "wali_kelas" | "guru_mapel";
export type CurriculumType = "merdeka" | "k13" | "custom";

export interface CurriculumComponent {
  key: string;
  label: string;
  shortLabel: string;
  weight: number; // percentage 0..100, sum should be 100
  category: "umum" | "pengetahuan" | "keterampilan";
}

export interface GradingScaleItem {
  grade: string; // e.g., "A", "B", "C", "D"
  min: number;
  max: number;
  label: string; // e.g., "Sangat Baik", "Baik", "Cukup", "Perlu Bimbingan"
  prefixHigh: string; // e.g., "Menunjukkan penguasaan yang sangat baik dalam"
  prefixLow: string; // e.g., "Perlu pendampingan lebih lanjut dalam"
}

export interface School {
  id: number;
  name: string;
  npsn: string;
  jenjang_default: Jenjang;
  address: string;
  city: string;
  principal_name: string;
  principal_nip: string;
  academic_year: string;
  semester: number; // 1 = Ganjil, 2 = Genap
  report_date: string;
  report_place: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  nip: string;
  role: UserRole;
  active: number;
  created_at: string;
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  nip: string;
  role: UserRole;
}

export interface Curriculum {
  id: number;
  code: string;
  name: string;
  type: CurriculumType;
  description: string;
  kkm_default: number;
  components: CurriculumComponent[];
  grading_scale: GradingScaleItem[];
  show_p5: boolean;
  show_attitude: boolean;
  is_default: boolean;
}

export interface SchoolClass {
  id: number;
  name: string;
  jenjang: Jenjang;
  grade_level: number;
  fase: string;
  curriculum_id: number;
  curriculum_name?: string;
  curriculum_type?: CurriculumType;
  homeroom_teacher_id: number | null;
  homeroom_teacher_name?: string | null;
  academic_year: string;
  semester: number;
  student_count?: number;
  subject_count?: number;
}

export interface Student {
  id: number;
  nis: string;
  nisn: string;
  name: string;
  gender: "L" | "P";
  birth_place: string;
  birth_date: string;
  parent_name: string;
  address: string;
  class_id: number;
  class_name?: string;
  jenjang?: Jenjang;
  grade_level?: number;
  fase?: string;
  active: number;
}

export interface Subject {
  id: number;
  code: string;
  name: string;
  jenjang: Jenjang;
  category: "Wajib" | "Pilihan" | "Muatan Lokal";
  kkm: number;
  description: string;
}

export interface ClassSubject {
  id: number;
  class_id: number;
  class_name?: string;
  jenjang?: Jenjang;
  grade_level?: number;
  curriculum_id?: number;
  subject_id: number;
  subject_code?: string;
  subject_name?: string;
  subject_category?: string;
  teacher_id: number | null;
  teacher_name?: string | null;
  kkm: number;
  tp_list: string[];
}

export interface GradeRecord {
  id?: number;
  student_id: number;
  student_name?: string;
  student_nis?: string;
  student_nisn?: string;
  student_gender?: "L" | "P";
  class_subject_id: number;
  academic_year: string;
  semester: number;
  scores: Record<string, number | null>;
  knowledge_score: number | null;
  skill_score: number | null;
  final_score: number | null;
  predicate: string;
  passed: boolean;
  tp_high: string;
  tp_low: string;
  final_description: string;
  updated_by?: number | null;
  updated_at?: string;
}

export interface ExtracurricularItem {
  name: string;
  predicate: "Sangat Baik" | "Baik" | "Cukup";
  note: string;
}

export interface AchievementItem {
  title: string;
  level: string;
  note: string;
}

export interface P5Item {
  theme: string;
  project_title: string;
  dimension: string;
  rating: "MB" | "SB" | "BSH" | "SAB"; // Mulai Berkembang, Sedang Berkembang, Berkembang Sesuai Harapan, Sangat Berkembang
  note: string;
}

export interface StudentReportMeta {
  id?: number;
  student_id: number;
  class_id: number;
  academic_year: string;
  semester: number;
  sick_days: number;
  permission_days: number;
  absent_days: number;
  attitude_spiritual: string;
  attitude_social: string;
  homeroom_note: string;
  promotion_status: string;
  extracurriculars: ExtracurricularItem[];
  achievements: AchievementItem[];
  p5: P5Item[];
  updated_at?: string;
}
