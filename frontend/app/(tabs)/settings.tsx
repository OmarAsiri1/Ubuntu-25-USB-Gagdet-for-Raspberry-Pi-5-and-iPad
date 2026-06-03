import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { clearAll, getSetup } from "@/src/lib/store";
import { SchoolSetup, STAGE_LABELS, getClassSections } from "@/src/lib/types";

export default function Settings() {
  const router = useRouter();
  const [setup, setSetup] = useState<SchoolSetup | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => setSetup(await getSetup()))();
    }, []),
  );

  const reset = () => {
    Alert.alert(
      "مسح البيانات",
      "هل أنت متأكد من مسح جميع البيانات (الإعداد، المعلمون، الجداول)؟",
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "مسح",
          style: "destructive",
          onPress: async () => {
            await clearAll();
            router.replace("/onboarding");
          },
        },
      ],
    );
  };

  const sections = setup ? getClassSections(setup) : [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>الإعدادات</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <View style={styles.card}>
          <Row label="اسم المدرسة" value={setup?.schoolName ?? "—"} />
          <Row label="المرحلة" value={setup ? STAGE_LABELS[setup.stage] : "—"} />
          <Row label="الحصص في اليوم" value={String(setup?.periodsPerDay ?? "—")} />
          <Row label="حصص أسبوعياً لكل فصل" value={String((setup?.periodsPerDay ?? 0) * 5)} />
          <Row label="عدد الصفوف" value={String(setup?.grades.length ?? 0)} />
          <Row label="عدد الفصول الكلي" value={String(sections.length)} />
        </View>

        <Pressable testID="reconfigure-btn" onPress={() => router.push("/onboarding")} style={styles.actionBtn}>
          <Ionicons name="construct-outline" size={20} color="#2563EB" />
          <Text style={styles.actionText}>إعادة تهيئة المدرسة</Text>
        </Pressable>

        <Pressable testID="clear-data-btn" onPress={reset} style={[styles.actionBtn, styles.danger]}>
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
          <Text style={[styles.actionText, { color: "#EF4444" }]}>مسح كل البيانات</Text>
        </Pressable>

        <Text style={styles.footnote}>التطبيق يحفظ بياناتك محلياً على جهازك فقط، بدون اتصال بالإنترنت.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowVal}>{value}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { padding: 20, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 16, marginBottom: 14 },
  row: { flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  rowLabel: { fontSize: 14, color: "#64748B", textAlign: "right", writingDirection: "rtl" },
  rowVal: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  actionBtn: { flexDirection: "row-reverse", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 14, marginBottom: 10 },
  actionText: { fontSize: 15, fontWeight: "700", color: "#2563EB" },
  danger: { borderColor: "#FEE2E2", backgroundColor: "#FEF2F2" },
  footnote: { fontSize: 12, color: "#94A3B8", marginTop: 16, textAlign: "right", writingDirection: "rtl" },
});
