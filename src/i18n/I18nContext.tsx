import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Language } from '../types';
import { zhTW } from './zh-TW';
import { enUS } from './en-US';
import { LANG_STORAGE_KEY } from '../data/seedData';

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const DICTIONARIES: Record<Language, Record<string, string>> = {
  'zh-TW': zhTW,
  'en-US': enUS,
};

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'zh-TW' || saved === 'en-US') return saved;
    } catch {
      // ignore storage errors
    }
    return 'zh-TW';
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (next: Language) => {
    setLangState(next);
  };

  const value = useMemo<I18nContextValue>(() => {
    const dict = DICTIONARIES[lang];
    const t = (key: string, params?: Record<string, string | number>): string => {
      let text = dict[key] ?? DICTIONARIES['en-US'][key] ?? key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      return text;
    };
    return { lang, setLang, t };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
