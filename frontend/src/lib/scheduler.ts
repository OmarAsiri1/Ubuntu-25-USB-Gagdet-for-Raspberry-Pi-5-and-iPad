import {
  ClassSchedule,
  GeneratedSchedule,
  ScheduleCell,
  SchoolSetup,
  Teacher,
  WEEK_DAYS,
  getClassSections,
} from "./types";

// Build per-teacher daily pattern (days = 5) that sums to weeklyLoad and ends near periodsPerDay.
// User's preferred pattern for load 28 with 7 periods/day: [7,7,6,5,3].
// Generalized: distribute weeklyLoad across 5 days with values capped at periodsPerDay,
// values sorted descending, and at least 1 day with less than full (uneven => natural).
export function buildDailyPattern(weeklyLoad: number, periodsPerDay: number): number[] {
  const days = 5;
  // Start with even distribution
  const base = Math.floor(weeklyLoad / days);
  const remainder = weeklyLoad % days;
  const arr: number[] = Array(days).fill(base);
  for (let i = 0; i < remainder; i++) arr[i] += 1;
  // If load equals capacity (5*periodsPerDay), pattern is flat; else try to mimic descending
  // Re-shape to: heaviest first days
  arr.sort((a, b) => b - a);
  // Make sure none exceeds periodsPerDay
  let overflow = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > periodsPerDay) {
      overflow += arr[i] - periodsPerDay;
      arr[i] = periodsPerDay;
    }
  }
  // Distribute overflow to other days (rightward)
  let i = arr.length - 1;
  while (overflow > 0 && i >= 0) {
    const cap = periodsPerDay - arr[i];
    const add = Math.min(cap, overflow);
    arr[i] += add;
    overflow -= add;
    i -= 1;
  }
  arr.sort((a, b) => b - a);
  return arr;
}

type Slot = { day: number; period: number };

function emptyClassSchedule(
  setup: SchoolSetup,
  classIds: string[],
): ClassSchedule {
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

// Generate schedule using greedy heuristic.
// Strategy per teacher:
//   1. Compute daily pattern e.g. [7,7,6,5,3].
//   2. Shuffle days then assign counts to days.
//   3. For each day, the teacher's last assigned period MUST be school's last period.
//      Other periods are spread within the day; gaps allowed before, but the last one is fixed.
//      For simplicity, assign teacher to: periods [last-(count-1), ..., last]  (continuous block ending at last).
//      This guarantees "no empty period after teacher" rule.
//   4. For each of teacher's assigned (day,period) slots, choose a class from their classIds
//      that is currently empty at that slot. Round-robin to spread fairly.
// Conflicts: a teacher cannot be in 2 classes same time, so the same teacher can only take one slot per (day,period).
// Class fill: remaining empty cells in class schedule warnings will be reported.
export function generateSchedule(
  setup: SchoolSetup,
  teachers: Teacher[],
): GeneratedSchedule {
  const classes = getClassSections(setup);
  const classIds = classes.map((c) => c.id);
  const classSchedule = emptyClassSchedule(setup, classIds);
  const warnings: string[] = [];

  const days = WEEK_DAYS.length;
  const ppd = setup.periodsPerDay;

  // Sort teachers by weeklyLoad descending so heavy loads scheduled first.
  const sortedTeachers = [...teachers].sort((a, b) => b.weeklyLoad - a.weeklyLoad);

  // Track per-class round-robin index per teacher
  const teacherClassRR: Record<string, number> = {};

  for (const t of sortedTeachers) {
    if (!t.classIds || t.classIds.length === 0) {
      warnings.push(`المعلم ${t.name} لم يُعيَّن له أي فصل.`);
      continue;
    }
    const pattern = buildDailyPattern(t.weeklyLoad, ppd);
    // Shuffle day assignment so not all heavy days at Sunday
    const dayOrder = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);

    teacherClassRR[t.id] = teacherClassRR[t.id] ?? 0;

    for (let i = 0; i < days; i++) {
      const day = dayOrder[i];
      const count = pattern[i];
      if (count <= 0) continue;
      // Periods: continuous block ending at the last period of the day
      const startPeriod = ppd - count;
      for (let p = startPeriod; p < ppd; p++) {
        // Try to find a class (round-robin) that is empty at (day, p)
        const cIds = t.classIds.filter((cid) => classIds.includes(cid));
        if (cIds.length === 0) break;
        let placed = false;
        for (let tries = 0; tries < cIds.length; tries++) {
          const idx = teacherClassRR[t.id] % cIds.length;
          const cid = cIds[idx];
          teacherClassRR[t.id] = (teacherClassRR[t.id] + 1) % cIds.length;
          if (classSchedule[cid] && classSchedule[cid][day][p] === null) {
            classSchedule[cid][day][p] = {
              teacherId: t.id,
              teacherName: t.name,
              subject: t.subjects[0] ?? "",
            };
            placed = true;
            break;
          }
        }
        if (!placed) {
          warnings.push(
            `تعذر إسناد حصة للمعلم ${t.name} في ${WEEK_DAYS[day]} الحصة ${p + 1} (تعارض في كل فصوله).`,
          );
        }
      }
    }
  }

  // Compute empty cells warning
  let empty = 0;
  for (const cid of classIds) {
    for (let d = 0; d < days; d++) {
      for (let p = 0; p < ppd; p++) {
        if (classSchedule[cid][d][p] === null) empty++;
      }
    }
  }
  if (empty > 0) {
    warnings.push(`يوجد ${empty} حصة شاغرة في جداول الفصول (يمكن تعبئتها بمعلمين إضافيين).`);
  }

  return {
    generatedAt: new Date().toISOString(),
    setup,
    teachers,
    classSchedule,
    warnings,
  };
}

// Build teacher-centric schedule from class-centric
export function buildTeacherSchedules(
  schedule: GeneratedSchedule,
): Record<string, (ScheduleCell & { classId: string } | null)[][]> {
  const out: Record<string, (ScheduleCell & { classId: string } | null)[][]> = {};
  const days = WEEK_DAYS.length;
  const ppd = schedule.setup.periodsPerDay;
  for (const t of schedule.teachers) {
    out[t.id] = [];
    for (let d = 0; d < days; d++) {
      const row: (ScheduleCell & { classId: string } | null)[] = [];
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
