// Kleine Helfer für Oberfläche, Formatierung und Dialoge.

import { STATUSES } from './shared.js';
import { t, lang, locale } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `show ${kind}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = ''; }, kind === 'err' ? 5000 : 3200);
}

// "12,50" / "12.50" / "1.250,00 €" / "1,250.00" -> Cent. Leer -> null.
// Kommen Punkt und Komma vor, ist das letzte das Dezimalzeichen. Kommt nur
// eins vor, gefolgt von genau drei Ziffern, entscheidet die Sprache
// ("1.250" ist auf Deutsch 1250, "1,250" auf Englisch).
export function parseMoney(v, label = t('Betrag')) {
  let s = String(v ?? '').replace(/[\s€]/g, '');
  if (!s) return null;
  const lc = s.lastIndexOf(',');
  const ld = s.lastIndexOf('.');
  let dec = null;
  if (lc >= 0 && ld >= 0) dec = lc > ld ? ',' : '.';
  else if (lc >= 0 || ld >= 0) {
    const sep = lc >= 0 ? ',' : '.';
    const parts = s.split(sep);
    const thousands = lang === 'de' ? '.' : ',';
    dec = parts.length > 2 || (parts[1].length === 3 && sep === thousands) ? null : sep;
  }
  s = s.replace(dec === ',' ? /\./g : dec === '.' ? /,/g : /[.,]/g, '');
  if (dec) s = s.replace(dec, '.');
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new Error(t('{label}: "{v}" ist kein gültiger Betrag', { label, v }));
  if (n > 100000) throw new Error(t('{label}: maximal 100.000 €', { label }));
  return Math.round(n * 100);
}
export const moneyValue = (c) => {
  if (c === null || c === undefined) return '';
  const s = (c / 100).toFixed(2);
  return lang === 'de' ? s.replace('.', ',') : s;
};
export const MONEY_PH = lang === 'de' ? '0,00' : '0.00';

export function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const dateFmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: lang === 'de' ? '2-digit' : 'short', year: 'numeric', timeZone: 'UTC' });
export const fmtDate = (d) => (d ? dateFmt.format(new Date(d.slice(0, 10) + 'T00:00:00Z')) : '');

export const options = (list, selected, empty) =>
  (empty !== undefined ? `<option value="">${esc(empty)}</option>` : '') +
  list.map((v) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(t(v))}</option>`).join('');

export const statusOptions = (selected) =>
  Object.entries(STATUSES).map(([k, v]) => `<option value="${k}"${k === selected ? ' selected' : ''}>${v}</option>`).join('');

export function profitClass(c) {
  if (c === null || c === undefined) return '';
  return c > 0 ? 'pos' : c < 0 ? 'neg' : '';
}

// Verkleinert ein Foto im Browser, bevor es hochgeladen wird.
export async function resizeImage(file, max) {
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) throw new Error(t('Bitte eine Bilddatei auswählen'));
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(t('Bild konnte nicht gelesen werden. HEIC-Fotos bitte als JPG exportieren.')));
      i.src = url;
    });
    return await drawScaled(img, max);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function drawScaled(img, max) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

export async function copyText(text, msg = t('Kopiert')) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast(msg);
}

export function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------- Modal

export function openModal(html, { wide = false } = {}) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="backdrop"><div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  document.body.classList.add('modal-open');
  const backdrop = $('.backdrop', root);
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
  $$('[data-close]', root).forEach((b) => b.addEventListener('click', closeModal));
  const first = $('input:not([type=hidden]):not([type=file]):not([disabled]), select, textarea:not([readonly])', root);
  if (first && window.matchMedia('(pointer: fine)').matches) setTimeout(() => first.focus(), 30);
  return $('.modal', root);
}

export function closeModal() {
  $('#modal-root').innerHTML = '';
  document.body.classList.remove('modal-open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#modal-root').innerHTML) closeModal();
});

export function modalHead(title, sub = '') {
  return `<div class="modal-head"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>
    <button class="icon-btn" data-close aria-label="${t('Schließen')}">✕</button></div>`;
}

export function confirmDialog(title, text, buttons) {
  return new Promise((resolve) => {
    const m = openModal(`${modalHead(esc(title))}<div class="modal-body"><p>${text}</p></div>
      <div class="modal-foot">${buttons.map((b, i) => `<button class="btn ${b.kind || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div>`);
    $$('[data-i]', m).forEach((b) => b.addEventListener('click', () => { closeModal(); resolve(buttons[b.dataset.i].value); }));
    $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => resolve(null)));
  });
}

// Führt eine Aktion aus und zeigt Fehler als Toast.
export async function guard(fn) {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    toast(e.message || t('Da ist was schiefgegangen'), 'err');
    return undefined;
  }
}
