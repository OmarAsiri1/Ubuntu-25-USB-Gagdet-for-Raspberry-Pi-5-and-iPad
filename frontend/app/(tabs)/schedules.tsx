import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { exportSchedulePDF } from "@/src/lib/pdf";
import { generateSchedule } from "@/src/lib/scheduler";
import { getSchedule, getSetup, getTeachers, saveSchedule } from "@/src/lib/store";
import { GeneratedSchedule, SchoolSetup, Teacher, getClassSections } from "@/src/lib/types";

export default function Schedules() {
  const router = useRouter();
  const [setup, setSetup] = useState<SchoolSetup | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schedule, setSchedule] = useState<GeneratedSchedule | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setSetup(await getSetup());
    setTeachers(await getTeachers());
    setSchedule(await getSchedule());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onGenerate = async () => {
    if (!setup) return;
    if (teachers.length === 0) {
      Alert.alert("لا يوجد معلمون", "أضف معلماً واحداً على الأقل قبل التوليد.");
      return;
    }
    setBusy(true);
    try {
      const s = generateSchedule(setup, teachers);
      await saveSchedule(s);
      setSchedule(s);
    } finally {
      setBusy(false);
    }
  };

  const onExport = async (mode: "classes" | "teachers" | "all") => {
    if (!schedule) return;
    setBusy(true);
    try {
      await exportSchedulePDF(schedule, mode);
    } catch (e: any) {
      Alert.alert("تعذر التصدير", String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const classes = setup ? getClassSections(setup) : [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title} testID="schedules-title">الجداول</Text>
        <Text style={styles.subtitle}>
          {schedule ? `آخر توليد: ${new Date(schedule.generatedAt).toLocaleString("ar-EG")}` : "لم يتم توليد جدول بعد"}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <Pressable
          testID="generate-btn"
          onPress={onGenerate}
          style={[styles.generateBtn, busy && { opacity: 0.6 }]}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="sparkles" size={22} color="#FFFFFF" />
              <Text style={styles.generateBtnText}>توليد جدول جديد</Text>
            </>
          )}
        </Pressable>

        {schedule && (
          <>
            <View style={styles.exportRow}>
              <Pressable
                testID="export-classes"
                onPress={() => onExport("classes")}
                style={styles.exportBtn}
              >
                <Ionicons name="document-text-outline" size={18} color="#1D4ED8" />
                <Text style={styles.exportText}>PDF فصول</Text>
              </Pressable>
              <Pressable
                testID="export-teachers"
                onPress={() => onExport("teachers")}
                style={styles.exportBtn}
              >
                <Ionicons name="document-text-outline" size={18} color="#1D4ED8" />
                <Text style={styles.exportText}>PDF معلمين</Text>
              </Pressable>
              <Pressable
                testID="export-all"
                onPress={() => onExport("all")}
                style={[styles.exportBtn, styles.exportBtnPrimary]}
              >
                <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                <Text style={[styles.exportText, { color: "#FFFFFF" }]}>تصدير الكل</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>جداول الفصول</Text>
            {classes.map((c) => (
              <Pressable
                key={c.id}
                testID={`view-class-${c.id}`}
                onPress={() => router.push({ pathname: "/schedule-view", params: { type: "class", id: c.id } })}
                style={styles.listItem}
              >
                <Ionicons name="chevron-back" size={18} color="#94A3B8" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{c.label}</Text>
                  <Text style={styles.itemSub}>عرض جدول الفصل</Text>
                </View>
                <View style={styles.itemIcon}>
                  <Ionicons name="school-outline" size={20} color="#2563EB" />
                </View>
              </Pressable>
            ))}

            <Text style={styles.sectionTitle}>جداول المعلمين</Text>
            {schedule.teachers.map((t) => (
              <Pressable
                key={t.id}
                testID={`view-teacher-${t.id}`}
                onPress={() => router.push({ pathname: "/schedule-view", params: { type: "teacher", id: t.id } })}
                style={styles.listItem}
              >
                <Ionicons name="chevron-back" size={18} color="#94A3B8" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{t.name}</Text>
                  <Text style={styles.itemSub}>{t.subjects.join("، ")} · {t.weeklyLoad} حصة</Text>
                </View>
                <View style={styles.itemIcon}>
                  <Ionicons name="person-outline" size={20} color="#2563EB" />
                </View>
              </Pressable>
            ))}
          </>
        )}

        {!schedule && (
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyText}>اضغط زر «توليد جدول جديد»</Text>
            <Text style={styles.emptyHint}>سيتم توزيع الحصص بشكل عادل تلقائياً</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { padding: 20, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  subtitle: { fontSize: 13, color: "#64748B", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  generateBtn: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#2563EB", paddingVertical: 16, borderRadius: 14, marginBottom: 14 },
  generateBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  exportRow: { flexDirection: "row-reverse", gap: 8, marginBottom: 16 },
  exportBtn: { flex: 1, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: "#DBEAFE" },
  exportBtnPrimary: { backgroundColor: "#1D4ED8" },
  exportText: { fontSize: 13, fontWeight: "700", color: "#1D4ED8" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", marginTop: 16, marginBottom: 10, textAlign: "right", writingDirection: "rtl" },
  listItem: { flexDirection: "row-reverse", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 14, marginBottom: 8 },
  itemTitle: { fontSize: 15, fontWeight: "700", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  itemSub: { fontSize: 12, color: "#64748B", marginTop: 2, textAlign: "right", writingDirection: "rtl" },
  itemIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: "700", color: "#475569" },
  emptyHint: { fontSize: 13, color: "#94A3B8" },
});
