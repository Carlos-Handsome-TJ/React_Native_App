import { Platform } from "react-native";

// Expo 会在构建时替换通过点语法读取的 EXPO_PUBLIC_ 变量。
const configuredUrl: unknown = process.env.EXPO_PUBLIC_API_BASE_URL;
const normalizedUrl = typeof configuredUrl === "string" ? configuredUrl.trim() : "";
const localUrl = Platform.OS === "android" ? "http://10.0.2.2:8080" : "http://localhost:8080";

export const apiBaseUrl = (normalizedUrl || localUrl).replace(/\/+$/, "");
