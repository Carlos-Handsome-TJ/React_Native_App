import { Link, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../services/api";
import { login, register, sendRegistrationCode } from "./authApi";
import { useAuth } from "./AuthProvider";
import { AuthField } from "./components/AuthField";

const emailPattern = /^[^\s@]+@[^\s@]+$/;

function passwordBytes(password: string) {
  let bytes = 0;
  for (const character of password) {
    const point = character.codePointAt(0) ?? 0;
    bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
  }
  return bytes;
}

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "操作失败，请稍后重试";
}

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { session, setSession, restoreStatus, notice, registeredEmail, setRegisteredEmail } =
    useAuth();
  const isRegister = mode === "register";
  const wide = useWindowDimensions().width >= 820;
  const [email, setEmail] = useState(isRegister ? "" : registeredEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"send" | "submit" | null>(null);
  const [mail, setMail] = useState<{
    email: string;
    resendAt: number;
    expiresAt: number | null;
  } | null>(null);
  const [now, setNow] = useState(Date.now);
  const busy = useRef(false);
  const mounted = useRef(true);
  const normalizedEmail = email.trim().toLowerCase();
  const matchingMail = mail?.email === normalizedEmail ? mail : null;
  const cooldown = matchingMail ? Math.max(0, Math.ceil((matchingMail.resendAt - now) / 1000)) : 0;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!cooldown) {
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [cooldown, now]);

  useEffect(() => {
    if (session) {
      router.dismissTo("/");
    }
  }, [router, session]);

  if (session) {
    return null;
  }

  if (restoreStatus === "loading") {
    return (
      <SafeAreaView style={[styles.page, styles.canvas]}>
        <ActivityIndicator accessibilityLabel="正在恢复登录状态" />
      </SafeAreaView>
    );
  }

  function validateEmail() {
    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
      setError("请输入有效的邮箱地址");
      return false;
    }
    return true;
  }

  async function runRequest(action: "send" | "submit", operation: () => Promise<void>) {
    busy.current = true;
    setPending(action);
    setError("");
    try {
      await operation();
    } catch (failure) {
      if (mounted.current) {
        if (action === "send" && failure instanceof ApiError && failure.code === "-6") {
          const requestedAt = Date.now();
          setNow(requestedAt);
          setMail({ email: normalizedEmail, resendAt: requestedAt + 60_000, expiresAt: null });
        }
        setError(errorMessage(failure));
      }
    } finally {
      busy.current = false;
      if (mounted.current) {
        setPending(null);
      }
    }
  }

  function handleSend() {
    if (busy.current || cooldown || !validateEmail()) {
      return;
    }
    void runRequest("send", async () => {
      const sent = await sendRegistrationCode(normalizedEmail);
      if (mounted.current) {
        const sentAt = Date.now();
        setNow(sentAt);
        setCode("");
        setMail({
          email: normalizedEmail,
          resendAt: sentAt + sent.resendAfterSeconds * 1000,
          expiresAt: sentAt + sent.expiresInSeconds * 1000,
        });
      }
    });
  }

  function handleSubmit() {
    if (busy.current || !validateEmail()) {
      return;
    }
    if (isRegister && !/^[0-9]{6}$/.test(code)) {
      setError("请输入 6 位邮箱验证码");
      return;
    }
    if (isRegister && matchingMail?.expiresAt && matchingMail.expiresAt <= Date.now()) {
      setError("验证码已过期，请重新获取");
      return;
    }
    if (!password.trim()) {
      setError("请输入密码");
      return;
    }
    if (passwordBytes(password) > 72 || (isRegister && password.length < 8)) {
      setError(
        isRegister ? "密码至少 8 个字符，且最多 72 个 UTF-8 字节" : "密码最多 72 个 UTF-8 字节",
      );
      return;
    }

    void runRequest("submit", async () => {
      if (isRegister) {
        const account = await register(normalizedEmail, code, password);
        if (mounted.current) {
          setRegisteredEmail(account.email);
          router.replace("/login");
        }
        return;
      }
      const nextSession = await login(normalizedEmail, password);
      if (mounted.current) {
        setSession(nextSession);
        setRegisteredEmail("");
      }
    });
  }

  function updateEmail(value: string) {
    if (value.trim().toLowerCase() !== normalizedEmail) {
      setCode("");
      setNow(Date.now());
    }
    setEmail(value);
    setError("");
  }

  const alternateRoute = isRegister ? "/login" : "/register";
  const title = isRegister ? "创建账号" : "欢迎回来";
  const subtitle = isRegister
    ? "验证邮箱并设置密码，即可创建账号。"
    : "使用邮箱和密码登录你的账号。";

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.canvas, wide && styles.wideCanvas]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.card, wide && styles.wideCard]}>
            <View style={[styles.brand, wide && styles.wideBrand]}>
              <View pointerEvents="none" style={[styles.orbit, !wide && styles.mobileOrbit]}>
                <View style={[styles.ring, styles.outerRing]} />
                <View style={[styles.ring, styles.middleRing]} />
                <View style={[styles.ring, styles.innerRing]} />
                <View style={[styles.ring, styles.centerRing]} />
                <View style={styles.orbitDot} />
                <View style={styles.smallDot} />
              </View>
              <View style={styles.brandRow}>
                <View style={styles.mark}>
                  <View style={styles.markLine} />
                  <View style={[styles.markLine, styles.markAccent]} />
                </View>
                <Text style={styles.brandName}>ReactApp</Text>
              </View>
              {wide ? <Text style={styles.brandTitle}>账号中心</Text> : null}
            </View>
            <View style={[styles.panel, wide && styles.widePanel]}>
              <Link href="/" dismissTo style={styles.back}>
                ← 返回首页
              </Link>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
              <View style={styles.tabs}>
                {(
                  [
                    { route: "/login", label: "登录" },
                    { route: "/register", label: "注册" },
                  ] as const
                ).map(({ route, label }) =>
                  route === alternateRoute ? (
                    <Link key={route} href={route} replace style={[styles.tab, styles.inactiveTab]}>
                      {label}
                    </Link>
                  ) : (
                    <Text
                      key={route}
                      accessibilityState={{ selected: true }}
                      style={[styles.tab, styles.activeTab]}
                    >
                      {label}
                    </Text>
                  ),
                )}
              </View>
              <View style={styles.form}>
                {!isRegister && notice ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {notice}
                  </Text>
                ) : null}
                {!isRegister && registeredEmail ? (
                  <Text accessibilityLiveRegion="polite" style={styles.success}>
                    注册成功。请使用刚设置的密码登录。
                  </Text>
                ) : null}
                <AuthField
                  label="邮箱"
                  value={email}
                  onChangeText={updateEmail}
                  placeholder="name@example.com"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={isRegister ? "email" : "username"}
                  keyboardType="email-address"
                  maxLength={254}
                  editable={!pending}
                />
                {isRegister ? (
                  <AuthField
                    label="邮箱验证码"
                    value={code}
                    onChangeText={(value) => {
                      setCode(value.replace(/\D/g, ""));
                      setError("");
                    }}
                    placeholder="输入 6 位数字"
                    keyboardType="number-pad"
                    maxLength={6}
                    autoComplete="one-time-code"
                    editable={!pending}
                    trailing={
                      <Pressable
                        accessibilityRole="button"
                        disabled={!!pending || cooldown > 0}
                        onPress={handleSend}
                        style={styles.fieldAction}
                      >
                        <Text
                          style={[
                            styles.actionText,
                            (!!pending || cooldown > 0) && styles.mutedAction,
                          ]}
                        >
                          {pending === "send"
                            ? "发送中…"
                            : cooldown
                              ? `${cooldown} 秒后重发`
                              : "获取验证码"}
                        </Text>
                      </Pressable>
                    }
                  />
                ) : null}
                {matchingMail?.expiresAt ? (
                  <Text accessibilityLiveRegion="polite" style={styles.hint}>
                    验证码已发送，请查收邮件及垃圾邮件。
                  </Text>
                ) : null}
                <AuthField
                  label="密码"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setError("");
                  }}
                  placeholder={isRegister ? "至少 8 个字符" : "输入密码"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={72}
                  editable={!pending}
                  secureTextEntry={!showPassword}
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                  trailing={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? "隐藏密码" : "显示密码"}
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.fieldAction}
                    >
                      <Text style={styles.actionText}>{showPassword ? "隐藏" : "显示"}</Text>
                    </Pressable>
                  }
                />
                {error ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ busy: pending === "submit", disabled: !!pending }}
                  disabled={!!pending}
                  onPress={handleSubmit}
                  style={({ pressed }) => [
                    styles.primary,
                    (pressed || pending) && styles.inactivePrimary,
                  ]}
                >
                  {pending === "submit" ? <ActivityIndicator color="#fff" /> : null}
                  <Text style={styles.primaryText}>
                    {pending === "submit"
                      ? isRegister
                        ? "注册中…"
                        : "登录中…"
                      : isRegister
                        ? "创建账号"
                        : "登录"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#e9edf8" },
  flex: { flex: 1 },
  canvas: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 16 },
  wideCanvas: { padding: 36 },
  card: {
    width: "100%",
    maxWidth: 490,
    overflow: "hidden",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#d6ddec",
    backgroundColor: "#fff",
  },
  wideCard: { flexDirection: "row", maxWidth: 980, minHeight: 588 },
  brand: {
    backgroundColor: "#1a2150",
    padding: 22,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  wideBrand: { width: "40%", padding: 36, gap: 26 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#484deb",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  markLine: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#fff",
    transform: [{ rotate: "-35deg" }],
  },
  markAccent: { width: 12, marginLeft: 6, backgroundColor: "#b5c4ff" },
  brandName: { color: "#f8f9ff", fontSize: 20, fontWeight: "700", letterSpacing: 0.5 },
  brandTitle: { color: "#f7f8ff", fontSize: 35, fontWeight: "700", letterSpacing: 1 },
  orbit: {
    position: "absolute",
    width: 414,
    height: 414,
    top: "45%",
    left: "43%",
    marginTop: -207,
    marginLeft: -207,
  },
  mobileOrbit: { left: "86%" },
  ring: { position: "absolute", top: "50%", left: "50%", borderWidth: 1, borderColor: "#6065ae" },
  outerRing: { width: 414, height: 414, margin: -207, borderRadius: 207 },
  middleRing: {
    width: 326,
    height: 326,
    margin: -163,
    borderRadius: 163,
    backgroundColor: "#272f68",
  },
  innerRing: {
    width: 236,
    height: 236,
    margin: -118,
    borderRadius: 118,
    backgroundColor: "#303b83",
  },
  centerRing: {
    width: 134,
    height: 134,
    margin: -67,
    borderRadius: 67,
    backgroundColor: "#414fb2",
  },
  orbitDot: {
    position: "absolute",
    top: 194,
    left: 196,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#cbd7ff",
  },
  smallDot: {
    position: "absolute",
    top: 63,
    left: 281,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#a8b8ff",
  },
  panel: { padding: 23, gap: 22 },
  widePanel: { flex: 1, padding: 44, justifyContent: "center", gap: 24 },
  back: { fontSize: 14, color: "#444f76", alignSelf: "flex-start", paddingVertical: 4 },
  heading: { gap: 8 },
  title: { fontSize: 34, fontWeight: "700", color: "#151d35", letterSpacing: -0.6 },
  subtitle: { color: "#525e79", fontSize: 15, lineHeight: 23 },
  tabs: { flexDirection: "row", padding: 4, gap: 4, backgroundColor: "#eef0f9", borderRadius: 12 },
  tab: {
    flex: 1,
    textAlign: "center",
    paddingVertical: 10,
    borderRadius: 9,
    fontWeight: "600",
    fontSize: 14,
  },
  activeTab: { color: "#3538af", backgroundColor: "#fff" },
  inactiveTab: { color: "#4f5c78" },
  form: { gap: 15 },
  fieldAction: { paddingHorizontal: 12, minHeight: 48, justifyContent: "center" },
  actionText: { color: "#393bb7", fontWeight: "600", fontSize: 13 },
  mutedAction: { color: "#5b6580" },
  hint: { color: "#525e79", lineHeight: 19, fontSize: 13 },
  error: {
    color: "#a62642",
    backgroundColor: "#fff0f3",
    borderRadius: 8,
    padding: 10,
    lineHeight: 20,
  },
  success: {
    color: "#136649",
    backgroundColor: "#e9f8ef",
    borderRadius: 8,
    padding: 10,
    lineHeight: 20,
  },
  primary: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: "#4548cf",
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  inactivePrimary: { backgroundColor: "#5458b2" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
