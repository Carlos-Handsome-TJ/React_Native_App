import { useRef, useState } from "react";

import { checkApiHealth } from "../health";

type HealthCheckResult = { status: "idle" | "checking" } | { status: "settled"; message: string };

export function useApiHealthCheck() {
  const [result, setResult] = useState<HealthCheckResult>({ status: "idle" });
  const requestPending = useRef(false);

  async function checkConnection() {
    if (requestPending.current) {
      return;
    }

    requestPending.current = true;
    setResult({ status: "checking" });

    try {
      await checkApiHealth();
      setResult({ status: "settled", message: "后端连接正常" });
    } catch (error) {
      setResult({
        status: "settled",
        message: error instanceof Error ? error.message : "后端连接失败",
      });
    } finally {
      requestPending.current = false;
    }
  }

  return { result, checkConnection };
}
