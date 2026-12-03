import { StyleSheet, Text, View } from "react-native";

type LoginProviderStatusProps = {
  title: string;
  status: string;
};

export function LoginProviderStatus({ title, status }: LoginProviderStatusProps) {
  return (
    <View style={styles.item}>
      <Text style={styles.title}>{title}</Text>
      <Text>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: 12 },
  title: { fontSize: 18, fontWeight: "600" },
});
