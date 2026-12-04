"use client";

import * as React from "react";
import { LANGUAGES, normalizeLang, t as translate, type Lang } from "@/lib/i18n";

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const LanguageContext = React.createContext<Ctx | null>(null);

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang?: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = React.useState<Lang>(normalizeLang(initialLang));

  React.useEffect(() => {
    const stored = localStorage.getItem("zhana-lang");
    if (stored) setLangState(normalizeLang(stored));
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = React.useCallback((next: Lang) => {
    const n = normalizeLang(next);
    setLangState(n);
    try {
      localStorage.setItem("zhana-lang", n);
    } catch {}
  }, []);

  const value = React.useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
    }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}

export { LANGUAGES };
export type { Lang };
