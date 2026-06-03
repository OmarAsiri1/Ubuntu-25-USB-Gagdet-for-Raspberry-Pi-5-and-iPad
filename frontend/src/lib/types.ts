export type Grade = {
  id: string;
  name: string; // e.g., "أول متوسط"
  sectionsCount: number; // 1-6
};

export type SchoolSetup = {
  schoolName: string;
  periodsPerDay: number; // typically 6 or 7
  grades: Grade[];
};

export type Teacher = {
  id: string;
  name: string;
  subjects: string[]; // e.g., ["رياضيات"]
  classIds: string[]; // class section IDs assigned to teach
  weeklyLoad: number; // total weekly periods (نصاب)
};

// Day index 0..4 (Sunday..Thursday), Period index 0..(periodsPerDay-1)
// classSchedule[classId][day][period] = { teacherId, subject } | null
export type ScheduleCell = {
  teacherId: string;
  teacherName: string;
  subject: string;
} | null;

export type ClassSchedule = {
  [classId: string]: ScheduleCell[][]; // [day][period]
};

export type GeneratedSchedule = {
  generatedAt: string;
  setup: SchoolSetup;
  teachers: Teacher[];
  classSchedule: ClassSchedule;
  warnings: string[];
};

export const WEEK_DAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
];

export const DEFAULT_GRADES: Grade[] = [
  { id: "g1", name: "أول متوسط", sectionsCount: 4 },
  { id: "g2", name: "ثاني متوسط", sectionsCount: 4 },
  { id: "g3", name: "ثالث متوسط", sectionsCount: 4 },
];

export const COMMON_SUBJECTS = [
  "رياضيات",
  "عربي",
  "إسلامية",
  "إنجليزي",
  "علوم",
  "اجتماعيات",
  "فنية",
  "رياضة",
  "حاسب",
  "مهارات",
];

export function getClassSections(setup: SchoolSetup): { id: string; label: string; gradeId: string }[] {
  const out: { id: string; label: string; gradeId: string }[] = [];
  const letters = ["أ", "ب", "ج", "د", "هـ", "و"];
  for (const g of setup.grades) {
    for (let i = 0; i < g.sectionsCount; i++) {
      out.push({
        id: `${g.id}-${i}`,
        label: `${g.name} ${letters[i] ?? i + 1}`,
        gradeId: g.id,
      });
    }
  }
  return out;
}
