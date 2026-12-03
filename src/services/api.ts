import { apiBaseUrl } from "../config/env";

type ApiEnvelope = {
  code: string;
  message: string;
  data: unknown;
};

type ApiOptions = {
  method?: "GET" | "POST";
  body?: unknown;
};

/** 将网络错误、HTTP 状态和后端业务错误码传给页面。 */
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isEnvelope(value: unknown): value is ApiEnvelope {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string" &&
    "message" in value &&
    typeof value.message === "string" &&
    "data" in value
  );
}

/** 统一拼接 API 地址、限制等待时间，并校验后端统一响应结构。 */
export async function requestApi(
  path: `/${string}`,
  { method = "GET", body }: ApiOptions = {},
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const headers = new Headers({ Accept: "application/json" });
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      // 反向代理可能返回文本或 HTML，由下方按响应状态处理。
    }

    if (isEnvelope(payload) && (!response.ok || payload.code !== "OK")) {
      throw new ApiError(payload.code, payload.message, response.status);
    }
    if (!response.ok) {
      throw new ApiError("HTTP_ERROR", `请求失败（HTTP ${response.status}）`, response.status);
    }
    if (!isEnvelope(payload)) {
      throw new ApiError("INVALID_RESPONSE", "后端响应格式有误", response.status);
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new ApiError("TIMEOUT", "请求超时，请检查后端地址及网络");
    }
    throw new ApiError("NETWORK_ERROR", "无法连接后端，请确认服务已启动");
  } finally {
    clearTimeout(timer);
  }
}
