import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { ApiError, setApiSession } from "../../services/api";
import type { Session } from "./authApi";
import { logout, restoreSession } from "./authApi";
import { readStoredCredential, removeStoredCredential, storeCredential } from "./sessionStorage";

const expiredNotice = "登录已失效，请重新登录";

type AuthState = {
  session: Session | null;
  setSession: (session: Session) => void;
  signOut: () => Promise<void>;
  restoreStatus: "loading" | "failed" | "done";
  retryRestore: () => void;
  notice: string;
  registeredEmail: string;
  setRegisteredEmail: (email: string) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const currentSession = useRef<Session | null>(null);
  const [restoreStatus, setRestoreStatus] = useState<AuthState["restoreStatus"]>("loading");
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  const updateSession = useCallback(function applySession(next: Session | null, message = "") {
    if (!next && currentSession.current) {
      removeStoredCredential(currentSession.current.token);
    }
    currentSession.current = next;
    setApiSession(
      next && {
        token: next.token,
        expiresAt: next.expiresAt,
        onUnauthorized: () => applySession(null, expiredNotice),
      },
    );
    setSession(next);
    setNotice(message);
    setRestoreStatus("done");
  }, []);

  useEffect(() => {
    let active = true;

    async function restore() {
      if (!active) {
        return;
      }
      const credential = readStoredCredential();
      if (!credential) {
        updateSession(null);
        return;
      }
      const expireStoredSession = () => {
        removeStoredCredential(credential.token);
        updateSession(null, expiredNotice);
      };
      if (credential.expiresAt <= Date.now()) {
        expireStoredSession();
        return;
      }
      try {
        const restored = await restoreSession(credential);
        if (active) {
          if (restored.expiresAt <= Date.now()) {
            expireStoredSession();
          } else {
            updateSession(restored);
          }
        }
      } catch (error) {
        if (active) {
          if (
            credential.expiresAt <= Date.now() ||
            (error instanceof ApiError && error.status === 401)
          ) {
            expireStoredSession();
          } else {
            setRestoreStatus("failed");
          }
        }
      }
    }

    void Promise.resolve().then(restore);
    return () => {
      active = false;
    };
  }, [restoreAttempt, updateSession]);

  useEffect(() => {
    if (!session) {
      return;
    }
    function checkExpiry() {
      if (session && currentSession.current === session && session.expiresAt <= Date.now()) {
        updateSession(null, expiredNotice);
      }
    }
    const timer = setTimeout(checkExpiry, Math.max(0, session.expiresAt - Date.now()));
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        checkExpiry();
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [session, updateSession]);

  async function signOut() {
    const signingOut = currentSession.current;
    if (!signingOut) {
      return;
    }
    await logout(signingOut.token);
    if (currentSession.current === signingOut) {
      updateSession(null);
    }
  }

  function retryRestore() {
    setRestoreStatus("loading");
    setRestoreAttempt((attempt) => attempt + 1);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        setSession: (next) => {
          storeCredential(next);
          updateSession(next);
        },
        signOut,
        restoreStatus,
        retryRestore,
        notice,
        registeredEmail,
        setRegisteredEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("AuthProvider is missing");
  }
  return auth;
}
