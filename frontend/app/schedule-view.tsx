import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { buildTeacherSchedules } from "@/src/lib/scheduler";
import { getSchedule } from "@/src/lib/store";
import { GeneratedSchedule, WEEK_DAYS, getClassSections } from "@/src/lib/types";

export default function ScheduleView() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type: "class" | "teacher"; id: string }>();
  const [schedule, setSchedule] = useState<GeneratedSchedule | null>(null);

  useEffect(() => {
    (async () => setSchedule(await getSchedule()))();
  }, []);

  if (!schedule) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ padding: 20, textAlign: "right", writingDirection: "rtl" }}>لا يوجد جدول.</Text>
      </SafeAreaView>
    );
  }

  const ppd = schedule.setup.periodsPerDay;
  const classes = getClassSections(schedule.setup);
  let title = "";
  let grid: (null | { subject: string; teacherName: string; classLabel?: string })[][] = [];

  if (params.type === "class") {
    const cls = classes.find((c) => c.id === params.id);
    title = `جدول ${cls?.label ?? ""}`;
    const cs = schedule.classSchedule[params.id] ?? [];
    grid = cs.map((row) =>
      row.map((cell) => (cell ? { subject: cell.subject, teacherName: cell.teacherName } : null)),
    );
  } else {
    const t = schedule.teachers.find((x) => x.id === params.id);
    title = `جدول المعلم ${t?.name ?? ""}`;
    const tg = buildTeacherSchedules(schedule)[params.id] ?? [];
    grid = tg.map((row) =>
      row.map((cell) =>
        cell
          ? {
              subject: cell.subject,
              teacherName: cell.teacherName,
              classLabel: classes.find((c) => c.id === cell.classId)?.label ?? "",
            }
          : null,
      ),
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable testID="schedule-back" onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="chevron-forward" size={22} color="#0F172A" />
        </Pressable>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.row}>
              <View style={[styles.cell, styles.headCell, styles.dayCol]}>
                <Text style={styles.headText}>اليوم</Text>
              </View>
              {Array.from({ length: ppd }).map((_, p) => (
                <View key={p} style={[styles.cell, styles.headCell]}>
                  <Text style={styles.headText}>الحصة {p + 1}</Text>
                </View>
              ))}
            </View>
            {WEEK_DAYS.map((day, d) => (
              <View key={d} style={styles.row}>
                <View style={[styles.cell, styles.dayHead, styles.dayCol]}>
                  <Text style={styles.dayText}>{day}</Text>
                </View>
                {Array.from({ length: ppd }).map((_, p) => {
                  const c = grid[d]?.[p];
                  return (
                    <View key={p} style={[styles.cell, c ? styles.filled : styles.empty]} testID={`cell-${d}-${p}`}>
                      {c ? (
                        <>
                          <Text style={styles.subject}>{c.subject || "—"}</Text>
                          <Text style={styles.subText}>
                            {params.type === "class" ? c.teacherName : c.classLabel}
                          </Text>
                        </>
                      ) : (
                        <Text style={styles.emptyText}>{params.type === "class" ? "شاغر" : "—"}</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const CELL_W = 100;
const CELL_H = 70;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: 14, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "center", flex: 1 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row-reverse" },
  cell: { width: CELL_W, height: CELL_H, borderWidth: 0.5, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center", padding: 4 },
  dayCol: { width: 90 },
  headCell: { backgroundColor: "#F1F5F9" },
  headText: { fontSize: 12, fontWeight: "800", color: "#0F172A" },
  dayHead: { backgroundColor: "#DBEAFE" },
  dayText: { fontSize: 13, fontWeight: "800", color: "#1D4ED8" },
  filled: { backgroundColor: "#FFFFFF" },
  empty: { backgroundColor: "#FEF3C7" },
  subject: { fontSize: 13, fontWeight: "800", color: "#0F172A" },
  subText: { fontSize: 11, color: "#475569", marginTop: 2, textAlign: "center" },
  emptyText: { fontSize: 12, color: "#92400E", fontWeight: "700" },
});
