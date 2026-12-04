import type { TextInputProps } from "react-native";
import { StyleSheet, Text, TextInput, View } from "react-native";

export function AuthField({
  label,
  trailing,
  ...input
}: TextInputProps & { label: string; trailing?: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          {...input}
          accessibilityLabel={label}
          placeholderTextColor="#626d85"
          selectionColor="#6366f1"
          style={styles.input}
        />
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  label: { color: "#202840", fontSize: 14, fontWeight: "600" },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#cdd4e4",
    borderRadius: 12,
    backgroundColor: "#fafbff",
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    paddingHorizontal: 13,
    color: "#18213a",
    fontSize: 16,
  },
});
