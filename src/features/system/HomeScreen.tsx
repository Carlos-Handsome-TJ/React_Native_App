import { Link } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ApiError } from "../../services/api";
import { useAuth } from "../auth/AuthProvider";
import { ApiHealthCheck } from "./components/ApiHealthCheck";

export function HomeScreen() {
  const { session, signOut, restoreStatus, retryRestore, notice } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  async function handleLogout() {
    if (!session || pending.current) {
      return;
    }
    pending.current = true;
    setSigningOut(true);
    setError("");
    try {
      await signOut();
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "退出失败，请重试");
    } finally {
      pending.current = false;
      setSigningOut(false);
    }
  }

  return (
    <View style={styles.page}>
      <View style={styles.account}>
        <Text accessibilityRole="header" style={styles.heading}>
          账号
        </Text>
        {restoreStatus === "loading" ? (
          <Text accessibilityLiveRegion="polite">正在恢复登录状态…</Text>
        ) : session ? (
          <>
            <Text selectable style={styles.email}>
              {session.account.email}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={signingOut}
              onPress={() => void handleLogout()}
            >
              <Text style={styles.link}>{signingOut ? "退出中…" : "退出登录"}</Text>
            </Pressable>
            {error ? <Text accessibilityRole="alert">{error}</Text> : null}
          </>
        ) : (
          <>
            {notice ? <Text accessibilityRole="alert">{notice}</Text> : null}
            {restoreStatus === "failed" ? (
              <>
                <Text accessibilityRole="alert">暂时无法验证登录状态</Text>
                <Pressable accessibilityRole="button" onPress={retryRestore}>
                  <Text style={styles.link}>重试</Text>
                </Pressable>
              </>
            ) : null}
            <View style={styles.links}>
              <Link href="/login" style={styles.link}>
                登录
              </Link>
              <Link href="/register" style={styles.link}>
                注册
              </Link>
            </View>
          </>
        )}
      </View>
      <ApiHealthCheck />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  account: { padding: 18, gap: 8, backgroundColor: "#fff", borderRadius: 12 },
  heading: { color: "#151d35", fontSize: 22, fontWeight: "700" },
  email: { color: "#353f5a", fontSize: 16 },
  links: { flexDirection: "row", gap: 20 },
  link: { color: "#124f9c", textDecorationLine: "underline", paddingVertical: 8 },
});
