import { Button, StyleSheet, Text, View } from "react-native";

import { apiBaseUrl } from "../../../config/env";
import { useApiHealthCheck } from "../hooks/useApiHealthCheck";

export function ApiHealthCheck() {
  const { result, checkConnection } = useApiHealthCheck();
  const checking = result.status === "checking";

  function handlePress() {
    void checkConnection();
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>后端连接</Text>
      <Text selectable>{apiBaseUrl}</Text>
      <Button
        title={checking ? "检测中…" : "检查后端连接"}
        onPress={handlePress}
        disabled={checking}
      />
      {result.status === "settled" && result.message ? (
        <Text accessibilityLiveRegion="polite">{result.message}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 16 },
  heading: { fontSize: 24, fontWeight: "600" },
});
