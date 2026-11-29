// Sprache der Oberfläche. Die Texte im Code sind deutsch und dienen als
// Schlüssel. Für Englisch steht die Übersetzung in i18n-en.js.
// Fehlt eine Übersetzung, wird der deutsche Text angezeigt.

import { EN } from './i18n-en.js';

export const LANGS = { de: 'Deutsch', en: 'English' };

function detect() {
  try {
    const saved = localStorage.getItem('rt-lang');
    if (saved && LANGS[saved]) return saved;
  } catch { /* Speicher nicht verfügbar */ }
  return /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
}

export const lang = detect();
export const locale = lang === 'de' ? 'de-DE' : 'en-GB';
document.documentElement.lang = lang;

// t('Seit {n} Tagen auf Lager', { n: 12 })
export function t(key, vars) {
  let s = lang === 'de' ? key : (EN[key] ?? key);
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

export function setLang(l) {
  try { localStorage.setItem('rt-lang', l); } catch { /* egal */ }
  location.reload();
}
