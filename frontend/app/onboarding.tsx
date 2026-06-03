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
import { DEFAULT_GRADES, Grade, SchoolSetup } from "@/src/lib/types";

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [schoolName, setSchoolName] = useState("");
  const [periodsPerDay, setPeriodsPerDay] = useState(7);
  const [grades, setGrades] = useState<Grade[]>(DEFAULT_GRADES);

  const updateGradeSections = (id: string, n: number) => {
    setGrades((g) => g.map((x) => (x.id === id ? { ...x, sectionsCount: Math.max(1, Math.min(6, n)) } : x)));
  };

  const updateGradeName = (id: string, name: string) => {
    setGrades((g) => g.map((x) => (x.id === id ? { ...x, name } : x)));
  };

  const addGrade = () => {
    setGrades((g) => [...g, { id: `g${Date.now()}`, name: "مرحلة جديدة", sectionsCount: 2 }]);
  };

  const removeGrade = (id: string) => {
    setGrades((g) => g.filter((x) => x.id !== id));
  };

  const finish = async () => {
    const setup: SchoolSetup = {
      schoolName: schoolName.trim() || "مدرستي",
      periodsPerDay,
      grades,
    };
    await saveSetup(setup);
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.title} testID="onboarding-title">
            مرحباً بك
          </Text>
          <Text style={styles.subtitle}>
            مساعد إعداد جداول المعلمين - الخطوة {step + 1} من 3
          </Text>
          <View style={styles.progress}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[styles.progressDot, i <= step ? styles.progressDotActive : null]}
              />
            ))}
          </View>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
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
              <Text style={styles.helper}>
                يمكنك تعديل الاسم لاحقاً من الإعدادات.
              </Text>
            </View>
          )}

          {step === 1 && (
            <View>
              <Text style={styles.label}>عدد الحصص في اليوم الدراسي</Text>
              <Text style={styles.helper}>اختر العدد المناسب لمدرستك.</Text>
              <View style={styles.choiceRow}>
                {[5, 6, 7, 8].map((n) => (
                  <Pressable
                    key={n}
                    testID={`onboarding-periods-${n}`}
                    onPress={() => setPeriodsPerDay(n)}
                    style={[
                      styles.choice,
                      periodsPerDay === n && styles.choiceActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        periodsPerDay === n && styles.choiceTextActive,
                      ]}
                    >
                      {n}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={styles.label}>المراحل والفصول</Text>
              <Text style={styles.helper}>
                حدد عدد الفصول لكل مرحلة (مثال: 4 فصول للأول المتوسط أ ب ج د).
              </Text>
              {grades.map((g) => (
                <View key={g.id} style={styles.gradeRow} testID={`grade-row-${g.id}`}>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      testID={`grade-name-${g.id}`}
                      style={[styles.input, { marginBottom: 8 }]}
                      value={g.name}
                      onChangeText={(t) => updateGradeName(g.id, t)}
                      textAlign="right"
                    />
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
                  <Pressable
                    testID={`grade-remove-${g.id}`}
                    onPress={() => removeGrade(g.id)}
                    style={styles.removeBtn}
                  >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </Pressable>
                </View>
              ))}
              <Pressable testID="add-grade-btn" onPress={addGrade} style={styles.addBtn}>
                <Ionicons name="add-circle-outline" size={20} color="#2563EB" />
                <Text style={styles.addBtnText}>إضافة مرحلة</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && (
            <Pressable
              testID="onboarding-back"
              onPress={() => setStep((s) => (s === 0 ? 0 : ((s - 1) as 0 | 1 | 2)))}
              style={[styles.btn, styles.btnSecondary]}
            >
              <Text style={styles.btnSecondaryText}>السابق</Text>
            </Pressable>
          )}
          {step < 2 ? (
            <Pressable
              testID="onboarding-next"
              onPress={() => setStep((s) => ((s + 1) as 0 | 1 | 2))}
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
  title: { fontSize: 28, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  progress: { flexDirection: "row-reverse", gap: 6, marginTop: 12 },
  progressDot: { width: 28, height: 6, borderRadius: 3, backgroundColor: "#E2E8F0" },
  progressDotActive: { backgroundColor: "#2563EB" },
  body: { flex: 1 },
  label: { fontSize: 15, fontWeight: "700", color: "#0F172A", marginBottom: 8, textAlign: "right", writingDirection: "rtl" },
  helper: { fontSize: 13, color: "#64748B", marginBottom: 16, textAlign: "right", writingDirection: "rtl" },
  input: { borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, fontSize: 16, color: "#0F172A", writingDirection: "rtl" },
  choiceRow: { flexDirection: "row-reverse", gap: 10, flexWrap: "wrap" },
  choice: { flex: 1, minWidth: 60, paddingVertical: 18, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", alignItems: "center" },
  choiceActive: { borderColor: "#2563EB", backgroundColor: "#DBEAFE" },
  choiceText: { fontSize: 22, fontWeight: "800", color: "#475569" },
  choiceTextActive: { color: "#1D4ED8" },
  gradeRow: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 10, marginBottom: 14, padding: 12, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  sectionsControl: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  sectionsCount: { fontSize: 15, fontWeight: "700", color: "#0F172A", minWidth: 70, textAlign: "center" },
  removeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#FEE2E2", alignItems: "center", justifyContent: "center" },
  addBtn: { flexDirection: "row-reverse", alignItems: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: "#2563EB", justifyContent: "center", marginTop: 4 },
  addBtnText: { color: "#2563EB", fontSize: 15, fontWeight: "700" },
  footer: { flexDirection: "row-reverse", padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: "#E2E8F0", backgroundColor: "#FFFFFF" },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  btnPrimary: { backgroundColor: "#2563EB" },
  btnPrimaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  btnSecondary: { backgroundColor: "#F1F5F9" },
  btnSecondaryText: { color: "#0F172A", fontSize: 16, fontWeight: "700" },
});
