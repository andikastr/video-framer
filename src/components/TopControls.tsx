'use client';

import { Moon, Sun } from 'lucide-react';
import { useLocale, useTheme } from '@/components/Providers';

export function TopControls({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale } = useLocale();

  return (
    <div className="flex items-center gap-2">
      <div
        className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs font-mono-code"
        role="group"
        aria-label="Language toggle"
      >
        <button
          type="button"
          onClick={() => setLocale('id')}
          className={`rounded-full px-2 py-1 transition-colors ${
            locale === 'id'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-semibold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          ID
        </button>
        <button
          type="button"
          onClick={() => setLocale('en')}
          className={`rounded-full px-2 py-1 transition-colors ${
            locale === 'en'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-semibold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          EN
        </button>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors ${
          compact ? 'p-2' : 'px-3 py-1.5 text-xs font-medium'
        }`}
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {!compact && <span className="hidden sm:inline">Light</span>}
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {!compact && <span className="hidden sm:inline">Dark</span>}
          </>
        )}
      </button>
    </div>
  );
}
