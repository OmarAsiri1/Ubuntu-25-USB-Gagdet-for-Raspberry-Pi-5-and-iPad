import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getSchedule, getSetup, getTeachers } from "@/src/lib/store";
import { GeneratedSchedule, SchoolSetup, STAGE_LABELS, Teacher, getClassSections } from "@/src/lib/types";

export default function Home() {
  const router = useRouter();
  const [setup, setSetup] = useState<SchoolSetup | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schedule, setSchedule] = useState<GeneratedSchedule | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setSetup(await getSetup());
        setTeachers(await getTeachers());
        setSchedule(await getSchedule());
      })();
    }, []),
  );

  const sectionsCount = setup ? getClassSections(setup).length : 0;
  const totalSlots = setup ? sectionsCount * setup.periodsPerDay * 5 : 0;
  const totalLoad = teachers.reduce((sum, t) => sum + t.weeklyLoad, 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
        <View style={styles.headerBlock}>
          <Text style={styles.welcome} testID="home-welcome">
            مرحباً 👋
          </Text>
          <Text style={styles.school}>{setup?.schoolName ?? "—"}</Text>
          {setup && (
            <Text style={styles.stage}>
              المرحلة: {STAGE_LABELS[setup.stage]} · {setup.grades.length} صفوف
            </Text>
          )}
        </View>

        <View style={styles.statsGrid}>
          <Stat icon="time-outline" label="حصص/يوم" value={setup?.periodsPerDay ?? 0} />
          <Stat icon="school-outline" label="عدد الفصول" value={sectionsCount} />
          <Stat icon="people-outline" label="المعلمون" value={teachers.length} />
          <Stat icon="layers-outline" label="إجمالي الأنصبة" value={totalLoad} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle-outline" size={20} color="#1D4ED8" />
            <Text style={styles.cardTitle}>الخطوات</Text>
          </View>
          <Text style={styles.cardBody}>
            ١. تحديد المرحلة والفصول والمنهج (تم في الإعداد).
          </Text>
          <Text style={styles.cardBody}>
            ٢. إضافة المعلمين مع موادهم وفصولهم.
          </Text>
          <Text style={styles.cardBody}>
            ٣. توليد الجدول لتوزيع الحصص بعدالة بين الجميع.
          </Text>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            testID="quick-teachers"
            onPress={() => router.push("/(tabs)/teachers")}
            style={styles.action}
          >
            <Ionicons name="person-add-outline" size={26} color="#2563EB" />
            <Text style={styles.actionText}>إضافة معلم</Text>
          </Pressable>
          <Pressable
            testID="quick-generate"
            onPress={() => router.push("/(tabs)/schedules")}
            style={[styles.action, styles.actionPrimary]}
          >
            <Ionicons name="sparkles-outline" size={26} color="#FFFFFF" />
            <Text style={[styles.actionText, { color: "#FFFFFF" }]}>توليد جدول</Text>
          </Pressable>
        </View>

        {schedule && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>آخر جدول مولّد</Text>
            <Text style={styles.cardSub}>
              {new Date(schedule.generatedAt).toLocaleString("ar-EG")}
            </Text>
            <Text style={styles.cardBody}>
              عدد الفصول المغطاة: {Object.keys(schedule.classSchedule).length} — إجمالي الحصص: {totalSlots}
            </Text>
            {schedule.warnings.length > 0 && (
              <View style={styles.warnBox}>
                <Text style={styles.warnTitle}>تنبيهات ({schedule.warnings.length})</Text>
                {schedule.warnings.slice(0, 3).map((w, i) => (
                  <Text key={i} style={styles.warnText}>• {w}</Text>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={22} color="#2563EB" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  headerBlock: { marginBottom: 16 },
  welcome: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  school: { fontSize: 15, color: "#475569", marginTop: 2, textAlign: "right", writingDirection: "rtl" },
  stage: { fontSize: 12, color: "#64748B", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  statsGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  stat: { flexBasis: "47%", flexGrow: 1, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 14, gap: 4, alignItems: "flex-end" },
  statValue: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  statLabel: { fontSize: 12, color: "#64748B" },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 16, marginBottom: 14 },
  cardHeader: { flexDirection: "row-reverse", alignItems: "center", gap: 6, marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  cardSub: { fontSize: 12, color: "#64748B", marginBottom: 6, textAlign: "right", writingDirection: "rtl" },
  cardBody: { fontSize: 14, color: "#475569", lineHeight: 22, textAlign: "right", writingDirection: "rtl" },
  actionRow: { flexDirection: "row-reverse", gap: 10, marginBottom: 16 },
  action: { flex: 1, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 18, alignItems: "center", gap: 6 },
  actionPrimary: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  actionText: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  warnBox: { backgroundColor: "#FEF3C7", borderRadius: 10, padding: 10, marginTop: 10 },
  warnTitle: { fontSize: 13, fontWeight: "700", color: "#92400E", marginBottom: 4, textAlign: "right", writingDirection: "rtl" },
  warnText: { fontSize: 12, color: "#92400E", textAlign: "right", writingDirection: "rtl" },
});
