import React, { createContext, useContext, useEffect, useState } from "react";
import { LOCALE_COOKIE_NAME, STORAGE_KEYS } from "../constants";
import { en } from "./en";
import { vi } from "./vi";
import type { Locale, TranslationDictionary } from "./types";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: TranslationDictionary;
}

const DICTIONARIES: Record<Locale, TranslationDictionary> = { en, vi };
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? "en");

  useEffect(() => {
    if (initialLocale) {
      setLocaleState(initialLocale);
      document.documentElement.lang = initialLocale;
      return;
    }
    const saved = localStorage.getItem(STORAGE_KEYS.LOCALE);
    if (saved === "vi" || saved === "en") {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, [initialLocale]);

  function setLocale(next: Locale) {
    setLocaleState(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.LOCALE, next);
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
    }
  }

  function toggleLocale() {
    setLocale(locale === "en" ? "vi" : "en");
  }

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        t: DICTIONARIES[locale],
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
