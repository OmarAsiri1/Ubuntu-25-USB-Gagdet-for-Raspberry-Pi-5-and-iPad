# تطبيق توزيع جداول المعلمين (Teacher Schedule Distribution)

## Overview
Arabic RTL Expo mobile app (iOS + Android) that helps schools distribute teaching periods fairly across teachers and class sections using a curriculum-driven scheduler.

## Onboarding Wizard (4 steps - matches user's reference)
1. **اسم المدرسة** — school name.
2. **المرحلة الدراسية + عدد الحصص باليوم** — stage (ابتدائي / متوسط / ثانوي) and periods per day (5–8). Auto-displays weekly total = periodsPerDay × 5.
3. **الفصول وعددها في كل صف** — sections per grade. Class labels use the user's required format `section/grade` (e.g. `1/1`, `2/1`, …). Shows totals: `N classes × M periods = grand total`.
4. **المنهج: المواد وعدد الحصص لكل فصل** — per-grade subject→periods curriculum with add/remove/edit. Live total validated to equal `periodsPerDay × 5`.

## Teacher Management (Step 2 in user's notes — "تحديد أسماء المعلمين")
- Name, subjects (chips from curriculum + custom), classes by grade (with "select all in grade" toggle).
- Weekly load (**النصاب**) auto-computed from curriculum × selected classes × subjects.

## Scheduler ("توزيع الحصص بعدالة بين الجميع")
- Curriculum-driven: each class needs `setup.curriculum[gradeId]` periods per subject.
- For each (class, day, period), picks a subject (core early, light late), then picks a teacher who teaches it AND is assigned to the class AND isn't busy at that slot.
- Load-balances: prefers teachers with fewer assignments today.
- Warns when curriculum unmet (so user can add appropriate teachers).

## Views & Export
- Class schedule grid (day × period), teacher schedule grid (class label per slot).
- PDF export (classes / teachers / all) via `expo-print` + share sheet.

## Stack
- Expo SDK 54, expo-router, React Native + TypeScript
- AsyncStorage (`@/src/utils/storage`) — local only, no backend.
- expo-print + expo-sharing for PDF; @expo/vector-icons (Ionicons).

## Files
```
app/
  index.tsx               # redirect (onboarding | tabs)
  onboarding.tsx          # 4-step wizard
  teacher-edit.tsx        # add/edit teacher
  schedule-view.tsx       # render class/teacher grid
  (tabs)/{_layout,index,teachers,schedules,settings}.tsx
src/lib/
  types.ts                # types + DEFAULT curriculum
  store.ts                # AsyncStorage CRUD + migration
  scheduler.ts            # curriculum-driven generator
  pdf.ts                  # HTML→PDF
```

## Next Action Items
- Manual override: tap cell to swap teacher/subject.
- Better core/light placement heuristic per school's preference.
- Optional cloud backup.
