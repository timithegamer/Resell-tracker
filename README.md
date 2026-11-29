# Resell Tracker

🇬🇧 English · 🇩🇪 [Deutsch](README.de.md)

**A free, open-source inventory and profit tracker for resellers.** Track what you buy, what you sell and what you actually earn, across Vinted, eBay, Depop, Kleinanzeigen, willhaben and the flea market.

Runs entirely in your browser with no account, or syncs between phone and computer through a free Supabase project. Installs on your phone like an app. English and German UI.

![Inventory](docs/screenshots/inventory.png)

## Try it in one click

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/timithegamer/Resell-tracker)

Click the button, connect Netlify, done. Without Supabase the app runs in **local mode**: all data stays in your browser (IndexedDB) on that device. Hit **“Try it with sample data”** to see everything filled in. Under *Data* you can download a full backup (including photos) and restore it later.

Want sync between devices? Connect a free Supabase project later ([setup below](#sync-between-devices-supabase)).

## Why

Most reselling spreadsheets break the moment you buy a bundle: one price for ten items, plus shipping. Resell Tracker splits it for you, keeps a running number on every piece, and tells you where your money is stuck.

## Features

- **Hauls**: buy many pieces at once. Total price and shipping are split automatically, with a live preview:
  - total only → split evenly
  - total + some prices → priced items keep theirs, the rest is shared by the others
  - all priced → scaled proportionally to the total (“expensive jacket, cheap shirts”)
  - shipping always in proportion to the purchase price
  - quantity per row and copy row: every piece becomes its own item with its own number
- **Items** with running numbers (`#0001`, `#0002` …), cost, sale, profit, margin, storage location and up to 12 photos
- **Extra costs per item** (cleaning, repairs, parts), shown as a full calculation down to the profit
- **Sale tracking**: buyer, *sold → shipped* (with tracking number) *→ arrived & accepted*. The inventory shows what still needs shipping.
- **Crosslisting tracker**: tick where an item is listed. After a sale the app tells you where to delete it so you don't sell it twice.
- **Dead stock alerts** at 30/60/90 days, with a suggested price drop
- **Insights**: profit per month, best source, platform and category (with ROI), average days to sell
- **DAC7 counter**: sales and revenue per platform per year, with a warning before the EU reporting threshold (30 sales or €2,000)
- **Overheads** (boxes, fuel, subscriptions) deducted from your profit
- **QR labels** to print and stick on bags or boxes. Scanning with your phone camera opens the item.
- **AI prompts** for listing text and price research, copy or open straight in ChatGPT/Claude
- **Installable PWA**, CSV export for Excel, light/dark mode, works on phone and desktop

| Insights | Haul | Phone |
|---|---|---|
| ![Insights](docs/screenshots/insights.png) | ![Haul](docs/screenshots/haul.png) | ![Phone](docs/screenshots/mobile.png) |

![Adding a haul](docs/screenshots/add-haul.png)

## Sync between devices (Supabase)

Takes about 15 minutes and works from your phone. Everything stays on free plans.

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (sign in with GitHub → *New project*, plan *Free*, pick a region near you).
2. **Set up the database**: *SQL Editor* → *New query* → paste all of [`supabase/schema.sql`](supabase/schema.sql) → *Run*. It must say “Success. No rows returned”.
3. **Create your account and lock sign-ups**: *Authentication* → *Users* → *Add user* (tick *Auto Confirm User*). Then under *Sign In / Providers* turn off *Allow new users to sign up*, so nobody else can register.
4. **Copy the keys**: *Project Settings* → *API Keys*: the **Project URL** (`https://xxxx.supabase.co`) and the **publishable** key (`sb_publishable_…`, or the *anon public* key on older projects). Never use the *secret* / *service_role* key, the build refuses it.
5. **Add them to Netlify**: *Site configuration* → *Environment variables*: `SUPABASE_URL` and `SUPABASE_KEY`. Then *Deploys* → *Trigger deploy*.
6. **Password reset link**: in Supabase *Authentication* → *URL Configuration* → set *Site URL* to your Netlify address.

The app now shows a sign-in screen. Local data stays in the browser and is not uploaded automatically.

Every table and photo folder is protected by Row Level Security, so the publishable key gives no access without signing in. On the free plan Supabase pauses projects after about a week without use; your data stays, just tap *Restore project*.

## Install on your phone

Open your Netlify address, then:
- **iPhone**: in **Safari** → Share → *Add to Home Screen* (turn on *Open as Web App* if shown)
- **Android**: Chrome menu ⋮ → *Install app*

The installed app has its own storage. In local mode, download a backup in the browser first and restore it in the app.

## Run locally

Needs Node.js 20+. No dependencies to install.

```bash
npm run dev            # -> http://localhost:5173 in local mode
cp .env.example .env   # optional: add Supabase values for cloud mode
```

## How it's built

Plain HTML, CSS and JavaScript modules. No framework, no bundler, no `node_modules`.

```
supabase/schema.sql   tables, cost splitting, triggers, security rules, photo storage
public/
  index.html, styles.css, sw.js, manifest.webmanifest, icons/
  js/app.js          start, sign-in, navigation
  js/store.js        data access and photos (Supabase or local)
  js/local.js        local mode: IndexedDB, same rules as schema.sql
  js/demo.js         sample data
  js/shared.js       business logic (cost splitting, profit, days in stock)
  js/i18n.js         language; i18n-en.js holds the English texts
  js/inventory.js    inventory
  js/article.js      item detail, form, sale, crosslisting
  js/haul.js         hauls
  js/stats.js        insights, DAC7, overheads
  js/labels.js       QR labels
  js/prompts.js      AI prompts
  js/account.js      account/data, export, backup, language
  vendor/            supabase-js and qrcode-generator (both MIT), vendored
scripts/
  build-config.mjs   writes public/js/config.js from SUPABASE_URL/SUPABASE_KEY (Netlify build)
  dev.mjs            local dev server
```

Money is stored as whole cents. In cloud mode the database splits haul costs itself (`reallocate_haul`); the browser shows a preview with identical logic from `shared.js`, which local mode also uses.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Good first contributions: translations, more platforms, import from Vinted/eBay exports.

## License

[MIT](LICENSE) © Timo Grohe
