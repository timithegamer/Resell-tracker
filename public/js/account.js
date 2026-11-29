// Konto bzw. Daten: Passwort, Export, Sicherung, Sprache, App installieren.

import { STATUSES, costOf, extraOf, profitOf, fmtArticleNo, isSold } from './shared.js';
import { sb, state, haulById, isLocal, configured, switchMode } from './store.js';
import * as local from './local.js';
import { seedDemo } from './demo.js';
import { $, $$, esc, toast, download, today, confirmDialog, guard } from './ui.js';
import { t, lang, LANGS, setLang } from './i18n.js';
import { logout, refresh } from './app.js';

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });

export function renderAccount(main) {
  const u = state.user;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const counts = `<div><dt>${t('Artikel')}</dt><dd>${state.articles.length}</dd></div><div><dt>${t('Hauls')}</dt><dd>${state.hauls.length}</dd></div>`;
  main.innerHTML = `
  ${isLocal ? `<section class="panel">
    <h2>${t('Lokaler Modus')}</h2>
    <p>${t('Deine Daten liegen nur in diesem Browser auf diesem Gerät. Kein Konto, kein Server. Browserdaten löschen heißt: alles weg. Mach ab und zu eine Sicherung.')}</p>
    <dl class="info">${counts}</dl>
    <div class="row-actions">
      <button class="btn" id="export">${t('Alle Artikel als CSV (Excel)')}</button>
      <button class="btn" id="backup">${t('Sicherung herunterladen')}</button>
      <label class="btn">${t('Sicherung einspielen')}<input type="file" accept="application/json,.json" hidden id="restore"></label>
    </div>
    <div class="row-actions">
      <button class="btn ghost" id="demo">${t('Beispieldaten laden')}</button>
      <button class="btn danger ghost" id="wipe">${t('Alle lokalen Daten löschen')}</button>
      ${configured ? `<button class="btn ghost" id="to-cloud">${t('Zur Anmeldung (Cloud)')}</button>` : ''}
    </div>
    ${configured ? '' : `<p class="muted small">${t('Sync zwischen Handy und PC: kostenloses Supabase-Projekt verbinden. Anleitung in der README auf GitHub.')}</p>`}
  </section>` : `<section class="panel">
    <h2>${t('Dein Konto')}</h2>
    <dl class="info"><div><dt>${t('E-Mail')}</dt><dd>${esc(u.email)}</dd></div>${counts}</dl>
    <div class="row-actions">
      <button class="btn" id="export">${t('Alle Artikel als CSV (Excel)')}</button>
      <button class="btn ghost" id="logout">${t('Abmelden')}</button>
    </div>
  </section>`}
  <section class="panel">
    <h2>${t('Sprache')}</h2>
    <div class="row-actions">${Object.entries(LANGS).map(([k, v]) => `<button class="btn${k === lang ? ' primary' : ''}" data-lang="${k}">${v}</button>`).join('')}</div>
  </section>
  ${standalone ? '' : `<section class="panel">
    <h2>${t('Als App aufs Handy')}</h2>
    ${installPrompt ? `<button class="btn primary" id="install">${t('App installieren')}</button>` : ios
      ? `<ol class="steps">
          <li>${t('Diese Seite in <b>Safari</b> öffnen (nicht in Chrome oder dem Browser einer anderen App).')}</li>
          <li>${t('Auf <b>Teilen</b> tippen (Quadrat mit Pfeil nach oben, evtl. erst auf <b>⋯</b>).')}</li>
          <li>${t('<b>„Zum Home-Bildschirm“</b> wählen.')}</li>
          <li>${t('Falls ein Schalter <b>„Als Web-App öffnen“</b> da ist: <b>einschalten</b>. Sonst öffnet sich nur Safari mit Adressleiste.')}</li>
          <li>${isLocal ? t('<b>Hinzufügen</b> tippen. Achtung: Die App hat einen eigenen Speicher, Daten aus Safari sind dort nicht drin. Vorher Sicherung herunterladen und in der App einspielen.') : t('<b>Hinzufügen</b> tippen. In der App einmal neu anmelden, die App hat einen eigenen Speicher und kennt die Safari-Anmeldung nicht.')}</li>
        </ol>
        <p class="muted small">${t('Ein altes Symbol auf dem Home-Bildschirm, das noch mit Adressleiste aufgeht, bitte löschen und neu hinzufügen.')}</p>`
      : `<p>${t('Im Browser-Menü (⋮) auf <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b> tippen.')}</p>`}
    <p class="muted small">${t('Danach startet der Resell Tracker wie eine normale App, ohne Browserleiste.')}</p>
  </section>`}
  ${isLocal ? '' : `<section class="panel">
    <h2>${t('Passwort ändern')}</h2>
    <form class="form narrow" id="pw-form">
      <label>${t('Aktuelles Passwort')}<input name="current" type="password" autocomplete="current-password" required></label>
      <label>${t('Neues Passwort (min. 8 Zeichen)')}<input name="next" type="password" autocomplete="new-password" minlength="8" required></label>
      <p class="error" id="pw-error"></p>
      <button class="btn primary" type="submit">${t('Passwort ändern')}</button>
    </form>
  </section>`}
  <p class="muted small center">Resell Tracker · <a href="https://github.com/timithegamer/Resell-tracker" target="_blank" rel="noopener">${t('Open Source auf GitHub')}</a> · MIT</p>`;

  $('#export').addEventListener('click', exportCsv);
  $$('[data-lang]', main).forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $('#install')?.addEventListener('click', async () => {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    renderAccount(main);
  });

  if (isLocal) wireLocal(main);
  else wireCloud(main, u);
}

