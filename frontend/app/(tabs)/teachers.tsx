import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { deleteTeacher, getSetup, getTeachers } from "@/src/lib/store";
import { SchoolSetup, Teacher, getClassSections } from "@/src/lib/types";

export default function Teachers() {
  const router = useRouter();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [setup, setSetup] = useState<SchoolSetup | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setSetup(await getSetup());
        setTeachers(await getTeachers());
      })();
    }, []),
  );

  const onDelete = async (id: string) => {
    setTeachers(await deleteTeacher(id));
  };

  const classLabelMap: Record<string, string> = {};
  if (setup) {
    for (const c of getClassSections(setup)) classLabelMap[c.id] = c.label;
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title} testID="teachers-title">المعلمون</Text>
        <Text style={styles.subtitle}>إجمالي {teachers.length} معلم</Text>
      </View>
      <FlatList
        data={teachers}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyText}>لم تتم إضافة أي معلم بعد</Text>
            <Text style={styles.emptyHint}>اضغط زر الإضافة بالأسفل لإدخال أول معلم</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row} testID={`teacher-row-${item.id}`}>
            <View style={{ flex: 1 }}>
              <Text style={styles.tName}>{item.name}</Text>
              <Text style={styles.tMeta}>
                {item.subjects.join("، ") || "—"} · نصاب {item.weeklyLoad}
              </Text>
              <Text style={styles.tClasses}>
                {item.classIds.map((c) => classLabelMap[c] ?? c).join("، ") || "بدون فصول"}
              </Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                testID={`teacher-edit-${item.id}`}
                onPress={() => router.push({ pathname: "/teacher-edit", params: { id: item.id } })}
                style={styles.iconBtn}
              >
                <Ionicons name="create-outline" size={20} color="#2563EB" />
              </Pressable>
              <Pressable
                testID={`teacher-delete-${item.id}`}
                onPress={() => onDelete(item.id)}
                style={[styles.iconBtn, { backgroundColor: "#FEE2E2" }]}
              >
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </Pressable>
            </View>
          </View>
        )}
      />
      <Pressable
        testID="add-teacher-fab"
        onPress={() => router.push("/teacher-edit")}
        style={styles.fab}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { padding: 20, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  subtitle: { fontSize: 13, color: "#64748B", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  row: { flexDirection: "row-reverse", alignItems: "flex-start", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 14, marginBottom: 10, gap: 8 },
  tName: { fontSize: 16, fontWeight: "800", color: "#0F172A", textAlign: "right", writingDirection: "rtl" },
  tMeta: { fontSize: 13, color: "#475569", marginTop: 4, textAlign: "right", writingDirection: "rtl" },
  tClasses: { fontSize: 12, color: "#64748B", marginTop: 6, textAlign: "right", writingDirection: "rtl" },
  actions: { flexDirection: "row-reverse", gap: 6 },
  iconBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", left: 20, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: "700", color: "#475569" },
  emptyHint: { fontSize: 13, color: "#94A3B8" },
});
