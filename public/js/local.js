// Lokaler Modus: alle Daten bleiben im Browser (IndexedDB), kein Konto,
// kein Server. Bildet dieselben Regeln nach wie supabase/schema.sql:
// fortlaufende Artikelnummer, Kostenverteilung im Haul, Pflicht-Verkaufspreis.

import { allocateHaul, SOLD_STATUSES } from './shared.js';
import { t } from './i18n.js';

const DB_NAME = 'resell-tracker-local';
const KEY = 'db';

let idb = null;
let db = null; // { articles, hauls, expenses, next: { article, haul, expense, no } }

function openIdb() {
  if (idb) return idb;
  idb = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('kv');
      req.result.createObjectStore('images');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error(t('Lokaler Speicher nicht verfügbar (privater Modus?)')));
  });
  return idb;
}

async function tx(store, mode, fn) {
  const d = await openIdb();
  return new Promise((resolve, reject) => {
    const tr = d.transaction(store, mode);
    const req = fn(tr.objectStore(store));
    tr.oncomplete = () => resolve(req?.result);
    tr.onerror = () => reject(tr.error || new Error(t('Speichern fehlgeschlagen')));
    tr.onabort = () => reject(tr.error || new Error(t('Speichern fehlgeschlagen')));
  });
}

const empty = () => ({ articles: [], hauls: [], expenses: [], next: { article: 1, haul: 1, expense: 1, no: 1 } });
const clone = (x) => structuredClone(x);
const now = () => new Date().toISOString();

async function ensure() {
  if (!db) db = (await tx('kv', 'readonly', (s) => s.get(KEY))) || null;
  return db;
}

async function save() {
  await tx('kv', 'readwrite', (s) => s.put(db, KEY));
}

// true, wenn schon einmal etwas angelegt wurde (auch wenn inzwischen leer).
export async function exists() {
  return Boolean(await ensure());
}

export async function reset() {
  db = empty();
  await tx('images', 'readwrite', (s) => s.clear());
  await save();
}

export async function loadAll() {
  if (!(await ensure())) { db = empty(); await save(); }
  return clone({ articles: db.articles, hauls: db.hauls, expenses: db.expenses });
}

// ---------------------------------------------------------------- Regeln

function check(a) {
  if (!a.title || a.title.length > 160) throw new Error(t('Bitte einen Titel eingeben'));
  if (SOLD_STATUSES.includes(a.status) && !Number.isInteger(a.sale_price)) throw new Error(t('Verkaufte Artikel brauchen einen Verkaufspreis'));
  if ((a.images || []).length > 12) throw new Error(t('Maximal {max} Fotos, {n} ignoriert', { max: 12, n: a.images.length - 12 }));
}

function reallocate(haulId) {
  const h = db.hauls.find((x) => x.id === haulId);
  if (!h) return;
  const items = db.articles.filter((a) => a.haul_id === haulId).sort((a, b) => a.article_no - b.article_no);
  if (!items.length) return;
  const alloc = allocateHaul(h, items.map((a) => ({ input: a.purchase_input })));
  items.forEach((a, i) => {
    a.purchase_price = alloc.items[i].purchase_price;
    a.shipping_in = alloc.items[i].shipping_in;
  });
}

const ARTICLE_DEFAULTS = {
  haul_id: null, title: '', category: 'Sonstiges', brand: '', size: '', color: '', condition: '', notes: '', location: '',
  purchase_input: null, purchase_price: 0, shipping_in: 0, purchase_date: null, status: 'lager', listed_price: null,
  listings: [], sale_price: null, sale_date: null, sale_platform: '', sale_fees: 0, shipping_out: 0, images: [],
  extra_costs: [], buyer: '', tracking_number: '', shipped_at: null, completed_at: null,
};

function insertArticle(body) {
  const a = { ...clone(ARTICLE_DEFAULTS), ...clone(body) };
  for (const k of Object.keys(a)) if (a[k] === undefined) a[k] = ARTICLE_DEFAULTS[k];
  check(a);
  a.id = db.next.article++;
  a.article_no = db.next.no++;
  a.user_id = 'local';
  a.created_at = now();
  a.updated_at = a.created_at;
  if (a.haul_id === null) a.purchase_price = a.purchase_input ?? 0;
  db.articles.push(a);
  return a;
}

// ---------------------------------------------------------------- Artikel

export async function createArticle(body) {
  await ensure();
  const a = insertArticle(body);
  if (a.haul_id !== null) reallocate(a.haul_id);
  await save();
  return clone(a);
}

