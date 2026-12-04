import { ApiError, requestApi } from "../../services/api";
import { encryptLoginPassword } from "./loginPassword";

type Account = { userId: string; email: string };

export type SessionCredential = {
  token: string;
  expiresAt: number;
};

export type Session = SessionCredential & { account: Account };

function isAccount(value: unknown): value is Account {
  return (
    typeof value === "object" &&
    value !== null &&
    "userId" in value &&
    typeof value.userId === "string" &&
    "email" in value &&
    typeof value.email === "string"
  );
}

function isDuration(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function invalidResponse() {
  return new ApiError("INVALID_RESPONSE", "认证服务响应格式有误，请稍后再试");
}

export async function sendRegistrationCode(email: string) {
  const result = await requestApi("/api/v1/auth/email/code", {
    method: "POST",
    body: { email },
    token: null,
  });
  if (
    typeof result !== "object" ||
    result === null ||
    !("expiresInSeconds" in result) ||
    !isDuration(result.expiresInSeconds) ||
    !("resendAfterSeconds" in result) ||
    !isDuration(result.resendAfterSeconds)
  ) {
    throw invalidResponse();
  }
  return {
    expiresInSeconds: result.expiresInSeconds,
    resendAfterSeconds: result.resendAfterSeconds,
  };
}

export async function register(email: string, code: string, password: string) {
  const result = await requestApi("/api/v1/auth/email/register", {
    method: "POST",
    body: { email, code, password },
    token: null,
  });
  if (!isAccount(result)) {
    throw invalidResponse();
  }
  return result;
}

export async function login(email: string, password: string): Promise<Session> {
  const encrypted = await encryptLoginPassword(email, password);
  const result = await requestApi("/api/v1/auth/email/login", {
    method: "POST",
    body: { email, ...encrypted },
    token: null,
  });
  if (
    typeof result !== "object" ||
    result === null ||
    !("account" in result) ||
    !isAccount(result.account) ||
    !("token" in result) ||
    typeof result.token !== "string" ||
    !result.token ||
    !("expiresInSeconds" in result) ||
    !isDuration(result.expiresInSeconds)
  ) {
    throw invalidResponse();
  }
  return {
    account: result.account,
    token: result.token,
    expiresAt: Date.now() + result.expiresInSeconds * 1000,
  };
}

export async function restoreSession(credential: SessionCredential): Promise<Session> {
  const account = await requestApi("/api/v1/auth/session", { token: credential.token });
  if (!isAccount(account)) {
    throw invalidResponse();
  }
  return { ...credential, account };
}

export async function logout(token: string) {
  await requestApi("/api/v1/auth/logout", { method: "POST", token });
}
