import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

const homeIcon = ({ color, size }: { color: string; size: number }) => (
  <Ionicons name="home-outline" size={size} color={color} />
);
const peopleIcon = ({ color, size }: { color: string; size: number }) => (
  <Ionicons name="people-outline" size={size} color={color} />
);
const calendarIcon = ({ color, size }: { color: string; size: number }) => (
  <Ionicons name="calendar-outline" size={size} color={color} />
);
const settingsIcon = ({ color, size }: { color: string; size: number }) => (
  <Ionicons name="settings-outline" size={size} color={color} />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#2563EB",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: { backgroundColor: "#FFFFFF", borderTopColor: "#E2E8F0" },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: homeIcon }} />
      <Tabs.Screen name="teachers" options={{ title: "المعلمون", tabBarIcon: peopleIcon }} />
      <Tabs.Screen name="schedules" options={{ title: "الجداول", tabBarIcon: calendarIcon }} />
      <Tabs.Screen name="settings" options={{ title: "الإعدادات", tabBarIcon: settingsIcon }} />
    </Tabs>
  );
}
