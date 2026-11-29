// Beispieldaten für den Demo-Modus. Alle Daten sind relativ zu heute,
// damit Auswertung, Ladenhüter und DAC7 immer realistisch aussehen.

import * as local from './local.js';
import { lang } from './i18n.js';

const L = (de, en) => (lang === 'de' ? de : en);
const ago = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const eur = (x) => Math.round(x * 100);

async function sell(id, { price, daysAgo, platform, fees = 0, ship = 0, status = 'abgeschlossen', listings = [], buyer = '' }) {
  await local.updateArticle(id, {
    status, sale_price: eur(price), sale_date: ago(daysAgo), sale_platform: platform, sale_fees: eur(fees), shipping_out: eur(ship),
    listings, buyer,
    shipped_at: status === 'verkauft' ? null : ago(Math.max(0, daysAgo - 1)),
    completed_at: status === 'abgeschlossen' ? ago(Math.max(0, daysAgo - 4)) : null,
  });
}

const list = (id, price, listings) => local.updateArticle(id, { status: 'gelistet', listed_price: eur(price), listings });

export async function seedDemo() {
  await local.reset();

  // ------------------------------------------------ Haul 1: Flohmarkt
  const h1 = await local.createHaul(
    { name: L('Flohmarkt Naschmarkt', 'Car boot sale'), source: L('Flohmarkt', 'Flea market'), date: ago(240), total_price: eur(60), shipping_cost: 0 },
    [
      { title: "Levi's 501 Jeans", category: 'Kleidung', brand: "Levi's", size: 'W32 L32', condition: 'Gut', location: 'Box 1' },
      { title: L('Patagonia Fleecejacke', 'Patagonia fleece jacket'), category: 'Kleidung', brand: 'Patagonia', size: 'M', condition: 'Sehr gut', location: 'Box 1', purchase_input: eur(15) },
      { title: L('Ralph Lauren Hemd', 'Ralph Lauren shirt'), category: 'Kleidung', brand: 'Ralph Lauren', size: 'L', condition: 'Sehr gut', location: 'Box 1' },
      { title: L('Carhartt Mütze', 'Carhartt beanie'), category: 'Taschen & Accessoires', brand: 'Carhartt', condition: 'Neu ohne Etikett', location: 'Box 1' },
      { title: L('Vintage Lederjacke', 'Vintage leather jacket'), category: 'Vintage', size: 'M', condition: 'Gut', location: 'Kleiderstange', purchase_input: eur(20) },
      { title: 'Adidas Gazelle', category: 'Sneaker', brand: 'Adidas', size: '42', condition: 'Gut', location: 'Box 2' },
    ],
  );
  const a1 = (await local.loadAll()).articles.filter((a) => a.haul_id === h1).sort((a, b) => a.article_no - b.article_no);
  await sell(a1[0].id, { price: 38, daysAgo: 220, platform: 'Vinted', ship: 0 });
  await sell(a1[1].id, { price: 55, daysAgo: 200, platform: 'Vinted' });
  await sell(a1[2].id, { price: 24, daysAgo: 150, platform: 'Kleinanzeigen' });
  await sell(a1[4].id, { price: 85, daysAgo: 95, platform: 'eBay', ship: 6.99 });
  await list(a1[3].id, 12, ['Vinted']);
  await list(a1[5].id, 45, ['Vinted', 'Kleinanzeigen']);

  // ------------------------------------------------ Einzelkäufe über das Jahr verteilt
  const single = (body) => local.createArticle({ purchase_date: ago(body.days), ...body, days: undefined });
  const s1 = await single({ title: 'Nike Air Max 90', category: 'Sneaker', brand: 'Nike', size: '43', color: L('weiß', 'white'), condition: 'Sehr gut', purchase_input: eur(35), days: 280, location: 'Box 2' });
  await sell(s1.id, { price: 89, daysAgo: 260, platform: 'Vinted' });
  const s2 = await single({ title: 'Nintendo Switch Lite', category: 'Konsolen & Games', brand: 'Nintendo', color: L('türkis', 'turquoise'), condition: 'Gut', purchase_input: eur(95), shipping_in: eur(5.49), days: 190, location: L('Regal', 'Shelf') });
  await sell(s2.id, { price: 139, daysAgo: 170, platform: 'eBay', fees: 0, ship: 5.49 });
  const s3 = await single({ title: L('LEGO Star Wars 75192 (unvollständig)', 'LEGO Star Wars 75192 (incomplete)'), category: 'Spielzeug & LEGO', brand: 'LEGO', condition: 'Defekt / Bastler', purchase_input: eur(180), days: 160, location: L('Keller', 'Basement') });
  await sell(s3.id, { price: 310, daysAgo: 120, platform: 'Kleinanzeigen' });
  const s4 = await single({ title: L('Pokémon Karten Sammlung (ca. 400 Stück)', 'Pokémon card collection (approx. 400)'), category: 'Sammelkarten', condition: 'Gut', purchase_input: eur(40), days: 130, location: 'Box 3' });
  await sell(s4.id, { price: 125, daysAgo: 80, platform: 'Cardmarket', fees: 6.25, ship: 2.5 });
  const s5 = await single({ title: L('Vintage Tischlampe Messing', 'Vintage brass table lamp'), category: 'Möbel & Deko', condition: 'Gut', purchase_input: eur(8), days: 110, location: L('Keller', 'Basement') });
  await sell(s5.id, { price: 6, daysAgo: 60, platform: 'Flohmarkt' }); // Minus-Geschäft, gehört dazu
  const s6 = await single({ title: L('North Face Daunenjacke', 'North Face down jacket'), category: 'Kleidung', brand: 'The North Face', size: 'L', color: L('schwarz', 'black'), condition: 'Sehr gut', purchase_input: eur(40), days: 70, location: L('Kleiderstange', 'Clothes rail'),
    extra_costs: [{ amount: eur(9.9), note: L('Reinigung', 'Dry cleaning') }] });
  await sell(s6.id, { price: 115, daysAgo: 30, platform: 'Vinted', status: 'versendet', buyer: 'lena_m', listings: ['eBay'] });
  const s7 = await single({ title: L('Barbour Wachsjacke', 'Barbour wax jacket'), category: 'Kleidung', brand: 'Barbour', size: 'M', condition: 'Gut', purchase_input: eur(30), days: 125, location: L('Kleiderstange', 'Clothes rail') });
  await list(s7.id, 79, ['Vinted', 'eBay']);
  const s8 = await single({ title: L('Sony WH-1000XM4 Kopfhörer', 'Sony WH-1000XM4 headphones'), category: 'Elektronik', brand: 'Sony', condition: 'Sehr gut', purchase_input: eur(90), days: 12, location: L('Regal', 'Shelf') });
  await list(s8.id, 149, ['eBay', 'Kleinanzeigen']);

  // ------------------------------------------------ Haul 2: Vinted-Bundle
  const h2 = await local.createHaul(
    { name: L('Vinted-Bundle Sneaker', 'Vinted sneaker bundle'), source: L('Vinted-Bundle', 'Vinted bundle'), date: ago(55), total_price: eur(70), shipping_cost: eur(6.5) },
    [
      { title: 'New Balance 550', category: 'Sneaker', brand: 'New Balance', size: '42', condition: 'Sehr gut', location: 'Box 2', purchase_input: eur(35) },
      { title: 'Nike Dunk Low', category: 'Sneaker', brand: 'Nike', size: '42', condition: 'Gut', location: 'Box 2', purchase_input: eur(25) },
      { title: 'Converse Chuck 70', category: 'Sneaker', brand: 'Converse', size: '42', condition: 'Gut', location: 'Box 2', purchase_input: eur(10) },
    ],
  );
  const a2 = (await local.loadAll()).articles.filter((a) => a.haul_id === h2).sort((a, b) => a.article_no - b.article_no);
  await sell(a2[0].id, { price: 79, daysAgo: 40, platform: 'Vinted' });
  await sell(a2[1].id, { price: 65, daysAgo: 6, platform: 'Vinted', status: 'verkauft', buyer: 'sneakerjo', listings: ['Kleinanzeigen'] });
  await list(a2[2].id, 35, ['Vinted']);

  // ------------------------------------------------ Haul 3: eBay-Lot Games (frisch)
  const h3 = await local.createHaul(
    { name: L('eBay-Lot Switch-Spiele', 'eBay lot Switch games'), source: L('eBay-Lot', 'eBay lot'), date: ago(9), total_price: eur(55), shipping_cost: eur(5.99) },
    [
      { title: 'Zelda: Breath of the Wild', category: 'Konsolen & Games', brand: 'Nintendo', condition: 'Sehr gut', location: L('Regal', 'Shelf') },
      { title: 'Mario Kart 8 Deluxe', category: 'Konsolen & Games', brand: 'Nintendo', condition: 'Sehr gut', location: L('Regal', 'Shelf') },
      { title: 'Animal Crossing', category: 'Konsolen & Games', brand: 'Nintendo', condition: 'Gut', location: L('Regal', 'Shelf') },
      { title: 'Pokémon Karmesin', category: 'Konsolen & Games', brand: 'Nintendo', condition: 'Gut', location: L('Regal', 'Shelf') },
    ],
  );

  const a3 = (await local.loadAll()).articles.filter((a) => a.haul_id === h3).sort((a, b) => a.article_no - b.article_no);
  await list(a3[0].id, 39, ['eBay', 'Kleinanzeigen']);
  await list(a3[1].id, 35, ['eBay']);
  await sell(a3[2].id, { price: 29, daysAgo: 2, platform: 'Kleinanzeigen', status: 'versendet', buyer: 'mia.k' });

  // ------------------------------------------------ Nebenkosten
  for (const e of [
    { date: ago(230), category: 'Versandmaterial', description: L('50 Versandkartons', '50 shipping boxes'), amount: eur(24.9) },
    { date: ago(150), category: 'Fahrtkosten', description: L('Sprit Flohmarkt', 'Fuel for flea market'), amount: eur(12) },
    { date: ago(90), category: 'Plattform-Abos & Werbung', description: L('Vinted Hervorheben', 'Vinted bump'), amount: eur(4.95) },
    { date: ago(20), category: 'Versandmaterial', description: L('Klebeband, Luftpolster', 'Tape, bubble wrap'), amount: eur(9.8) },
  ]) await local.createExpense(e);
}
