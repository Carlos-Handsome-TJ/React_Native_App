import { getRandomBytesAsync } from "expo-crypto";
import { create as createSha256 } from "node-forge/lib/sha256";
import { encode64, encodeUtf8 } from "node-forge/lib/util";
import { publicKeyFromPem } from "node-forge/lib/x509";

import { ApiError, requestApi } from "../../services/api";

export async function encryptLoginPassword(email: string, password: string) {
  const challenge = await requestApi("/api/v1/auth/email/login/challenge", { token: null });
  if (
    typeof challenge !== "object" ||
    challenge === null ||
    !("publicKey" in challenge) ||
    typeof challenge.publicKey !== "string" ||
    !("challengeId" in challenge) ||
    typeof challenge.challengeId !== "string" ||
    !/^[a-f0-9-]{36}$/.test(challenge.challengeId)
  ) {
    throw new ApiError("INVALID_RESPONSE", "认证服务响应格式有误，请稍后再试");
  }

  const { publicKey, challengeId } = challenge;
  try {
    const key = publicKeyFromPem(publicKey);
    const seed = await getRandomBytesAsync(32);
    const encryptedPassword = key.encrypt(encodeUtf8(password), "RSA-OAEP", {
      md: createSha256(),
      mgf1: { md: createSha256() },
      label: encodeUtf8(`${challengeId}:${email}`),
      seed: String.fromCharCode(...seed),
    });
    return { challengeId, encryptedPassword: encode64(encryptedPassword) };
  } catch {
    throw new ApiError("PASSWORD_ENCRYPTION_FAILED", "无法加密登录密码，请稍后重试");
  }
}
