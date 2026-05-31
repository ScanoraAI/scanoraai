/**
 * ThemeToggle
 * ───────────
 * A sun/moon icon button that toggles between dark (default) and light mode.
 *
 * Persistence: localStorage key "scanora.theme" — survives page reloads.
 * Mechanism:   Sets data-theme="light" | "dark" on <html>. CSS vars in
 *              globals.css handle the colour flip for shadcn-based components.
 *              Inline-styled sections remain dark (they don't read CSS vars).
 *
 * Usage: drop anywhere in the header or nav.
 *   <ThemeToggle />
 *
 * The component is intentionally tiny — no context, no provider needed.
 * It reads/writes the DOM attribute directly so it works even if React
 * hasn't hydrated yet (the inline script in index.html can pre-apply the
 * stored preference before first paint — see the comment in index.html).
 */
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';

const STORAGE_KEY = 'scanora.theme';

function getStoredTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch { /* ignore */ }
  return 'dark';
}

function applyTheme(theme: 'dark' | 'light') {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* ignore */ }
}

export function useTheme(): { theme: 'dark' | 'light'; toggle: () => void } {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getStoredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function toggle() {
    setTheme(t => {
      const next = t === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      return next;
    });
  }

  return { theme, toggle };
}

interface Props {
  /** Extra class names for positioning */
  className?: string;
}

export default function ThemeToggle({ className = '' }: Props) {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  return (
    <motion.button
      onClick={toggle}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`relative flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${className}`}
      style={{
        width: 34,
        height: 34,
        background: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(245,158,11,0.12)',
        border: `1px solid ${isDark ? 'rgba(99,102,241,0.25)' : 'rgba(245,158,11,0.3)'}`,
        color: isDark ? '#818cf8' : '#f59e0b',
        cursor: 'pointer',
      }}
    >
      <motion.span
        key={isDark ? 'moon' : 'sun'}
        initial={{ opacity: 0, rotate: -30, scale: 0.7 }}
        animate={{ opacity: 1, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, rotate: 30, scale: 0.7 }}
        transition={{ duration: 0.2 }}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {isDark ? <Moon size={15} /> : <Sun size={15} />}
      </motion.span>
    </motion.button>
  );
}
