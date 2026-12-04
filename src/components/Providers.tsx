'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Locale, MESSAGES, Messages } from '@/lib/i18n';

export type Theme = 'dark' | 'light';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
  t: Messages;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const savedTheme = localStorage.getItem('vf-theme-v2');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setTheme(savedTheme);
          document.documentElement.setAttribute('data-theme', savedTheme);
          document.documentElement.classList.toggle('dark', savedTheme === 'dark');
        } else {
          document.documentElement.setAttribute('data-theme', 'light');
          document.documentElement.classList.remove('dark');
        }

        const savedLocale = localStorage.getItem('vf-locale-v2');
        if (savedLocale === 'id' || savedLocale === 'en') {
          setLocaleState(savedLocale);
          document.documentElement.lang = savedLocale;
        } else {
          document.documentElement.lang = 'en';
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('vf-theme-v2', next);
      } catch {
        // Ignore
      }
      document.documentElement.setAttribute('data-theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem('vf-locale-v2', next);
    } catch {
      // Ignore
    }
    document.documentElement.lang = next;
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'id' ? 'en' : 'id');
  }, [locale, setLocale]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <LocaleContext.Provider
        value={{ locale, setLocale, toggleLocale, t: MESSAGES[locale] }}
      >
        {children}
      </LocaleContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within AppProviders');
  return ctx;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within AppProviders');
  return ctx;
}
