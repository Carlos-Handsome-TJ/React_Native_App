import { Stack } from "expo-router";

/** 应用导航入口。文件路由负责路径，具体页面逻辑放在对应业务模块。 */
export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "首页" }} />
      <Stack.Screen name="login" options={{ title: "授权登录" }} />
    </Stack>
  );
}
