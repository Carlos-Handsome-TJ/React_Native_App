import { ApiError, requestApi } from "../../services/api";

/** 系统模块的健康接口，页面可以用它检查移动端与后端是否连通。 */
export async function checkApiHealth(): Promise<void> {
  const health = await requestApi("/api/v1/system/health", { token: null });
  if (
    typeof health !== "object" ||
    health === null ||
    !("status" in health) ||
    (health.status !== "0" && health.status !== "UP")
  ) {
    throw new ApiError("UNHEALTHY", "后端健康检查未通过");
  }
}
