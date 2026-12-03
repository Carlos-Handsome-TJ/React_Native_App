import { StyleSheet, View } from "react-native";

import { LoginProviderStatus } from "./components/LoginProviderStatus";

const loginProviders = [
  { id: "wechat", title: "微信授权登录", status: "待接入" },
  { id: "alipay", title: "支付宝授权登录", status: "待接入" },
];

export function LoginScreen() {
  return (
    <View style={styles.page}>
      {loginProviders.map(({ id, title, status }) => (
        <LoginProviderStatus key={id} title={title} status={status} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 12 },
});
