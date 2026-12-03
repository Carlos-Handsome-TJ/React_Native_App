import { Link } from "expo-router";
import { StyleSheet, View } from "react-native";

import { ApiHealthCheck } from "./components/ApiHealthCheck";

export function HomeScreen() {
  return (
    <View style={styles.page}>
      <ApiHealthCheck />
      <Link href="/login" style={styles.link}>
        前往授权登录
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  link: { color: "#124f9c", textDecorationLine: "underline", paddingVertical: 8 },
});
