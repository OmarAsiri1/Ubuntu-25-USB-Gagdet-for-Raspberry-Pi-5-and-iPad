export type SchoolStage = "primary" | "intermediate" | "secondary";

export type Grade = {
  id: string;
  name: string;
  number: number; // 1, 2, 3...
  sectionsCount: number;
};

// Curriculum: per-grade subject -> weekly periods mapping
export type GradeCurriculum = Record<string, number>; // subject -> periods/week

export type SchoolSetup = {
  schoolName: string;
  stage: SchoolStage;
  periodsPerDay: number;
  grades: Grade[];
  curriculum: Record<string, GradeCurriculum>; // gradeId -> subject -> periods
};

export type Teacher = {
  id: string;
  name: string;
  subjects: string[];
  classIds: string[];
  weeklyLoad: number;
};

export type ScheduleCell = {
  teacherId: string;
  teacherName: string;
  subject: string;
} | null;

export type ClassSchedule = { [classId: string]: ScheduleCell[][] };

export type GeneratedSchedule = {
  generatedAt: string;
  setup: SchoolSetup;
  teachers: Teacher[];
  classSchedule: ClassSchedule;
  warnings: string[];
};

export const WEEK_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];

export const STAGE_LABELS: Record<SchoolStage, string> = {
  primary: "ابتدائي",
  intermediate: "متوسط",
  secondary: "ثانوي",
};

export const STAGE_GRADE_LABELS: Record<SchoolStage, string[]> = {
  primary: ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"],
  intermediate: ["أول متوسط", "ثاني متوسط", "ثالث متوسط"],
  secondary: ["أول ثانوي", "ثاني ثانوي", "ثالث ثانوي"],
};

// Default intermediate curriculum based on user's reference (totals to 30/week per class)
export const DEFAULT_INTERMEDIATE_CURRICULUM: GradeCurriculum[] = [
  // Grade 1 (أول متوسط) — total 30
  { "إسلامية": 5, "عربي": 6, "رياضيات": 6, "إنجليزي": 4, "اجتماعيات": 2, "علوم": 4, "فنية": 1, "رياضة": 1, "رقمية": 1 },
  // Grade 2 (ثاني متوسط) — total 30
  { "إسلامية": 5, "عربي": 5, "رياضيات": 6, "إنجليزي": 4, "اجتماعيات": 3, "علوم": 4, "نشاط": 1, "فنية": 1, "رياضة": 1 },
  // Grade 3 (ثالث متوسط) — total 30
  { "إسلامية": 5, "عربي": 5, "رياضيات": 6, "إنجليزي": 4, "اجتماعيات": 3, "علوم": 4, "تفكير ناقد": 2, "رياضة": 1 },
];

export function defaultGradesForStage(stage: SchoolStage): Grade[] {
  const labels = STAGE_GRADE_LABELS[stage];
  const count = stage === "primary" ? 6 : 3;
  return labels.slice(0, count).map((name, i) => ({
    id: `g${i + 1}`,
    name,
    number: i + 1,
    sectionsCount: 4,
  }));
}

export function defaultCurriculumForStage(stage: SchoolStage, grades: Grade[]): Record<string, GradeCurriculum> {
  const out: Record<string, GradeCurriculum> = {};
  for (let i = 0; i < grades.length; i++) {
    if (stage === "intermediate" && DEFAULT_INTERMEDIATE_CURRICULUM[i]) {
      out[grades[i].id] = { ...DEFAULT_INTERMEDIATE_CURRICULUM[i] };
    } else {
      // Default uniform curriculum
      out[grades[i].id] = {
        "إسلامية": 5, "عربي": 6, "رياضيات": 6, "إنجليزي": 4, "اجتماعيات": 3, "علوم": 4, "فنية": 1, "رياضة": 1,
      };
    }
  }
  return out;
}

export const COMMON_SUBJECTS = [
  "رياضيات", "عربي", "إسلامية", "إنجليزي", "علوم", "اجتماعيات", "فنية", "رياضة", "رقمية", "حياتية", "تفكير ناقد", "نشاط",
];

// Class labels in format "section/gradeNumber" e.g. "1/1" = section 1 of grade 1
export function getClassSections(setup: SchoolSetup): { id: string; label: string; gradeId: string; gradeName: string }[] {
  const out: { id: string; label: string; gradeId: string; gradeName: string }[] = [];
  for (const g of setup.grades) {
    for (let i = 0; i < g.sectionsCount; i++) {
      out.push({
        id: `${g.id}-${i}`,
        label: `${i + 1}/${g.number}`,
        gradeId: g.id,
        gradeName: g.name,
      });
    }
  }
  return out;
}

export function curriculumTotal(c: GradeCurriculum): number {
  return Object.values(c).reduce((a, b) => a + b, 0);
}
