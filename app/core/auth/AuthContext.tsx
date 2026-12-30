import React, { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../api/domainApis";
import { STORAGE_KEYS, SUBDOMAINS } from "../constants";
import type { UserInfo } from "../schemas";
import { detectBrowserHostMode } from "../tenant/tenantHost";

interface AuthContextValue {
  token: string | null;
  user: UserInfo | null;
  loading: boolean;
  login: (email: string, password: string, realm?: "platform" | "tenant") => Promise<UserInfo>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readInitialToken(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  if (hash.startsWith(SUBDOMAINS.HANDOFF_PREFIX)) {
    const raw = decodeURIComponent(hash.slice(SUBDOMAINS.HANDOFF_PREFIX.length));
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (raw) {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, raw);
      return raw;
    }
  }
  return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initial = readInitialToken();
    if (!initial) {
      setLoading(false);
      return;
    }
    setToken(initial);
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    authApi
      .me(token)
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function login(
    email: string,
    password: string,
    realm?: "platform" | "tenant"
  ): Promise<UserInfo> {
    const mode = detectBrowserHostMode();
    const resolvedRealm =
      realm ??
      (mode.kind === "platform" ? "platform" : mode.kind === "company" ? "tenant" : undefined);
    const res = await authApi.login(email, password, resolvedRealm);
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
