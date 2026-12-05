// SQLite Schema Definition following sqlite/sqlite best practices:
// - Explicit INTEGER PRIMARY KEY
// - Strict FOREIGN KEY relationships with ON DELETE CASCADE / SET NULL
// - CHECK constraints on domain enums
// - Composite UNIQUE constraints & covering indexes for fast reporting queries

export const SQLITE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  npsn TEXT NOT NULL DEFAULT '',
  jenjang_default TEXT NOT NULL DEFAULT 'SD' CHECK (jenjang_default IN ('SD', 'SMP', 'SMA')),
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  principal_name TEXT NOT NULL DEFAULT '',
  principal_nip TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '2026/2027',
  semester INTEGER NOT NULL DEFAULT 1 CHECK (semester IN (1, 2)),
  report_date TEXT NOT NULL DEFAULT '19 Desember 2026',
  report_place TEXT NOT NULL DEFAULT 'Jakarta'
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nip TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'wali_kelas', 'guru_mapel')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS curricula (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('merdeka', 'k13', 'custom')),
  description TEXT NOT NULL DEFAULT '',
  kkm_default INTEGER NOT NULL DEFAULT 75 CHECK (kkm_default >= 0 AND kkm_default <= 100),
  components_json TEXT NOT NULL,
  grading_scale_json TEXT NOT NULL,
  show_p5 INTEGER NOT NULL DEFAULT 1 CHECK (show_p5 IN (0, 1)),
  show_attitude INTEGER NOT NULL DEFAULT 0 CHECK (show_attitude IN (0, 1)),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  jenjang TEXT NOT NULL CHECK (jenjang IN ('SD', 'SMP', 'SMA')),
  grade_level INTEGER NOT NULL CHECK (grade_level >= 1 AND grade_level <= 12),
  fase TEXT NOT NULL DEFAULT '',
  curriculum_id INTEGER NOT NULL REFERENCES curricula(id) ON DELETE RESTRICT,
  homeroom_teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  academic_year TEXT NOT NULL DEFAULT '2026/2027',
  semester INTEGER NOT NULL DEFAULT 1 CHECK (semester IN (1, 2)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nis TEXT NOT NULL,
  nisn TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'L' CHECK (gender IN ('L', 'P')),
  birth_place TEXT NOT NULL DEFAULT '',
  birth_date TEXT NOT NULL DEFAULT '',
  parent_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  jenjang TEXT NOT NULL CHECK (jenjang IN ('SD', 'SMP', 'SMA')),
  category TEXT NOT NULL DEFAULT 'Wajib' CHECK (category IN ('Wajib', 'Pilihan', 'Muatan Lokal')),
  kkm INTEGER NOT NULL DEFAULT 75 CHECK (kkm >= 0 AND kkm <= 100),
  description TEXT NOT NULL DEFAULT '',
  UNIQUE(code, jenjang)
);

CREATE TABLE IF NOT EXISTS class_subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kkm_override INTEGER CHECK (kkm_override IS NULL OR (kkm_override >= 0 AND kkm_override <= 100)),
  tp_list_json TEXT NOT NULL DEFAULT '[]',
  UNIQUE(class_id, subject_id)
);

CREATE TABLE IF NOT EXISTS grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_subject_id INTEGER NOT NULL REFERENCES class_subjects(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1, 2)),
  scores_json TEXT NOT NULL DEFAULT '{}',
  knowledge_score REAL,
  skill_score REAL,
  final_score REAL,
  predicate TEXT NOT NULL DEFAULT '-',
  passed INTEGER NOT NULL DEFAULT 0 CHECK (passed IN (0, 1)),
  tp_high TEXT NOT NULL DEFAULT '',
  tp_low TEXT NOT NULL DEFAULT '',
  final_description TEXT NOT NULL DEFAULT '',
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, class_subject_id, academic_year, semester)
);

CREATE TABLE IF NOT EXISTS student_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1, 2)),
  sick_days INTEGER NOT NULL DEFAULT 0 CHECK (sick_days >= 0),
  permission_days INTEGER NOT NULL DEFAULT 0 CHECK (permission_days >= 0),
  absent_days INTEGER NOT NULL DEFAULT 0 CHECK (absent_days >= 0),
  attitude_spiritual TEXT NOT NULL DEFAULT 'Baik — Menjalankan ibadah dengan tertib dan bersikap syukur.',
  attitude_social TEXT NOT NULL DEFAULT 'Baik — Santun, jujur, disiplin, dan mampu bekerja sama dengan teman.',
  homeroom_note TEXT NOT NULL DEFAULT '',
  promotion_status TEXT NOT NULL DEFAULT 'Lanjut Semester',
  extracurriculars_json TEXT NOT NULL DEFAULT '[]',
  achievements_json TEXT NOT NULL DEFAULT '[]',
  p5_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, class_id, academic_year, semester)
);

CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_class ON class_subjects(class_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_teacher ON class_subjects(teacher_id);
CREATE INDEX IF NOT EXISTS idx_grades_class_subject ON grades(class_subject_id, academic_year, semester);
CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id, academic_year, semester);
CREATE INDEX IF NOT EXISTS idx_reports_student ON student_reports(student_id, academic_year, semester);
`;