export async function updateArticle(id, body) {
  await ensure();
  const old = db.articles.find((a) => a.id === id);
  if (!old) throw new Error(t('Artikel nicht gefunden'));
  const next = { ...old, ...clone(body), id: old.id, article_no: old.article_no, user_id: old.user_id, created_at: old.created_at, haul_id: old.haul_id, updated_at: now() };
  check(next);
  if (next.haul_id === null) next.purchase_price = next.purchase_input ?? 0;
  Object.assign(old, next);
  if (old.haul_id !== null) reallocate(old.haul_id);
  await save();
  return clone(old);
}

export async function deleteArticle(id) {
  await ensure();
  const a = db.articles.find((x) => x.id === id);
  db.articles = db.articles.filter((x) => x.id !== id);
  if (a?.haul_id) reallocate(a.haul_id);
  await save();
}

// ---------------------------------------------------------------- Hauls

export async function createHaul(haul, items) {
  await ensure();
  if (!Array.isArray(items) || !items.length) throw new Error(t('Ein Haul braucht mindestens einen Artikel'));
  if (items.length > 200) throw new Error(t('Maximal 200 Artikel pro Haul (gerade {n})', { n: items.length }));
  const before = clone(db);
  try {
    const h = {
      id: db.next.haul++, user_id: 'local', name: haul.name, source: haul.source || '', date: haul.date || null,
      total_price: Number.isInteger(haul.total_price) ? haul.total_price : null, shipping_cost: haul.shipping_cost || 0,
      notes: haul.notes || '', created_at: now(),
    };
    db.hauls.push(h);
    for (const it of items) {
      insertArticle({
        haul_id: h.id, title: it.title, category: it.category || 'Sonstiges', brand: it.brand || '', size: it.size || '',
        color: it.color || '', condition: it.condition || '', notes: it.notes || '', location: it.location || '',
        purchase_input: Number.isInteger(it.purchase_input) ? it.purchase_input : null,
        purchase_date: it.purchase_date || h.date, images: it.images || [],
      });
    }
    reallocate(h.id);
    await save();
    return h.id;
  } catch (e) {
    db = before; // wie eine Transaktion: alles oder nichts
    throw e;
  }
}

export async function updateHaul(id, body) {
  await ensure();
  const h = db.hauls.find((x) => x.id === id);
  if (!h) throw new Error(t('Haul nicht gefunden'));
  Object.assign(h, clone(body));
  reallocate(id);
  await save();
}

export async function dissolveHaul(id) {
  await ensure();
  for (const a of db.articles) {
    if (a.haul_id === id) { a.purchase_input = a.purchase_price; a.haul_id = null; }
  }
  db.hauls = db.hauls.filter((h) => h.id !== id);
  await save();
}

export async function deleteHaul(id) {
  await ensure();
  const images = db.articles.filter((a) => a.haul_id === id).flatMap((a) => a.images || []);
  db.articles = db.articles.filter((a) => a.haul_id !== id);
  db.hauls = db.hauls.filter((h) => h.id !== id);
  await save();
  return images;
}

// ---------------------------------------------------------------- Nebenkosten

export async function createExpense(body) {
  await ensure();
  db.expenses.push({ id: db.next.expense++, user_id: 'local', created_at: now(), category: 'Sonstiges', description: '', ...clone(body) });
  db.expenses.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  await save();
}

export async function deleteExpense(id) {
  await ensure();
  db.expenses = db.expenses.filter((e) => e.id !== id);
  await save();
}

// ---------------------------------------------------------------- Bilder

export async function putImage(path, blob) {
  await tx('images', 'readwrite', (s) => s.put(blob, path));
}

export async function getImage(path) {
  return tx('images', 'readonly', (s) => s.get(path));
}

export async function removeImages(paths) {
  if (!paths.length) return;
  await tx('images', 'readwrite', (s) => { paths.forEach((p) => s.delete(p)); });
}

// ---------------------------------------------------------------- Sicherung

const blobToDataUrl = (b) => new Promise((resolve) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.readAsDataURL(b);
});

export async function exportBackup() {
  await ensure();
  const keys = await tx('images', 'readonly', (s) => s.getAllKeys());
  const images = {};
  for (const k of keys) {
    const b = await getImage(k);
    if (b) images[k] = await blobToDataUrl(b);
  }
  return { app: 'resell-tracker', version: 1, exported_at: now(), data: db, images };
}

export async function importBackup(json) {
  if (json?.app !== 'resell-tracker' || !json.data?.articles) throw new Error(t('Das ist keine Sicherung vom Resell Tracker'));
  db = json.data;
  await tx('images', 'readwrite', (s) => s.clear());
  for (const [k, url] of Object.entries(json.images || {})) {
    await putImage(k, await (await fetch(url)).blob());
  }
  await save();
}
