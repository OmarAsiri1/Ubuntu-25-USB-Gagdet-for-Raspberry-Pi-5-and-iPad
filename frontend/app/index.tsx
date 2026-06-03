import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { getSetup } from "@/src/lib/store";

export default function Index() {
  const [ready, setReady] = useState(false);
  const [hasSetup, setHasSetup] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSetup();
      setHasSetup(!!s);
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFC" }}>
        <ActivityIndicator color="#2563EB" />
      </View>
    );
  }

  return <Redirect href={hasSetup ? "/(tabs)" : "/onboarding"} />;
}
