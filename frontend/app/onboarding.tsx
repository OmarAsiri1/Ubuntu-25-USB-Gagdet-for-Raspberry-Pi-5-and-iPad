import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { saveSetup } from "@/src/lib/store";
import {
  Grade,
  GradeCurriculum,
  SchoolSetup,
  SchoolStage,
  STAGE_GRADE_LABELS,
  STAGE_LABELS,
  curriculumTotal,
  defaultCurriculumForStage,
  defaultGradesForStage,
} from "@/src/lib/types";

type Step = 0 | 1 | 2 | 3;

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [schoolName, setSchoolName] = useState("");
  const [stage, setStage] = useState<SchoolStage>("intermediate");
  const [periodsPerDay, setPeriodsPerDay] = useState(6);
  const [grades, setGrades] = useState<Grade[]>(defaultGradesForStage("intermediate"));
  const [curriculum, setCurriculum] = useState<Record<string, GradeCurriculum>>(
    defaultCurriculumForStage("intermediate", defaultGradesForStage("intermediate")),
  );
  const [activeGradeId, setActiveGradeId] = useState(grades[0]?.id);

  const onStageChange = (s: SchoolStage) => {
    setStage(s);
    const g = defaultGradesForStage(s);
    setGrades(g);
    setCurriculum(defaultCurriculumForStage(s, g));
    setActiveGradeId(g[0]?.id);
  };

  const updateGradeSections = (id: string, n: number) => {
    setGrades((g) => g.map((x) => (x.id === id ? { ...x, sectionsCount: Math.max(1, Math.min(8, n)) } : x)));
  };

  const updateSubjectPeriods = (gradeId: string, subject: string, periods: number) => {
    setCurriculum((c) => ({
      ...c,
      [gradeId]: { ...c[gradeId], [subject]: Math.max(0, periods) },
    }));
  };

  const removeSubject = (gradeId: string, subject: string) => {
    setCurriculum((c) => {
      const next = { ...c[gradeId] };
      delete next[subject];
      return { ...c, [gradeId]: next };
    });
  };

  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectPeriods, setNewSubjectPeriods] = useState("1");

  const addSubject = (gradeId: string) => {
    const n = newSubjectName.trim();
    if (!n) return;
    const p = Math.max(1, parseInt(newSubjectPeriods || "1", 10) || 1);
    setCurriculum((c) => ({ ...c, [gradeId]: { ...c[gradeId], [n]: p } }));
    setNewSubjectName("");
    setNewSubjectPeriods("1");
  };

  const finish = async () => {
    const setup: SchoolSetup = {
      schoolName: schoolName.trim() || "مدرستي",
      stage,
      periodsPerDay,
      grades,
      curriculum,
    };
    await saveSetup(setup);
    router.replace("/(tabs)");
  };

  const stepTitles = ["تحديد المدرسة", "المرحلة الدراسية", "الفصول والحصص", "المنهج (المواد)"];
  const weeklyPeriods = periodsPerDay * 5;
  const activeCur = activeGradeId ? curriculum[activeGradeId] ?? {} : {};
  const activeTotal = curriculumTotal(activeCur);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.title}>مرحباً بك 👋</Text>
          <Text style={styles.subtitle}>
            {stepTitles[step]} — الخطوة {step + 1} من 4
          </Text>
          <View style={styles.progress}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[styles.progressDot, i <= step ? styles.progressDotActive : null]} />
            ))}
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View>
              <Text style={styles.label}>اسم المدرسة</Text>
              <TextInput
                testID="onboarding-school-name"
                style={styles.input}
                placeholder="مثال: مدرسة الفيصل المتوسطة"
                placeholderTextColor="#94A3B8"
                value={schoolName}
                onChangeText={setSchoolName}
                textAlign="right"
              />
              <Text style={styles.helper}>يمكنك تعديل الاسم لاحقاً.</Text>
            </View>
          )}

          {step === 1 && (
            <View>
              <Text style={styles.label}>المرحلة الدراسية</Text>
              <Text style={styles.helper}>اختر مرحلة مدرستك.</Text>
              <View style={styles.choiceCol}>
                {(["primary", "intermediate", "secondary"] as SchoolStage[]).map((s) => (
                  <Pressable
                    key={s}
                    testID={`onboarding-stage-${s}`}
                    onPress={() => onStageChange(s)}
                    style={[styles.stageCard, stage === s && styles.stageCardActive]}
                  >
                    <Ionicons
                      name={stage === s ? "radio-button-on" : "radio-button-off"}
                      size={22}
                      color={stage === s ? "#2563EB" : "#94A3B8"}
                    />
                    <View style={{ flex: 1, marginEnd: 10 }}>
                      <Text style={[styles.stageTitle, stage === s && { color: "#1D4ED8" }]}>{STAGE_LABELS[s]}</Text>
                      <Text style={styles.stageDesc}>
                        {STAGE_GRADE_LABELS[s].slice(0, s === "primary" ? 6 : 3).join("، ")}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.label, { marginTop: 24 }]}>عدد الحصص في اليوم</Text>
              <View style={styles.choiceRow}>
                {[5, 6, 7, 8].map((n) => (
                  <Pressable
                    key={n}
                    testID={`onboarding-periods-${n}`}
                    onPress={() => setPeriodsPerDay(n)}
                    style={[styles.choice, periodsPerDay === n && styles.choiceActive]}
                  >
                    <Text style={[styles.choiceText, periodsPerDay === n && styles.choiceTextActive]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.helper}>{periodsPerDay} حصة × 5 أيام = {weeklyPeriods} حصة أسبوعياً لكل فصل.</Text>
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={styles.label}>عدد الفصول في كل صف</Text>
              <Text style={styles.helper}>سيتم تسمية الفصول كالتالي: رقم الفصل/رقم الصف (مثال 1/1)</Text>
              {grades.map((g) => (
                <View key={g.id} style={styles.gradeRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gradeName}>{g.name}</Text>
                    <View style={styles.sectionsControl}>
                      <Pressable
                        testID={`grade-dec-${g.id}`}
                        onPress={() => updateGradeSections(g.id, g.sectionsCount - 1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons name="remove" size={20} color="#0F172A" />
                      </Pressable>
                      <Text style={styles.sectionsCount}>{g.sectionsCount} فصول</Text>
                      <Pressable
                        testID={`grade-inc-${g.id}`}
                        onPress={() => updateGradeSections(g.id, g.sectionsCount + 1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons name="add" size={20} color="#0F172A" />
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
              <View style={styles.totalsBox}>
                <Text style={styles.totalsText}>
                  المجموع: {grades.reduce((a, g) => a + g.sectionsCount, 0)} فصل × {weeklyPeriods} حصة = {grades.reduce((a, g) => a + g.sectionsCount, 0) * weeklyPeriods} حصة أسبوعياً
                </Text>
              </View>
            </View>
          )}

          {step === 3 && (
            <View>
              <Text style={styles.label}>المنهج: المواد وعدد حصصها لكل فصل</Text>
              <Text style={styles.helper}>اختر الصف ثم عدّل المواد وعدد الحصص. المجموع يجب أن يساوي {weeklyPeriods}.</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4, flexDirection: "row-reverse" }}>
                {grades.map((g) => (
                  <Pressable
                    key={g.id}
                    testID={`curriculum-tab-${g.id}`}
                    onPress={() => setActiveGradeId(g.id)}
                    style={[styles.tabChip, activeGradeId === g.id && styles.tabChipActive]}
                  >
                    <Text style={[styles.tabChipText, activeGradeId === g.id && styles.tabChipTextActive]}>{g.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {activeGradeId && (
                <View style={{ marginTop: 12 }}>
                  {Object.entries(activeCur).map(([subject, periods]) => (
                    <View key={subject} style={styles.subjectRow}>
                      <Text style={styles.subjectName}>{subject}</Text>
                      <View style={styles.sectionsControl}>
                        <Pressable
                          testID={`subj-dec-${subject}`}
                          onPress={() => updateSubjectPeriods(activeGradeId, subject, periods - 1)}
                          style={styles.stepBtnSmall}
                        >
                          <Ionicons name="remove" size={16} color="#0F172A" />
                        </Pressable>
                        <Text style={styles.subjectPeriods}>{periods}</Text>
                        <Pressable
                          testID={`subj-inc-${subject}`}
                          onPress={() => updateSubjectPeriods(activeGradeId, subject, periods + 1)}
                          style={styles.stepBtnSmall}
                        >
                          <Ionicons name="add" size={16} color="#0F172A" />
                        </Pressable>
                        <Pressable
                          testID={`subj-rem-${subject}`}
                          onPress={() => removeSubject(activeGradeId, subject)}
                          style={[styles.stepBtnSmall, { backgroundColor: "#FEE2E2" }]}
                        >
                          <Ionicons name="trash-outline" size={14} color="#EF4444" />
                        </Pressable>
                      </View>
                    </View>
                  ))}

                  <View style={styles.addSubjectRow}>
                    <TextInput
                      testID="new-subject-name"
                      style={[styles.input, { flex: 2 }]}
                      placeholder="اسم المادة"
                      placeholderTextColor="#94A3B8"
                      value={newSubjectName}
                      onChangeText={setNewSubjectName}
                      textAlign="right"
                    />
                    <TextInput
                      testID="new-subject-periods"
                      style={[styles.input, { width: 70 }]}
                      placeholder="حصص"
                      placeholderTextColor="#94A3B8"
                      value={newSubjectPeriods}
                      onChangeText={setNewSubjectPeriods}
                      keyboardType="number-pad"
                      textAlign="center"
                    />
                    <Pressable
                      testID="add-subject-btn"
                      onPress={() => addSubject(activeGradeId)}
                      style={styles.addSmall}
                    >
                      <Ionicons name="add" size={22} color="#FFFFFF" />
                    </Pressable>
                  </View>

                  <View
                    style={[
                      styles.totalsBox,
                      activeTotal === weeklyPeriods ? styles.totalsOk : styles.totalsErr,
                    ]}
                  >
                    <Text style={[styles.totalsText, activeTotal === weeklyPeriods ? { color: "#065F46" } : { color: "#991B1B" }]}>
                      المجموع: {activeTotal} / {weeklyPeriods}
                      {activeTotal !== weeklyPeriods ? ` (الفرق: ${weeklyPeriods - activeTotal})` : "  ✓"}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && (
            <Pressable
              testID="onboarding-back"
              onPress={() => setStep((s) => ((s - 1) as Step))}
              style={[styles.btn, styles.btnSecondary]}
            >
              <Text style={styles.btnSecondaryText}>السابق</Text>
            </Pressable>
          )}
          {step < 3 ? (
            <Pressable
              testID="onboarding-next"
              onPress={() => setStep((s) => ((s + 1) as Step))}
              style={[styles.btn, styles.btnPrimary]}
            >
              <Text style={styles.btnPrimaryText}>التالي</Text>
            </Pressable>
          ) : (
            <Pressable testID="onboarding-finish" onPress={finish} style={[styles.btn, styles.btnPrimary]}>
              <Text style={styles.btnPrimaryText}>إنهاء الإعداد</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  progress: { flexDirection: "row-reverse", gap: 6, marginTop: 12 },
  progressDot: { width: 28, height: 6, borderRadius: 3, backgroundColor: "#E2E8F0" },
  progressDotActive: { backgroundColor: "#2563EB" },
  label: { fontSize: 15, fontWeight: "700", color: "#0F172A", marginBottom: 8, textAlign: "right", writingDirection: "rtl" },
  helper: { fontSize: 13, color: "#64748B", marginBottom: 16, textAlign: "right", writingDirection: "rtl" },
  input: { borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, fontSize: 16, color: "#0F172A", writingDirection: "rtl" },
  choiceRow: { flexDirection: "row-reverse", gap: 10, flexWrap: "wrap" },
  choiceCol: { gap: 10 },
  choice: { flex: 1, minWidth: 60, paddingVertical: 18, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", alignItems: "center" },
  choiceActive: { borderColor: "#2563EB", backgroundColor: "#DBEAFE" },
  choiceText: { fontSize: 22, fontWeight: "800", color: "#475569" },
  choiceTextActive: { color: "#1D4ED8" },
  stageCard: { flexDirection: "row-reverse", alignItems: "center", padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF" },
  stageCardActive: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  stageTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  stageDesc: { fontSize: 12, color: "#64748B", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  gradeRow: { padding: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, marginBottom: 10 },
  gradeName: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10, textAlign: "right", writingDirection: "rtl" },
  sectionsControl: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  stepBtnSmall: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  sectionsCount: { fontSize: 15, fontWeight: "700", color: "#0F172A", minWidth: 70, textAlign: "center" },
  totalsBox: { padding: 12, borderRadius: 10, backgroundColor: "#EFF6FF", marginTop: 12 },
  totalsOk: { backgroundColor: "#D1FAE5" },
  totalsErr: { backgroundColor: "#FEE2E2" },
  totalsText: { fontSize: 13, fontWeight: "700", textAlign: "right", writingDirection: "rtl", color: "#1D4ED8" },
  tabChip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF" },
  tabChipActive: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  tabChipText: { fontSize: 13, fontWeight: "700", color: "#475569" },
  tabChipTextActive: { color: "#FFFFFF" },
  subjectRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, marginBottom: 8 },
  subjectName: { fontSize: 15, fontWeight: "700", color: "#0F172A", flex: 1, textAlign: "right", writingDirection: "rtl" },
  subjectPeriods: { fontSize: 16, fontWeight: "800", color: "#1D4ED8", minWidth: 28, textAlign: "center" },
  addSubjectRow: { flexDirection: "row-reverse", gap: 8, marginTop: 8 },
  addSmall: { width: 48, height: 48, borderRadius: 12, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  footer: { flexDirection: "row-reverse", padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: "#E2E8F0", backgroundColor: "#FFFFFF" },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  btnPrimary: { backgroundColor: "#2563EB" },
  btnPrimaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  btnSecondary: { backgroundColor: "#F1F5F9" },
  btnSecondaryText: { color: "#0F172A", fontSize: 16, fontWeight: "700" },
});
