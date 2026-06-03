import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import uuid from "react-native-uuid";
import { useEffect, useState } from "react";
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
  const [weeklyLoad, setWeeklyLoad] = useState("28");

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
          setWeeklyLoad(String(t.weeklyLoad));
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

  const save = async () => {
    const t: Teacher = {
      id: params.id ?? (uuid.v4() as string),
      name: name.trim() || "بدون اسم",
      subjects,
      classIds,
      weeklyLoad: Math.max(1, parseInt(weeklyLoad || "0", 10) || 28),
    };
    await upsertTeacher(t);
    router.back();
  };

  const classes = setup ? getClassSections(setup) : [];

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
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
            {COMMON_SUBJECTS.map((s) => (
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

          <Text style={styles.label}>النصاب الأسبوعي (عدد الحصص)</Text>
          <TextInput
            testID="teacher-load-input"
            style={styles.input}
            placeholder="28"
            placeholderTextColor="#94A3B8"
            value={weeklyLoad}
            onChangeText={setWeeklyLoad}
            keyboardType="number-pad"
            textAlign="right"
          />

          <Text style={styles.label}>الفصول التي يدرّسها</Text>
          <View style={styles.chipsWrap}>
            {classes.map((c) => (
              <Pressable
                key={c.id}
                testID={`class-chip-${c.id}`}
                onPress={() => toggleClass(c.id)}
                style={[styles.chip, classIds.includes(c.id) && styles.chipActive]}
              >
                <Text style={[styles.chipText, classIds.includes(c.id) && styles.chipTextActive]}>{c.label}</Text>
              </Pressable>
            ))}
            {classes.length === 0 && (
              <Text style={styles.helper}>قم بإعداد الفصول أولاً من الإعدادات.</Text>
            )}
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
  chipActive: { backgroundColor: "#DBEAFE", borderColor: "#2563EB" },
  chipText: { fontSize: 13, fontWeight: "700", color: "#475569" },
  chipTextActive: { color: "#1D4ED8" },
  addCustomRow: { flexDirection: "row-reverse", gap: 8, marginTop: 10 },
  addSmall: { width: 48, height: 48, borderRadius: 12, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  footer: { padding: 16, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: "#E2E8F0" },
  saveBtn: { backgroundColor: "#2563EB", paddingVertical: 16, borderRadius: 12, alignItems: "center" },
  saveBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
