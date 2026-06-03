import {
  ClassSchedule,
  GeneratedSchedule,
  ScheduleCell,
  SchoolSetup,
  Teacher,
  WEEK_DAYS,
  getClassSections,
} from "./types";

// Core subjects preferred in early periods of the day
const CORE_SUBJECTS = new Set([
  "رياضيات",
  "عربي",
  "إسلامية",
  "إنجليزي",
  "علوم",
]);
const LIGHT_SUBJECTS = new Set([
  "فنية",
  "رياضة",
  "رقمية",
  "نشاط",
  "حياتية",
]);

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function emptyClassSchedule(setup: SchoolSetup, classIds: string[]): ClassSchedule {
  const out: ClassSchedule = {};
  for (const cid of classIds) {
    const days: ScheduleCell[][] = [];
    for (let d = 0; d < WEEK_DAYS.length; d++) {
      const row: ScheduleCell[] = [];
      for (let p = 0; p < setup.periodsPerDay; p++) row.push(null);
      days.push(row);
    }
    out[cid] = days;
  }
  return out;
}

/**
 * Curriculum-driven scheduler.
 *
 * For each class:
 *  - we know required periods per subject (from setup.curriculum[gradeId]).
 * For each teacher:
 *  - we know which subjects + classes they can teach.
 *
 * Algorithm:
 * 1. For every class, build a "remaining" map: subject -> periods needed.
 * 2. Iterate through each (class, day, period) slot.
 *    - Pick a subject from the remaining map that:
 *       - prefers core subjects in early periods,
 *       - prefers light subjects (PE, art) in last period of day.
 *    - For that (class, subject), pick a teacher who:
 *       - teaches that subject,
 *       - is assigned to that class,
 *       - is NOT already busy at (day, period).
 *    - If found: place the cell, decrement remaining[subject] and teacherBusy.
 * 3. Report unfilled slots as warnings.
 */
