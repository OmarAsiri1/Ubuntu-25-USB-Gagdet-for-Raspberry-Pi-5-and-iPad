import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import uuid from "react-native-uuid";
import { useEffect, useMemo, useState } from "react";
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

import { computeTeacherLoad } from "@/src/lib/scheduler";
import { getSetup, getTeachers, upsertTeacher } from "@/src/lib/store";
import { COMMON_SUBJECTS, SchoolSetup, Teacher, getClassSections } from "@/src/lib/types";

export default function TeacherEdit() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!params.id;

  const [setup, setSetup] = useState<SchoolSetup | null>(null);
  const [name, setName] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [classIds, setClassIds] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const s = await getSetup();
      setSetup(s);
      if (params.id) {
        const all = await getTeachers();
        const t = all.find((x) => x.id === params.id);
        if (t) {
          setName(t.name);
          setSubjects(t.subjects);
          setClassIds(t.classIds);
        }
      }
    })();
  }, [params.id]);

  const toggleSubject = (s: string) => {
    setSubjects((arr) => (arr.includes(s) ? arr.filter((x) => x !== s) : [...arr, s]));
  };

  const addCustomSubject = () => {
    const s = customSubject.trim();
    if (s && !subjects.includes(s)) setSubjects([...subjects, s]);
    setCustomSubject("");
  };

  const toggleClass = (cid: string) => {
    setClassIds((arr) => (arr.includes(cid) ? arr.filter((x) => x !== cid) : [...arr, cid]));
  };

  const toggleAllInGrade = (gradeId: string, allIds: string[]) => {
    const allSelected = allIds.every((id) => classIds.includes(id));
    if (allSelected) setClassIds((arr) => arr.filter((x) => !allIds.includes(x)));
    else setClassIds((arr) => Array.from(new Set([...arr, ...allIds])));
  };

  const computedLoad = useMemo(() => {
    if (!setup) return 0;
    return computeTeacherLoad(setup, { id: "", name: "", subjects, classIds, weeklyLoad: 0 });
  }, [setup, subjects, classIds]);

  const save = async () => {
    const t: Teacher = {
      id: params.id ?? (uuid.v4() as string),
      name: name.trim() || "بدون اسم",
      subjects,
      classIds,
      weeklyLoad: computedLoad,
    };
    await upsertTeacher(t);
    router.back();
  };

  const classes = setup ? getClassSections(setup) : [];
  const classesByGrade = setup
    ? setup.grades.map((g) => ({ grade: g, classes: classes.filter((c) => c.gradeId === g.id) }))
    : [];

  // Filter subject chips: hide subjects not in curriculum (still show COMMON_SUBJECTS as base list)
  const availableSubjects = useMemo(() => {
    if (!setup) return COMMON_SUBJECTS;
    const fromCur = new Set<string>();
    Object.values(setup.curriculum).forEach((c) => Object.keys(c).forEach((s) => fromCur.add(s)));
    // Merge curriculum subjects + already-selected subjects + a few common ones
    return Array.from(new Set([...Array.from(fromCur), ...subjects, ...COMMON_SUBJECTS]));
  }, [setup, subjects]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable testID="teacher-edit-close" onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#0F172A" />
          </Pressable>
          <Text style={styles.headerTitle}>{isEdit ? "تعديل معلم" : "إضافة معلم"}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>اسم المعلم</Text>
          <TextInput
            testID="teacher-name-input"
            style={styles.input}
            placeholder="مثال: أحمد عبدالله"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
            textAlign="right"
          />

          <Text style={styles.label}>المواد التي يدرسها</Text>
          <View style={styles.chipsWrap}>
            {availableSubjects.map((s) => (
              <Pressable
                key={s}
                testID={`subject-chip-${s}`}
                onPress={() => toggleSubject(s)}
                style={[styles.chip, subjects.includes(s) && styles.chipActive]}
              >
                <Text style={[styles.chipText, subjects.includes(s) && styles.chipTextActive]}>{s}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.addCustomRow}>
            <TextInput
              testID="custom-subject-input"
              style={[styles.input, { flex: 1 }]}
              placeholder="مادة مخصصة"
              placeholderTextColor="#94A3B8"
              value={customSubject}
              onChangeText={setCustomSubject}
              textAlign="right"
              onSubmitEditing={addCustomSubject}
            />
            <Pressable testID="add-custom-subject" onPress={addCustomSubject} style={styles.addSmall}>
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={styles.label}>الفصول التي يدرّسها</Text>
          {classesByGrade.map(({ grade, classes: gradeClasses }) => {
            const ids = gradeClasses.map((c) => c.id);
            const allSelected = ids.every((id) => classIds.includes(id));
            return (
              <View key={grade.id} style={styles.gradeBlock}>
                <View style={styles.gradeHead}>
                  <Pressable
                    testID={`grade-all-${grade.id}`}
                    onPress={() => toggleAllInGrade(grade.id, ids)}
                    style={[styles.smallToggle, allSelected && styles.smallToggleActive]}
                  >
                    <Text style={[styles.smallToggleText, allSelected && { color: "#FFFFFF" }]}>
                      {allSelected ? "إلغاء الكل" : "تحديد الكل"}
                    </Text>
                  </Pressable>
                  <Text style={styles.gradeHeadText}>{grade.name}</Text>
                </View>
                <View style={styles.chipsWrap}>
                  {gradeClasses.map((c) => (
                    <Pressable
                      key={c.id}
                      testID={`class-chip-${c.id}`}
                      onPress={() => toggleClass(c.id)}
                      style={[styles.chipClass, classIds.includes(c.id) && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, classIds.includes(c.id) && styles.chipTextActive]}>
                        {c.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
          {classes.length === 0 && (
            <Text style={styles.helper}>قم بإعداد الفصول أولاً من الإعدادات.</Text>
          )}

          <View style={styles.loadBox}>
            <Text style={styles.loadLabel}>النصاب الأسبوعي المحسوب</Text>
            <Text style={styles.loadValue} testID="computed-load">{computedLoad} حصة</Text>
            <Text style={styles.loadHint}>
              يُحسب تلقائياً من المنهج × عدد الفصول × المواد المختارة.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable testID="teacher-save" onPress={save} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>{isEdit ? "حفظ التعديل" : "إضافة المعلم"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: 16, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  label: { fontSize: 14, fontWeight: "700", color: "#0F172A", marginTop: 16, marginBottom: 8, textAlign: "right", writingDirection: "rtl" },
  input: { borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, fontSize: 16, color: "#0F172A", writingDirection: "rtl" },
  helper: { fontSize: 13, color: "#94A3B8", textAlign: "right", writingDirection: "rtl" },
  chipsWrap: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF" },
  chipClass: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", minWidth: 56, alignItems: "center" },
  chipActive: { backgroundColor: "#DBEAFE", borderColor: "#2563EB" },
  chipText: { fontSize: 13, fontWeight: "700", color: "#475569" },
  chipTextActive: { color: "#1D4ED8" },
  addCustomRow: { flexDirection: "row-reverse", gap: 8, marginTop: 10 },
  addSmall: { width: 48, height: 48, borderRadius: 12, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  gradeBlock: { padding: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, marginBottom: 10 },
  gradeHead: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  gradeHeadText: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  smallToggle: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: "#F1F5F9" },
  smallToggleActive: { backgroundColor: "#2563EB" },
  smallToggleText: { fontSize: 12, fontWeight: "700", color: "#0F172A" },
  loadBox: { marginTop: 20, padding: 14, backgroundColor: "#EFF6FF", borderRadius: 12, borderWidth: 1, borderColor: "#DBEAFE" },
  loadLabel: { fontSize: 13, color: "#475569", marginBottom: 4, textAlign: "right", writingDirection: "rtl" },
  loadValue: { fontSize: 24, fontWeight: "800", color: "#1D4ED8", textAlign: "right", writingDirection: "rtl" },
  loadHint: { fontSize: 11, color: "#64748B", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  footer: { padding: 16, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: "#E2E8F0" },
  saveBtn: { backgroundColor: "#2563EB", paddingVertical: 16, borderRadius: 12, alignItems: "center" },
  saveBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
