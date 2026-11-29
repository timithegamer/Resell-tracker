// Fertige KI-Prompts für Inserat und Preisanalyse.

import { costOf, fmtMoney } from './shared.js';
import { $, $$, esc, copyText } from './ui.js';
import { t, lang } from './i18n.js';

const PRICE_PLATFORMS = {
  'Kleidung': ['Vinted', 'eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'Depop'],
  'Schuhe': ['Vinted', 'eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben'],
  'Sneaker': ['StockX', 'eBay (verkaufte Artikel)', 'Vinted', 'Kleinanzeigen', 'willhaben', 'Grailed'],
  'Taschen & Accessoires': ['Vestiaire Collective', 'Vinted', 'eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben'],
  'Schmuck & Uhren': ['Chrono24 (bei Uhren)', 'eBay (verkaufte Artikel)', 'Vestiaire Collective', 'Kleinanzeigen', 'willhaben'],
  'Elektronik': ['eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'Shpock', 'Back Market / Rebuy (Ankaufspreis als Untergrenze)'],
  'Konsolen & Games': ['eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'Rebuy / momox (Ankaufspreis als Untergrenze)', 'PriceCharting (Richtwert)'],
  'Sammelkarten': ['Cardmarket', 'eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben'],
  'Spielzeug & LEGO': ['eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'BrickLink (bei LEGO)', 'Vinted'],
  'Bücher & Medien': ['eBay (verkaufte Artikel)', 'momox / Rebuy (Ankaufspreis als Untergrenze)', 'Kleinanzeigen', 'willhaben', 'Vinted'],
  'Möbel & Deko': ['Kleinanzeigen', 'willhaben', 'eBay (verkaufte Artikel)', 'Pamono / Etsy (bei Designklassikern)'],
  'Sport & Outdoor': ['eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'Vinted'],
  'Vintage': ['Vinted', 'Depop', 'eBay (verkaufte Artikel)', 'Etsy', 'willhaben'],
};
const DEFAULT_PLATFORMS = ['eBay (verkaufte Artikel)', 'Kleinanzeigen', 'willhaben', 'Vinted', 'Shpock'];

function itemFacts(a) {
  return [
    [t('Bezeichnung'), a.title], [t('Kategorie'), t(a.category)], [t('Marke'), a.brand], [t('Größe'), a.size],
    [t('Farbe'), a.color], [t('Zustand'), a.condition && t(a.condition)], [t('Meine Notizen'), a.notes],
  ].filter(([, v]) => v).map(([k, v]) => `- ${k}: ${v}`).join('\n');
}

const photoNote = (a, text) => (a.images?.length ? `\n${text}\n` : '');

function listingPrompt(a) {
  if (lang !== 'de') return listingPromptEn(a);
  return `Du bist erfahrener Reseller und schreibst Inserate für Second-Hand-Plattformen im deutschsprachigen Raum (Vinted, eBay, Kleinanzeigen, willhaben).

Erstelle ein verkaufsstarkes Inserat auf Deutsch für diesen Artikel:
${itemFacts(a)}
${photoNote(a, 'Ich hänge Fotos an. Nutze sie für Details wie Material, Schnitt, Muster, Logos und sichtbare Mängel.')}
Liefere:
1. eBay-Titel (max. 80 Zeichen, suchoptimiert: Marke, Modell, Größe, Farbe, wichtigste Merkmale)
2. Kurzer Titel für Vinted / Kleinanzeigen / willhaben (max. 50 Zeichen)
3. Beschreibung (80–150 Wörter): ehrlich, konkret, gut lesbar, mit Zustand, Besonderheiten, Größe/Passform und Hinweis auf Versand
4. Stichpunkte der wichtigsten Fakten zum schnellen Scannen
5. 8–12 Hashtags / Suchbegriffe für Vinted und Depop
6. Welche Maße oder Angaben ich noch ergänzen sollte, damit das Inserat besser verkauft

Wichtig: Erfinde keine Angaben (Material, Maße, Modellnummer, Echtheit), die nicht aus meinen Daten oder den Fotos hervorgehen. Fehlendes als [bitte ergänzen] markieren. Mängel nicht verschweigen, aber sachlich formulieren.`;
}

function pricePrompt(a) {
  if (lang !== 'de') return pricePromptEn(a);
  const platforms = PRICE_PLATFORMS[a.category] || DEFAULT_PLATFORMS;
  return `Mach eine Preisanalyse für einen Artikel, den ich weiterverkaufen will. Markt: Deutschland und Österreich.

Artikel:
${itemFacts(a)}
- Meine Kosten (Einkauf, Versand, Zusatzkosten): ${fmtMoney(costOf(a))}${a.listed_price !== null ? `\n- Aktuell angeboten für: ${fmtMoney(a.listed_price)}` : ''}
${photoNote(a, 'Fotos sind angehängt, nutze sie, um Modell und Zustand genauer einzuordnen.')}
Vorgehen:
- Recherchiere aktuelle Preise auf: ${platforms.join(', ')}.
- Nutze die Websuche, falls du sie hast. Unterscheide klar zwischen tatsächlich VERKAUFTEN Preisen und nur angebotenen Preisen.
- Berücksichtige Zustand und Größe beim Vergleich.
- Wenn du keinen Internetzugriff hast, sag das am Anfang deutlich und kennzeichne alle Zahlen als Schätzung. Erfinde keine konkreten Angebote oder Links.

Ergebnis:
1. Tabelle: Plattform | Preisspanne | typischer Verkaufspreis | Verkäufergebühren | Netto-Erlös für mich | Gewinn nach meinem Einkaufspreis
2. Welche Plattform für diesen Artikel am besten ist und warum
3. Drei Preise: Angebotspreis (Startpreis mit Verhandlungsspielraum), Mindestpreis (darunter nicht verkaufen), Schnellverkaufspreis
4. Wie schnell sich so ein Artikel ungefähr verkauft
5. 2–3 konkrete Tipps, um mehr rauszuholen (Fotos, Timing, Bundle, Saison)`;
}

// Englische Fassung: Markt ist offen (der Nutzer nennt sein Land), Plattformen international.
const PRICE_PLATFORMS_EN = {
  'Kleidung': ['Vinted', 'eBay (sold listings)', 'Depop', 'Facebook Marketplace'],
  'Schuhe': ['Vinted', 'eBay (sold listings)', 'Depop', 'Facebook Marketplace'],
  'Sneaker': ['StockX', 'GOAT', 'eBay (sold listings)', 'Grailed', 'Vinted'],
  'Taschen & Accessoires': ['Vestiaire Collective', 'Vinted', 'eBay (sold listings)', 'The RealReal'],
  'Schmuck & Uhren': ['Chrono24 (for watches)', 'eBay (sold listings)', 'Vestiaire Collective'],
  'Elektronik': ['eBay (sold listings)', 'Facebook Marketplace', 'Back Market (trade-in price as a floor)'],
  'Konsolen & Games': ['eBay (sold listings)', 'PriceCharting (reference)', 'Facebook Marketplace', 'CeX (trade-in price as a floor)'],
  'Sammelkarten': ['Cardmarket', 'TCGplayer', 'eBay (sold listings)'],
  'Spielzeug & LEGO': ['eBay (sold listings)', 'BrickLink (for LEGO)', 'Facebook Marketplace', 'Vinted'],
  'Bücher & Medien': ['eBay (sold listings)', 'AbeBooks', 'Discogs (for vinyl)', 'Vinted'],
  'Möbel & Deko': ['Facebook Marketplace', 'eBay (sold listings)', 'Pamono / 1stDibs / Etsy (for design classics)'],
  'Sport & Outdoor': ['eBay (sold listings)', 'Facebook Marketplace', 'Vinted'],
  'Vintage': ['Vinted', 'Depop', 'Etsy', 'eBay (sold listings)'],
};
const DEFAULT_PLATFORMS_EN = ['eBay (sold listings)', 'Vinted', 'Facebook Marketplace', 'Depop'];

function listingPromptEn(a) {
  return `You are an experienced reseller who writes listings for second-hand marketplaces (Vinted, eBay, Depop, Facebook Marketplace).

Write a high-converting listing in English for this item:
${itemFacts(a)}
${photoNote(a, 'I am attaching photos. Use them for details like material, cut, pattern, logos and visible flaws.')}
Deliver:
1. eBay title (max. 80 characters, search-optimised: brand, model, size, colour, key features)
2. Short title for Vinted / Depop (max. 50 characters)
3. Description (80–150 words): honest, specific, easy to read, covering condition, special features, size/fit and a note about shipping
4. Bullet points with the key facts for quick scanning
5. 8–12 hashtags / search terms for Vinted and Depop
6. Which measurements or details I should add so the listing sells better

Important: do not invent details (material, measurements, model number, authenticity) that are not in my data or the photos. Mark anything missing as [please add]. Do not hide flaws, but describe them factually.`;
}

function pricePromptEn(a) {
  const platforms = PRICE_PLATFORMS_EN[a.category] || DEFAULT_PLATFORMS_EN;
  return `Do a price analysis for an item I want to resell. Market: [your country].

Item:
${itemFacts(a)}
- My cost (purchase, shipping, extra costs): ${fmtMoney(costOf(a))}${a.listed_price !== null ? `\n- Currently listed at: ${fmtMoney(a.listed_price)}` : ''}
${photoNote(a, 'Photos are attached, use them to identify the model and condition more precisely.')}
Approach:
- Research current prices on: ${platforms.join(', ')}.
- Use web search if you have it. Clearly separate prices items actually SOLD for from asking prices.
- Take condition and size into account when comparing.
- If you have no internet access, say so clearly at the start and mark all numbers as estimates. Do not invent specific listings or links.

Result:
1. Table: platform | price range | typical sold price | seller fees | net proceeds for me | profit after my cost
2. Which platform is best for this item and why
3. Three prices: list price (with room to negotiate), minimum price (never sell below), quick-sale price
4. Roughly how fast an item like this sells
5. 2–3 concrete tips to get more out of it (photos, timing, bundle, season)`;
}

export function promptBlocks(a) {
  const blocks = [
    [t('Titel & Verkaufsbeschreibung'), listingPrompt(a)],
    [t('Preisanalyse über Plattformen'), pricePrompt(a)],
  ];
  return blocks.map(([label, text]) => `
    <div class="prompt">
      <div class="prompt-head">
        <b>${label}</b>
        <div class="prompt-btns">
          <button class="btn small primary" data-copy>${t('Kopieren')}</button>
          <a class="btn small" target="_blank" rel="noopener" href="https://chatgpt.com/?q=${encodeURIComponent(text)}">ChatGPT</a>
          <a class="btn small" target="_blank" rel="noopener" href="https://claude.ai/new?q=${encodeURIComponent(text)}">Claude</a>
        </div>
      </div>
      <textarea readonly rows="7">${esc(text)}</textarea>
    </div>`).join('');
}

export function wirePrompts(root) {
  $$('.prompt', root).forEach((p) => {
    $('[data-copy]', p).addEventListener('click', () => copyText($('textarea', p).value, t('Prompt kopiert')));
  });
}