function wireCloud(main, u) {
  $('#logout').addEventListener('click', logout);
  $('#pw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const err = $('#pw-error');
    err.textContent = '';
    if (f.next.length < 8) { err.textContent = t('Neues Passwort braucht mindestens 8 Zeichen'); return; }
    const check = await sb.auth.signInWithPassword({ email: u.email, password: f.current });
    if (check.error) { err.textContent = t('Aktuelles Passwort ist falsch'); return; }
    const { error } = await sb.auth.updateUser({ password: f.next });
    if (error) { err.textContent = error.message; return; }
    e.target.reset();
    toast(t('Passwort geändert'));
  });
}

function wireLocal(main) {
  $('#backup').addEventListener('click', () => guard(async () => {
    const data = await local.exportBackup();
    download(`resell-backup-${today()}.json`, JSON.stringify(data), 'application/json');
  }));
  $('#restore').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const ok = await confirmDialog(t('Sicherung einspielen?'), t('Alle aktuellen Daten in diesem Browser werden durch die Sicherung ersetzt.'),
      [{ label: t('Abbrechen'), value: false }, { label: t('Einspielen'), value: true, kind: 'primary' }]);
    if (!ok) return;
    await guard(async () => {
      let json;
      try { json = JSON.parse(await file.text()); } catch { throw new Error(t('Das ist keine Sicherung vom Resell Tracker')); }
      await local.importBackup(json);
      await refresh();
      toast(t('Sicherung eingespielt'));
    });
  });
  $('#demo').addEventListener('click', async () => {
    const ok = !state.articles.length || await confirmDialog(t('Beispieldaten laden?'), t('Deine aktuellen lokalen Daten werden durch Beispieldaten ersetzt.'),
      [{ label: t('Abbrechen'), value: false }, { label: t('Ersetzen'), value: true, kind: 'danger' }]);
    if (!ok) return;
    await guard(async () => { await seedDemo(); await refresh(); toast(t('Beispieldaten geladen')); });
  });
  $('#wipe').addEventListener('click', async () => {
    const ok = await confirmDialog(t('Alles löschen?'), t('Alle Artikel, Hauls, Nebenkosten und Fotos in diesem Browser werden endgültig gelöscht.'),
      [{ label: t('Abbrechen'), value: false }, { label: t('Endgültig löschen'), value: true, kind: 'danger' }]);
    if (!ok) return;
    await guard(async () => { await local.reset(); await refresh(); toast(t('Gelöscht')); });
  });
  $('#to-cloud')?.addEventListener('click', () => switchMode('cloud'));
}

// Deutsche Excel-Versionen erwarten Semikolon und Dezimalkomma, englische Komma und Punkt.
const SEP = lang === 'de' ? ';' : ',';

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // Formel-Injection in Excel verhindern
  return new RegExp(`[${SEP}"\\n\\r]`).test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
const csvMoney = (c) => {
  if (c === null || c === undefined) return '';
  const s = (c / 100).toFixed(2);
  return lang === 'de' ? s.replace('.', ',') : s;
};

function exportCsv() {
  const head = ['Nr', 'Titel', 'Kategorie', 'Marke', 'Größe', 'Farbe', 'Zustand', 'Lagerort', 'Haul', 'Einkaufsdatum', 'Einkaufspreis',
    'Versand Einkauf', 'Zusatzkosten', 'Zusatzkosten Details', 'Kosten gesamt', 'Status', 'Online auf', 'Angebotspreis', 'Verkaufspreis', 'Verkaufsdatum', 'Plattform',
    'Gebühren', 'Versand Verkauf', 'Gewinn', 'Käufer', 'Versendet am', 'Sendungsnummer', 'Angekommen am', 'Notizen'].map((h) => t(h));
  const rows = [...state.articles].sort((a, b) => a.article_no - b.article_no).map((a) => [
    fmtArticleNo(a.article_no), a.title, t(a.category), a.brand, a.size, a.color, a.condition && t(a.condition), a.location,
    a.haul_id ? haulById(a.haul_id)?.name : '', a.purchase_date || '', csvMoney(a.purchase_price), csvMoney(a.shipping_in),
    csvMoney(extraOf(a)), (a.extra_costs || []).map((x) => `${csvMoney(x.amount)} € ${x.note}`.trim()).join(' | '), csvMoney(costOf(a)), STATUSES[a.status], (a.listings || []).join(', '), csvMoney(a.listed_price), csvMoney(a.sale_price),
    a.sale_date || '', a.sale_platform && t(a.sale_platform), csvMoney(isSold(a) ? a.sale_fees : null),
    csvMoney(isSold(a) ? a.shipping_out : null), csvMoney(profitOf(a)), a.buyer, a.shipped_at || '', a.tracking_number, a.completed_at || '', a.notes,
  ].map(csvCell).join(SEP));
  download(`resell-export-${today()}.csv`, '﻿' + [head.join(SEP), ...rows].join('\r\n'), 'text/csv;charset=utf-8');
}
