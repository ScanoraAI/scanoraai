/**
 * GoogleTranslate — language switcher using googtrans cookie + reload.
 *
 * The GT script and hidden widget mount point live in index.html so they
 * initialise before React hydrates. This component only handles:
 *  1. Reading the current language from the googtrans cookie.
 *  2. Setting the cookie and reloading when the user picks a language.
 *  3. Rendering the styled dropdown UI.
 */

import { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'en',    label: 'English' },
  { code: 'zh-CN', label: '中文 (简体)' },
  { code: 'zh-TW', label: '中文 (繁體)' },
  { code: 'es',    label: 'Español' },
  { code: 'hi',    label: 'हिन्दी' },
  { code: 'ar',    label: 'العربية' },
  { code: 'pt',    label: 'Português' },
  { code: 'bn',    label: 'বাংলা' },
  { code: 'ru',    label: 'Русский' },
  { code: 'ja',    label: '日本語' },
  { code: 'pa',    label: 'ਪੰਜਾਬੀ' },
  { code: 'de',    label: 'Deutsch' },
  { code: 'ko',    label: '한국어' },
  { code: 'fr',    label: 'Français' },
  { code: 'tr',    label: 'Türkçe' },
  { code: 'vi',    label: 'Tiếng Việt' },
  { code: 'it',    label: 'Italiano' },
  { code: 'fa',    label: 'فارسی' },
  { code: 'pl',    label: 'Polski' },
  { code: 'uk',    label: 'Українська' },
  { code: 'ms',    label: 'Bahasa Melayu' },
  { code: 'id',    label: 'Bahasa Indonesia' },
  { code: 'nl',    label: 'Nederlands' },
  { code: 'ro',    label: 'Română' },
  { code: 'th',    label: 'ภาษาไทย' },
  { code: 'el',    label: 'Ελληνικά' },
  { code: 'cs',    label: 'Čeština' },
  { code: 'hu',    label: 'Magyar' },
  { code: 'sv',    label: 'Svenska' },
  { code: 'da',    label: 'Dansk' },
  { code: 'fi',    label: 'Suomi' },
  { code: 'no',    label: 'Norsk' },
  { code: 'sk',    label: 'Slovenčina' },
  { code: 'bg',    label: 'Български' },
  { code: 'hr',    label: 'Hrvatski' },
  { code: 'lt',    label: 'Lietuvių' },
  { code: 'lv',    label: 'Latviešu' },
  { code: 'et',    label: 'Eesti' },
  { code: 'sl',    label: 'Slovenščina' },
  { code: 'sr',    label: 'Српски' },
  { code: 'he',    label: 'עברית' },
  { code: 'sw',    label: 'Kiswahili' },
  { code: 'af',    label: 'Afrikaans' },
  { code: 'am',    label: 'አማርኛ' },
  { code: 'az',    label: 'Azərbaycan' },
  { code: 'be',    label: 'Беларуская' },
  { code: 'ca',    label: 'Català' },
  { code: 'gu',    label: 'ગુજરાતી' },
  { code: 'ka',    label: 'ქართული' },
  { code: 'kk',    label: 'Қазақша' },
  { code: 'km',    label: 'ខ្មែរ' },
  { code: 'kn',    label: 'ಕನ್ನಡ' },
  { code: 'lo',    label: 'ລາວ' },
  { code: 'mk',    label: 'Македонски' },
  { code: 'ml',    label: 'മലയാളം' },
  { code: 'mn',    label: 'Монгол' },
  { code: 'mr',    label: 'मराठी' },
  { code: 'my',    label: 'မြန်မာ' },
  { code: 'ne',    label: 'नेपाली' },
  { code: 'si',    label: 'සිංහල' },
  { code: 'sq',    label: 'Shqip' },
  { code: 'ta',    label: 'தமிழ்' },
  { code: 'te',    label: 'తెలుగు' },
  { code: 'tl',    label: 'Filipino' },
  { code: 'ur',    label: 'اردو' },
  { code: 'uz',    label: "O'zbek" },
  { code: 'zu',    label: 'isiZulu' },
];

/** Read the active language from the googtrans cookie */
function getActiveLang(): string {
  try {
    const m = document.cookie.match(/googtrans=\/[^/]+\/([^;]+)/);
    return m ? decodeURIComponent(m[1]!) : 'en';
  } catch {
    return 'en';
  }
}

/** Nuke every possible variant of the googtrans cookie */
function clearLangCookie() {
  const host = window.location.hostname;
  const exp  = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
  // All domain variants GT might have written
  const domains = ['', host, `.${host}`];
  for (const d of domains) {
    const domainPart = d ? `; domain=${d}` : '';
    document.cookie = `googtrans=; path=/${domainPart}; ${exp}`;
    document.cookie = `googtrans=; path=/${domainPart}; ${exp}; SameSite=None; Secure`;
  }
}

