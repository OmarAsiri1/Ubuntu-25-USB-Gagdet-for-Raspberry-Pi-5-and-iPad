import { storage } from "@/src/utils/storage";

import { GeneratedSchedule, SchoolSetup, Teacher } from "./types";

const KEYS = {
  setup: "tsd.setup.v1",
  teachers: "tsd.teachers.v1",
  schedule: "tsd.schedule.v1",
};

// Setup
export async function getSetup(): Promise<SchoolSetup | null> {
  const raw = await storage.getItem<string>(KEYS.setup, "");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SchoolSetup;
  } catch {
    return null;
  }
}

export async function saveSetup(setup: SchoolSetup): Promise<void> {
  await storage.setItem(KEYS.setup, JSON.stringify(setup));
}

// Teachers
export async function getTeachers(): Promise<Teacher[]> {
  const raw = await storage.getItem<string>(KEYS.teachers, "");
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Teacher[];
  } catch {
    return [];
  }
}

export async function saveTeachers(teachers: Teacher[]): Promise<void> {
  await storage.setItem(KEYS.teachers, JSON.stringify(teachers));
}

export async function upsertTeacher(t: Teacher): Promise<Teacher[]> {
  const list = await getTeachers();
  const idx = list.findIndex((x) => x.id === t.id);
  if (idx >= 0) list[idx] = t;
  else list.push(t);
  await saveTeachers(list);
  return list;
}

export async function deleteTeacher(id: string): Promise<Teacher[]> {
  const list = (await getTeachers()).filter((t) => t.id !== id);
  await saveTeachers(list);
  return list;
}

// Schedule
export async function getSchedule(): Promise<GeneratedSchedule | null> {
  const raw = await storage.getItem<string>(KEYS.schedule, "");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GeneratedSchedule;
  } catch {
    return null;
  }
}

export async function saveSchedule(s: GeneratedSchedule): Promise<void> {
  await storage.setItem(KEYS.schedule, JSON.stringify(s));
}

export async function clearAll(): Promise<void> {
  await storage.removeItem(KEYS.setup);
  await storage.removeItem(KEYS.teachers);
  await storage.removeItem(KEYS.schedule);
}