export function generateSchedule(setup: SchoolSetup, teachers: Teacher[]): GeneratedSchedule {
  const classes = getClassSections(setup);
  const classIds = classes.map((c) => c.id);
  const classGradeId: Record<string, string> = {};
  for (const c of classes) classGradeId[c.id] = c.gradeId;

  const classSchedule = emptyClassSchedule(setup, classIds);
  const warnings: string[] = [];

  const days = WEEK_DAYS.length;
  const ppd = setup.periodsPerDay;

  // teacherBusy[teacherId][day][period] -> true
  const teacherBusy: Record<string, boolean[][]> = {};
  for (const t of teachers) {
    teacherBusy[t.id] = Array.from({ length: days }, () => Array(ppd).fill(false));
  }

  // remaining[classId][subject] = periods needed
  const remaining: Record<string, Record<string, number>> = {};
  for (const c of classes) {
    const cur = setup.curriculum[c.gradeId] ?? {};
    remaining[c.id] = { ...cur };
  }

  // Helper: pick a subject for a given period
  const pickSubject = (cid: string, period: number): string | null => {
    const subs = Object.entries(remaining[cid]).filter(([, n]) => n > 0);
    if (subs.length === 0) return null;
    // Prioritize:
    const isFirstHalf = period < Math.ceil(ppd / 2);
    const isLast = period === ppd - 1;
    let pool: string[] = [];
    if (isFirstHalf) {
      pool = subs.filter(([s]) => CORE_SUBJECTS.has(s)).map(([s]) => s);
    } else if (isLast) {
      pool = subs.filter(([s]) => LIGHT_SUBJECTS.has(s)).map(([s]) => s);
    }
    if (pool.length === 0) pool = subs.map(([s]) => s);
    // Pick subject with highest remaining count among pool
    pool.sort((a, b) => remaining[cid][b] - remaining[cid][a]);
    return pool[0] ?? null;
  };

  // Helper: pick a teacher for (cid, subject, day, period)
  const pickTeacher = (cid: string, subject: string, day: number, period: number): Teacher | null => {
    const cands = teachers.filter(
      (t) =>
        t.subjects.includes(subject) &&
        t.classIds.includes(cid) &&
        !teacherBusy[t.id][day][period],
    );
    if (cands.length === 0) return null;
    // Prefer teacher with fewer current assignments today (load balance)
    const todayCount = (t: Teacher) => teacherBusy[t.id][day].filter(Boolean).length;
    cands.sort((a, b) => todayCount(a) - todayCount(b));
    return cands[0];
  };

  // Randomize class order each generation
  const orderedClassIds = shuffle(classIds);

  for (let d = 0; d < days; d++) {
    for (let p = 0; p < ppd; p++) {
      for (const cid of orderedClassIds) {
        if (classSchedule[cid][d][p] !== null) continue;
        const subject = pickSubject(cid, p);
        if (!subject) continue;
        const teacher = pickTeacher(cid, subject, d, p);
        if (!teacher) {
          // Try alternative subjects
          const remainingSubs = shuffle(
            Object.keys(remaining[cid]).filter((s) => remaining[cid][s] > 0 && s !== subject),
          );
          let placed = false;
          for (const altSub of remainingSubs) {
            const altT = pickTeacher(cid, altSub, d, p);
            if (altT) {
              classSchedule[cid][d][p] = {
                teacherId: altT.id,
                teacherName: altT.name,
                subject: altSub,
              };
              remaining[cid][altSub] -= 1;
              teacherBusy[altT.id][d][p] = true;
              placed = true;
              break;
            }
          }
          if (!placed) continue;
        } else {
          classSchedule[cid][d][p] = {
            teacherId: teacher.id,
            teacherName: teacher.name,
            subject,
          };
          remaining[cid][subject] -= 1;
          teacherBusy[teacher.id][d][p] = true;
        }
      }
    }
  }

  // Warnings: unmet curriculum & empty slots
  for (const c of classes) {
    const unmet = Object.entries(remaining[c.id]).filter(([, n]) => n > 0);
    if (unmet.length > 0) {
      const desc = unmet.map(([s, n]) => `${s}: ${n}`).join("، ");
      warnings.push(`الفصل ${c.label}: لم يكتمل المنهج (${desc}). أضف معلمين مناسبين أو راجع التعيينات.`);
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    setup,
    teachers,
    classSchedule,
    warnings,
  };
}

export function buildTeacherSchedules(
  schedule: GeneratedSchedule,
): Record<string, ((ScheduleCell & { classId: string }) | null)[][]> {
  const out: Record<string, ((ScheduleCell & { classId: string }) | null)[][]> = {};
  const days = WEEK_DAYS.length;
  const ppd = schedule.setup.periodsPerDay;
  for (const t of schedule.teachers) {
    out[t.id] = [];
    for (let d = 0; d < days; d++) {
      const row: ((ScheduleCell & { classId: string }) | null)[] = [];
      for (let p = 0; p < ppd; p++) row.push(null);
      out[t.id].push(row);
    }
  }
  for (const [cid, days2d] of Object.entries(schedule.classSchedule)) {
    for (let d = 0; d < days2d.length; d++) {
      for (let p = 0; p < days2d[d].length; p++) {
        const cell = days2d[d][p];
        if (cell && out[cell.teacherId]) {
          out[cell.teacherId][d][p] = { ...cell, classId: cid };
        }
      }
    }
  }
  return out;
}

// Compute a teacher's expected weekly load from their classes + subjects + curriculum.
export function computeTeacherLoad(setup: SchoolSetup, teacher: Teacher): number {
  let sum = 0;
  const sections = getClassSections(setup);
  for (const cid of teacher.classIds) {
    const sec = sections.find((s) => s.id === cid);
    if (!sec) continue;
    const cur = setup.curriculum[sec.gradeId] ?? {};
    for (const subj of teacher.subjects) {
      sum += cur[subj] ?? 0;
    }
  }
  return sum;
}
