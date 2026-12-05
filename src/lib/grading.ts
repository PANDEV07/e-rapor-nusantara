import type {
  Curriculum,
  CurriculumComponent,
  GradingScaleItem,
  Jenjang,
} from "./types";

export function getFaseByGrade(jenjang: Jenjang, gradeLevel: number): string {
  if (jenjang === "SD") {
    if (gradeLevel <= 2) return "Fase A";
    if (gradeLevel <= 4) return "Fase B";
    return "Fase C";
  }
  if (jenjang === "SMP") {
    return "Fase D";
  }
  return gradeLevel <= 10 ? "Fase E" : "Fase F";
}

export function getGradeLevelsByJenjang(jenjang: Jenjang): number[] {
  if (jenjang === "SD") return [1, 2, 3, 4, 5, 6];
  if (jenjang === "SMP") return [7, 8, 9];
  return [10, 11, 12];
}

export function findScaleItem(
  score: number | null,
  scale: GradingScaleItem[]
): GradingScaleItem | null {
  if (score === null || Number.isNaN(score)) return null;
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  for (const item of sorted) {
    if (score >= item.min && score <= item.max) {
      return item;
    }
  }
  if (score > 100 && sorted.length > 0) return sorted[0];
  return sorted[sorted.length - 1] ?? null;
}

export interface ComputedGrade {
  knowledge_score: number | null;
  skill_score: number | null;
  final_score: number | null;
  predicate: string;
  passed: boolean;
}

export function computeGradeFromScores(
  scores: Record<string, number | null | undefined>,
  curriculum: Pick<Curriculum, "type" | "components" | "grading_scale" | "kkm_default">,
  kkmOverride?: number
): ComputedGrade {
  const kkm = kkmOverride ?? curriculum.kkm_default ?? 75;
  const components: CurriculumComponent[] = curriculum.components || [];

  let weightedSum = 0;
  let usedWeight = 0;

  let knowledgeSum = 0;
  let knowledgeWeight = 0;
  let skillSum = 0;
  let skillWeight = 0;

  for (const comp of components) {
    const raw = scores[comp.key];
    if (raw !== null && raw !== undefined && !Number.isNaN(Number(raw))) {
      const val = Math.max(0, Math.min(100, Number(raw)));
      const w = Number(comp.weight) || 0;
      weightedSum += val * w;
      usedWeight += w;

      if (comp.category === "pengetahuan") {
        knowledgeSum += val * w;
        knowledgeWeight += w;
      } else if (comp.category === "keterampilan") {
        skillSum += val * w;
        skillWeight += w;
      }
    }
  }

  if (usedWeight === 0) {
    return {
      knowledge_score: null,
      skill_score: null,
      final_score: null,
      predicate: "-",
      passed: false,
    };
  }

  const finalScore = Math.round((weightedSum / usedWeight) * 10) / 10;
  const knowledgeScore =
    knowledgeWeight > 0
      ? Math.round((knowledgeSum / knowledgeWeight) * 10) / 10
      : null;
  const skillScore =
    skillWeight > 0 ? Math.round((skillSum / skillWeight) * 10) / 10 : null;

  const scaleItem = findScaleItem(finalScore, curriculum.grading_scale || []);
  const predicate = scaleItem?.grade ?? "-";
  const passed = finalScore >= kkm;

  return {
    knowledge_score: knowledgeScore,
    skill_score: skillScore,
    final_score: finalScore,
    predicate,
    passed,
  };
}

export function generateCompetencyDescription(params: {
  studentName: string;
  subjectName: string;
  finalScore: number | null;
  kkm: number;
  curriculum: Pick<Curriculum, "type" | "grading_scale">;
  tpHigh?: string;
  tpLow?: string;
  tpList?: string[];
}): string {
  const {
    studentName,
    subjectName,
    finalScore,
    kkm,
    curriculum,
    tpHigh,
    tpLow,
    tpList = [],
  } = params;

  if (finalScore === null || Number.isNaN(finalScore)) {
    return "";
  }

  const firstName = studentName.trim().split(/\s+/)[0] || "Peserta didik";
  const scale = findScaleItem(finalScore, curriculum.grading_scale || []);
  const highTopic = tpHigh?.trim() || tpList[0] || `materi pokok ${subjectName}`;
  const lowTopic =
    tpLow?.trim() ||
    (tpList.length > 1 ? tpList[tpList.length - 1] : `penerapan konsep lanjutan ${subjectName}`);

  const prefixHigh =
    scale?.prefixHigh ||
    (finalScore >= 90
      ? "Menunjukkan penguasaan yang sangat baik dalam"
      : finalScore >= 80
      ? "Menunjukkan penguasaan yang baik dalam"
      : finalScore >= kkm
      ? "Menunjukkan penguasaan yang cukup baik dalam"
      : "Mulai berkembang dalam");

  const prefixLow =
    scale?.prefixLow ||
    (finalScore >= 90
      ? "Pertahankan konsistensi dan terus kembangkan eksplorasi pada"
      : finalScore >= kkm
      ? "Perlu penguatan dan latihan mandiri pada"
      : "Perlu bimbingan intensif dan pendampingan khusus pada");

  if (curriculum.type === "k13") {
    const levelLabel = scale?.label?.toLowerCase() || "baik";
    return `${firstName} memiliki capaian kompetensi ${levelLabel} pada mata pelajaran ${subjectName}, terutama dalam ${highTopic}. ${prefixLow} ${lowTopic}.`;
  }

  // Kurikulum Merdeka & Custom narrative style
  return `${prefixHigh} ${highTopic}. ${prefixLow} ${lowTopic}.`;
}

export const P5_RATING_LABELS: Record<string, { short: string; full: string }> = {
  MB: { short: "MB", full: "Mulai Berkembang" },
  SB: { short: "SB", full: "Sedang Berkembang" },
  BSH: { short: "BSH", full: "Berkembang Sesuai Harapan" },
  SAB: { short: "SAB", full: "Sangat Berkembang" },
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin Sekolah",
  wali_kelas: "Wali Kelas",
  guru_mapel: "Guru Mapel",
};
