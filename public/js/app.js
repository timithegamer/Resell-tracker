// Einstieg: Anmeldung, Grundgerüst und Navigation.

import { sb, configured, isLocal, switchMode, state, loadAll } from './store.js';
import * as local from './local.js';
import { seedDemo } from './demo.js';
import { $, $$, toast, openModal, closeModal, modalHead, guard } from './ui.js';
import { t, lang, LANGS, setLang } from './i18n.js';
import { renderInventory } from './inventory.js';
import { renderHauls, haulForm, haulDetail } from './haul.js';
import { renderStats } from './stats.js';
import { renderAccount } from './account.js';
import { articleDetail, articleForm } from './article.js';

const app = $('#app');

const VIEWS = {
  inventar: { label: t('Inventar'), render: renderInventory },
  hauls: { label: t('Hauls'), render: renderHauls },
  auswertung: { label: t('Auswertung'), render: renderStats },
  konto: { label: isLocal ? t('Daten') : t('Konto'), render: renderAccount },
};

let view = 'inventar';
let pendingHash = location.hash; // z. B. #/a/12 aus einem QR-Code, auch über den Login hinweg

const langSwitch = () => `<div class="lang-switch">${Object.entries(LANGS).map(([k, v]) =>
  `<button class="linkish${k === lang ? ' active' : ''}" data-lang="${k}" type="button">${v}</button>`).join(' · ')}</div>`;
const wireLang = (root) => $$('[data-lang]', root).forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

// ================================================================ Start

async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  if (isLocal) {
    state.user = { id: 'local', email: null };
    const known = await local.exists().catch(() => false);
    if (!known) { renderWelcome(); return; }
    await start();
    return;
  }

  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') setTimeout(newPasswordDialog, 0);
    if (event === 'SIGNED_OUT') { state.user = null; renderAuth(); }
    if (session?.user) state.user = session.user;
  });

  const { data } = await sb.auth.getSession();
  if (data.session) {
    state.user = data.session.user;
    await start();
  } else {
    renderAuth();
  }
}

async function start() {
  app.innerHTML = `<p class="boot">${t('Lädt deine Daten …')}</p>`;
  const ok = await guard(async () => { await loadAll(); return true; });
  if (!ok) {
    app.innerHTML = isLocal
      ? `<div class="auth"><div class="auth-card"><h2>${t('Laden fehlgeschlagen')}</h2>
        <p class="muted">${t('Der lokale Speicher des Browsers ist nicht erreichbar. Im privaten Modus geht das oft nicht.')}</p>
        <button class="btn primary" id="retry">${t('Nochmal versuchen')}</button></div></div>`
      : `<div class="auth"><div class="auth-card"><h2>${t('Laden fehlgeschlagen')}</h2>
        <p class="muted">${t('Keine Verbindung zu Supabase. Wenn das Projekt länger nicht benutzt wurde, ist es eventuell pausiert: im Supabase-Dashboard auf „Restore project“ tippen.')}</p>
        <button class="btn primary" id="retry">${t('Nochmal versuchen')}</button></div></div>`;
    $('#retry').addEventListener('click', start);
    return;
  }
  renderShell();
  handleHash(pendingHash);
  pendingHash = '';
}

// ================================================================ Lokaler Modus: erster Start

function renderWelcome() {
  app.innerHTML = `
  <div class="auth">
    <div class="auth-card">
      <div class="auth-brand"><img src="icon.svg" alt=""><h1>Resell Tracker</h1></div>
      <p class="muted">${t('Einkauf, Verkauf und Gewinn deiner Resells an einem Ort.')}</p>
      <p>${t('Ohne Konto: Deine Daten bleiben nur in diesem Browser auf diesem Gerät. Für Sync zwischen Geräten lässt sich später Supabase verbinden (siehe README).')}</p>
      <button class="btn primary block" id="w-demo">${t('Mit Beispieldaten ausprobieren')}</button>
      <button class="btn block" id="w-empty">${t('Leer starten')}</button>
      ${configured ? `<button class="linkish" id="w-cloud" type="button">${t('Zurück zur Anmeldung')}</button>` : ''}
      ${langSwitch()}
    </div>
  </div>`;
  wireLang(app);
  $('#w-demo').addEventListener('click', async () => {
    await guard(async () => { await seedDemo(); await start(); toast(t('Beispieldaten geladen. Löschen kannst du sie unter „Daten“.')); });
  });
  $('#w-empty').addEventListener('click', async () => {
    await guard(async () => { await local.reset(); await start(); });
  });
  $('#w-cloud')?.addEventListener('click', () => switchMode('cloud'));
}

// ================================================================ Anmeldung

