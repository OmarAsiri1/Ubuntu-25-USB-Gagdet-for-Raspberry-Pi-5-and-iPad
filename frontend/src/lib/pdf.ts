import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { buildTeacherSchedules } from "./scheduler";
import { GeneratedSchedule, WEEK_DAYS, getClassSections } from "./types";

const css = `
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: -apple-system, "Segoe UI", Tahoma, Arial, sans-serif; direction: rtl; color: #0F172A; }
  h1 { font-size: 18pt; margin: 0 0 4pt 0; }
  h2 { font-size: 13pt; margin: 16pt 0 6pt 0; padding: 4pt 8pt; background: #DBEAFE; border-radius: 6px; color: #1D4ED8; }
  .sub { color: #475569; font-size: 10pt; margin-bottom: 12pt; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 14pt; page-break-inside: avoid; }
  th, td { border: 1px solid #CBD5E1; padding: 6pt; text-align: center; font-size: 10pt; vertical-align: middle; }
  th { background: #F1F5F9; font-weight: bold; color: #0F172A; }
  td.empty { background: #FEF3C7; color: #92400E; }
  td .subject { font-weight: bold; }
  td .teacher { font-size: 9pt; color: #475569; margin-top: 2pt; }
  .meta { font-size: 9pt; color: #94A3B8; margin-bottom: 8pt; }
</style>
`;

function buildHtmlForClass(schedule: GeneratedSchedule, classId: string, label: string): string {
  const grid = schedule.classSchedule[classId];
  const ppd = schedule.setup.periodsPerDay;
  let html = `<h2>جدول الفصل: ${label}</h2><table><thead><tr><th>اليوم</th>`;
  for (let p = 0; p < ppd; p++) html += `<th>الحصة ${p + 1}</th>`;
  html += `</tr></thead><tbody>`;
  for (let d = 0; d < WEEK_DAYS.length; d++) {
    html += `<tr><th>${WEEK_DAYS[d]}</th>`;
    for (let p = 0; p < ppd; p++) {
      const c = grid?.[d]?.[p];
      if (c) html += `<td><div class="subject">${escapeHtml(c.subject)}</div><div class="teacher">${escapeHtml(c.teacherName)}</div></td>`;
      else html += `<td class="empty">شاغر</td>`;
    }
    html += `</tr>`;
  }
  html += `</tbody></table>`;
  return html;
}

function buildHtmlForTeacher(
  schedule: GeneratedSchedule,
  teacherId: string,
  teacherName: string,
  teacherGrid: ReturnType<typeof buildTeacherSchedules>[string],
): string {
  const ppd = schedule.setup.periodsPerDay;
  const classes = getClassSections(schedule.setup);
  const classLabel = (cid: string) => classes.find((c) => c.id === cid)?.label ?? cid;
  let html = `<h2>جدول المعلم: ${escapeHtml(teacherName)}</h2><table><thead><tr><th>اليوم</th>`;
  for (let p = 0; p < ppd; p++) html += `<th>الحصة ${p + 1}</th>`;
  html += `</tr></thead><tbody>`;
  for (let d = 0; d < WEEK_DAYS.length; d++) {
    html += `<tr><th>${WEEK_DAYS[d]}</th>`;
    for (let p = 0; p < ppd; p++) {
      const c = teacherGrid[d][p];
      if (c) html += `<td><div class="subject">${escapeHtml(c.subject)}</div><div class="teacher">${escapeHtml(classLabel(c.classId))}</div></td>`;
      else html += `<td class="empty">—</td>`;
    }
    html += `</tr>`;
  }
  html += `</tbody></table>`;
  return html;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function exportSchedulePDF(
  schedule: GeneratedSchedule,
  mode: "classes" | "teachers" | "all",
): Promise<void> {
  const classes = getClassSections(schedule.setup);
  const teacherGrids = buildTeacherSchedules(schedule);
  let body = `<h1>${escapeHtml(schedule.setup.schoolName || "جدول المدرسة")}</h1>`;
  body += `<div class="sub">عدد الحصص اليومية: ${schedule.setup.periodsPerDay} — تم التوليد: ${new Date(schedule.generatedAt).toLocaleString("ar-EG")}</div>`;

  if (mode === "classes" || mode === "all") {
    for (const c of classes) body += buildHtmlForClass(schedule, c.id, c.label);
  }
  if (mode === "teachers" || mode === "all") {
    for (const t of schedule.teachers) {
      body += buildHtmlForTeacher(schedule, t.id, t.name, teacherGrids[t.id]);
    }
  }

  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8" />${css}</head><body>${body}</body></html>`;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "تصدير الجدول" });
  }
}