/** Write googtrans cookie — always clears first to avoid stale values */
function setLangCookie(langCode: string) {
  clearLangCookie();
  const host = window.location.hostname;
  const val  = `/en/${langCode}`;
  // Write to all variants so GT picks it up regardless of how it reads it
  document.cookie = `googtrans=${val}; path=/`;
  document.cookie = `googtrans=${val}; path=/; domain=${host}`;
  document.cookie = `googtrans=${val}; path=/; domain=.${host}`;
}

export default function GoogleTranslate() {
  const [open, setOpen]               = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [search, setSearch]           = useState('');
  const dropdownRef                   = useRef<HTMLDivElement>(null);
  const searchRef                     = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const lang = getActiveLang();
    setCurrentLang(lang);

    // If a non-English language is active, ensure the html element reflects it
    // so there's no mismatch between the cookie state and the DOM.
    // We do NOT set dir/lang here — GT handles that after it loads.

    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // If a language is active (cookie set), poll until GT is ready then
  // force it to re-translate the fully-rendered React DOM.
  useEffect(() => {
    const lang = getActiveLang();
    if (lang === 'en') return;

    let attempts = 0;
    const MAX = 30; // 15 seconds max
    const iv = setInterval(() => {
      attempts++;
      const select = document.querySelector<HTMLSelectElement>('.goog-te-combo');
      if (select) {
        clearInterval(iv);
        // Set the select value and fire change to re-trigger translation
        select.value = lang;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (attempts >= MAX) {
        clearInterval(iv);
      }
    }, 500);

    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
  }, [open]);

  function handleSelect(langCode: string) {
    setOpen(false);
    setSearch('');
    if (langCode === currentLang) return;
    // Always clear first — prevents stale cookie from a previous language
    // persisting when switching between two non-English languages
    clearLangCookie();
    if (langCode !== 'en') {
      setLangCookie(langCode);
    }
    window.location.reload();
  }

  const currentLabel = LANGUAGES.find(l => l.code === currentLang)?.label ?? 'English';
  const filtered = search.trim()
    ? LANGUAGES.filter(l =>
        l.label.toLowerCase().includes(search.toLowerCase()) ||
        l.code.toLowerCase().includes(search.toLowerCase())
      )
    : LANGUAGES;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => { setOpen(v => !v); setSearch(''); }}
        aria-label={`Translate site — current language: ${currentLabel}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        style={{
          border: '1px solid rgba(99,102,241,0.22)',
          background: open ? 'rgba(99,102,241,0.14)' : 'rgba(255,255,255,0.04)',
        }}
      >
        <Globe size={14} className={open ? 'text-indigo-400' : ''} />
        <span
          className="text-[11px] font-semibold hidden lg:inline max-w-[72px] truncate"
          style={{ color: open ? '#a5b4fc' : undefined }}
        >
          {currentLang === 'en' ? 'Translate' : currentLabel}
        </span>
        <ChevronDown
          size={11}
          className="hidden lg:block transition-transform duration-200"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            color: open ? '#a5b4fc' : undefined,
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 mt-2 w-56 rounded-2xl overflow-hidden shadow-2xl z-[9999]"
          style={{
            background: '#13152a',
            border: '1px solid rgba(99,102,241,0.25)',
            boxShadow: '0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.1)',
          }}
        >
          <div className="p-2 border-b" style={{ borderColor: 'rgba(99,102,241,0.15)' }}>
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search language…"
              aria-label="Search languages"
              className="w-full px-3 py-1.5 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}
            />
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: '260px' }}>
            {filtered.length === 0 && (
              <p className="text-center text-xs text-slate-500 py-4">No languages found</p>
            )}
            {filtered.map(lang => {
              const isActive = lang.code === currentLang;
              return (
                <button
                  key={lang.code}
                  role="option"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleSelect(lang.code)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors duration-100 focus:outline-none focus-visible:bg-indigo-900/40"
                  style={{
                    color: isActive ? '#a5b4fc' : '#cbd5e1',
                    background: isActive ? 'rgba(99,102,241,0.12)' : 'transparent',
                  }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <span>{lang.label}</span>
                  {isActive && <Check size={12} className="text-indigo-400 flex-shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="px-3 py-2 border-t flex items-center gap-1.5" style={{ borderColor: 'rgba(99,102,241,0.15)' }}>
            <Globe size={10} className="text-slate-600" />
            <span className="text-[10px] text-slate-600">Powered by Google Translate</span>
          </div>
        </div>
      )}
    </div>
  );
}