function renderAuth() {
  closeModal();
  app.innerHTML = `
  <div class="auth">
    <div class="auth-card">
      <div class="auth-brand"><img src="icon.svg" alt=""><h1>Resell Tracker</h1></div>
      <p class="muted">${t('Einkauf, Verkauf und Gewinn deiner Resells an einem Ort.')}</p>
      <form id="auth-form" novalidate>
        <label>${t('E-Mail')}<input name="email" type="email" autocomplete="username" required></label>
        <label>${t('Passwort')}<input name="password" type="password" autocomplete="current-password" required></label>
        <p class="error" id="auth-error"></p>
        <button class="btn primary block" type="submit">${t('Anmelden')}</button>
        <button class="linkish" type="button" id="forgot">${t('Passwort vergessen?')}</button>
      </form>
      <div class="auth-alt">
        <button class="btn block" type="button" id="try-local">${t('Ohne Konto ausprobieren')}</button>
        <p class="muted small">${t('Daten bleiben dann nur in diesem Browser.')}</p>
      </div>
      ${langSwitch()}
    </div>
  </div>`;
  wireLang(app);
  $('#try-local').addEventListener('click', () => switchMode('local'));
  $('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const err = $('#auth-error');
    const btn = $('button[type=submit]', e.target);
    err.textContent = '';
    btn.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
    if (error) {
      err.textContent = /Invalid login/i.test(error.message) ? t('E-Mail oder Passwort falsch')
        : /Invalid path|Failed to fetch|Load failed|NetworkError/i.test(error.message)
          ? t('Keine Verbindung zu Supabase. Stimmt SUPABASE_URL bei Netlify? Richtig ist nur https://xxxx.supabase.co ohne Zusatz.')
          : error.message;
      btn.disabled = false;
      return;
    }
    state.user = data.user;
    await start();
  });
  $('#forgot').addEventListener('click', async () => {
    const email = $('[name=email]').value.trim();
    const err = $('#auth-error');
    if (!email) { err.textContent = t('Trag oben deine E-Mail ein, dann nochmal tippen.'); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    err.textContent = '';
    if (error) toast(error.message, 'err');
    else toast(t('Falls es das Konto gibt, ist jetzt eine E-Mail mit Link unterwegs.'));
  });
}

function newPasswordDialog() {
  const m = openModal(`${modalHead(t('Neues Passwort festlegen'))}
    <form class="modal-body form" id="np-form">
      <label>${t('Neues Passwort (min. 8 Zeichen)')}<input name="pw" type="password" autocomplete="new-password" minlength="8" required></label>
      <p class="error" id="np-error"></p>
      <button class="btn primary" type="submit">${t('Speichern')}</button>
    </form>`);
  $('#np-form', m).addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = e.target.pw.value;
    if (pw.length < 8) { $('#np-error', m).textContent = t('Mindestens 8 Zeichen'); return; }
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) { $('#np-error', m).textContent = error.message; return; }
    closeModal();
    toast(t('Passwort geändert'));
  });
}

// ================================================================ Gerüst & Navigation

function renderShell() {
  app.innerHTML = `
  <header class="topbar">
    <div class="brand"><img src="icon.svg" alt=""><span>Resell Tracker</span>${isLocal ? `<a class="mode-chip" href="#/konto" title="${t('Daten bleiben nur in diesem Browser')}">${t('Lokal')}</a>` : ''}</div>
    <nav class="tabs" aria-label="${t('Bereiche')}">
      ${Object.entries(VIEWS).map(([k, v]) => `<a href="#/${k}" data-view="${k}">${v.label}</a>`).join('')}
    </nav>
    <div class="actions">
      <button class="btn" id="add-article">${t('+ Artikel')}</button>
      <button class="btn primary" id="add-haul">${t('+ Haul hinzufügen')}</button>
    </div>
  </header>
  <main id="main"></main>`;
  $('#add-article').addEventListener('click', () => articleForm());
  $('#add-haul').addEventListener('click', () => haulForm());
  renderView();
}

export function renderView() {
  const main = $('#main');
  if (!main) return;
  $$('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  VIEWS[view].render(main);
}

// Lädt alle Daten neu und zeichnet die aktuelle Ansicht.
export async function refresh() {
  await loadAll();
  renderView();
}

function handleHash(hash) {
  const [, kind, id] = (hash || '').match(/^#\/([a-z]+)(?:\/(\d+))?/) || [];
  if (kind === 'a' && id) {
    history.replaceState(null, '', '#/inventar');
    view = 'inventar';
    renderView();
    articleDetail(Number(id));
    return;
  }
  if (kind === 'h' && id) {
    history.replaceState(null, '', '#/hauls');
    view = 'hauls';
    renderView();
    haulDetail(Number(id));
    return;
  }
  const next = VIEWS[kind] ? kind : 'inventar';
  if (next !== view || !$('#main')?.children.length) {
    view = next;
    renderView();
  }
}

window.addEventListener('hashchange', () => {
  if (!state.user || !$('#main')) { pendingHash = location.hash; return; }
  closeModal();
  handleHash(location.hash);
});

export async function logout() {
  await sb.auth.signOut();
  state.user = null;
  state.articles = [];
  state.hauls = [];
  state.expenses = [];
  history.replaceState(null, '', '#/inventar');
  renderAuth();
}

boot();
