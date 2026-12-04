import { Stack } from "expo-router";

import { AuthProvider } from "../features/auth/AuthProvider";

/** 应用导航入口。文件路由负责路径，具体页面逻辑放在对应业务模块。 */
export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: "首页" }} />
        <Stack.Screen name="login" options={{ title: "登录", headerShown: false }} />
        <Stack.Screen name="register" options={{ title: "注册", headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}
