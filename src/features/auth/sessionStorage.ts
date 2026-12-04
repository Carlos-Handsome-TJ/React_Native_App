import { Platform } from "react-native";

import { apiBaseUrl } from "../../config/env";
import type { SessionCredential } from "./authApi";

const key = `ReactApp.auth:${apiBaseUrl}`;

export function readStoredCredential(): SessionCredential | null {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return null;
  }
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === null) {
      return null;
    }
    const value: unknown = JSON.parse(stored);
    if (
      typeof value === "object" &&
      value !== null &&
      "token" in value &&
      typeof value.token === "string" &&
      value.token.length > 0 &&
      "expiresAt" in value &&
      typeof value.expiresAt === "number" &&
      Number.isSafeInteger(value.expiresAt)
    ) {
      return { token: value.token, expiresAt: value.expiresAt };
    }
  } catch {
    // 浏览器可能禁用本地存储，或已保存的数据损坏。
  }
  removeStoredCredential();
  return null;
}

export function storeCredential({ token, expiresAt }: SessionCredential) {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify({ token, expiresAt }));
  } catch {
    // 浏览器禁用本地存储时，当前页面仍可使用内存中的会话。
  }
}

export function removeStoredCredential(expectedToken?: string) {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return;
  }
  try {
    if (expectedToken === undefined || readStoredCredential()?.token === expectedToken) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // 浏览器可能禁用本地存储。
  }
}
