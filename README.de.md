# Resell Tracker

🇬🇧 [English](README.md) · 🇩🇪 Deutsch

Web-App, um Resells zu tracken: Einkauf, Verkauf, Gewinn, Hauls, Crosslisting, Ladenhüter, Auswertung und fertige KI-Prompts.
Läuft **ohne Konto direkt im Browser** oder mit **Supabase** (Konto, Sync zwischen Geräten) und **Netlify** (Oberfläche). Kein eigener Server nötig, alles im Gratis-Plan. Oberfläche auf Deutsch und Englisch.

![Inventar](docs/screenshots/inventory.png)

## Schnellstart ohne Konto

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/timithegamer/Resell-tracker)

Knopf drücken, Netlify-Konto verbinden, fertig. Ohne Supabase läuft die App im **lokalen Modus**:
alle Daten bleiben im Browser (IndexedDB) auf diesem Gerät. Mit „Mit Beispieldaten ausprobieren“ siehst du sofort,
wie alles aussieht. Unter *Daten* kannst du eine Sicherung herunterladen und wieder einspielen.

Für Sync zwischen Handy und PC verbindest du später Supabase (Anleitung unten). Die lokalen Daten bleiben
dabei im Browser, sie werden nicht automatisch hochgeladen.

## Funktionen

- **Artikel** mit fortlaufender Nummer (`#0001`, `#0002`, …), Einkauf, Verkauf, Gewinn, Marge, Lagerort und bis zu 12 Fotos
- **„+ Haul hinzufügen“**: viele Teile auf einmal, Gesamtpreis und Versand werden automatisch verteilt (Vorschau live):
  - nur Gesamtpreis → gleichmäßig
  - Gesamtpreis + manche Einzelpreise → die mit Preis behalten ihn, der Rest geht auf die ohne
  - alle mit Preis → anteilig auf den Gesamtpreis skaliert
  - Versand immer anteilig zum Einkaufspreis
  - **Anzahl** pro Zeile (z. B. 10 Powerbanks) und **⧉ Zeile kopieren**: jedes Stück wird ein eigener Artikel mit eigener Nummer
- **Artikel kopieren** (auch mehrfach auf einmal), z. B. für gleiche Teile, die du später nachkaufst
- **Zusatzkosten pro Artikel**, beliebig viele, jeweils mit Betrag und Info (Reinigung, Reparatur, Ersatzteile …).
  Sie zählen zu den Kosten, der Artikel zeigt die komplette Rechnung bis zum Gewinn.
- **Verkauf nachverfolgen**: Käufer eintragen, dann *Verkauft → Versendet* (mit optionaler Sendungsnummer)
  *→ Angekommen & akzeptiert*. Das Inventar zeigt, was noch versendet werden muss.
- **Crosslisting-Tracker**: abhaken, wo ein Artikel online ist. Nach dem Verkauf warnt die App, wo du ihn noch löschen musst.
- **Ladenhüter-Warnung**: Lagerdauer pro Artikel, Markierung ab 30/60/90 Tagen, Vorschlag zur Preissenkung mit einem Tipp
- **Auswertung**: Gewinn pro Monat, beste Einkaufsquelle, Plattform und Kategorie (mit ROI), Ø Tage bis Verkauf
- **DAC7-Zähler**: Verkäufe und Umsatz pro Plattform und Jahr, Warnung vor 30 Verkäufen / 2.000 €
- **Nebenkosten** (Kartons, Sprit, Abos …), werden vom Gewinn abgezogen
- **QR-Etiketten** zum Ausdrucken. Scannen mit der Handykamera öffnet direkt den Artikel.
- **KI-Prompts** für Inserat und Preisanalyse, kopieren oder direkt in ChatGPT/Claude öffnen
- **Als App aufs Handy** (PWA), CSV-Export für Excel, Hell/Dunkel-Modus

## Mit Konto und Sync einrichten (geht komplett am Handy, ca. 15 Minuten)

### 1. Supabase-Projekt anlegen
1. Auf [supabase.com](https://supabase.com) mit GitHub anmelden → **New project**.
2. Name z. B. `resell-tracker`, ein Datenbank-Passwort vergeben (notieren, brauchst du für die App aber nicht),
   Region **Central EU (Frankfurt)**. Plan: **Free**.
3. Warten, bis das Projekt fertig ist (1–2 Minuten).

### 2. Datenbank einrichten
1. Links **SQL Editor** → **New query**.
2. Den kompletten Inhalt von [`supabase/schema.sql`](supabase/schema.sql) hineinkopieren
   (auf GitHub die Datei öffnen → Knopf „Copy raw file“).
3. **Run** drücken. Es muss „Success. No rows returned“ kommen. Falls Supabase vor „destructive operations“ warnt:
   bestätigen, das Skript löscht keine Daten (nur alte Regeln, bevor es sie neu anlegt).

### 3. Dein Konto anlegen und Registrierung sperren
1. Links **Authentication** → **Users** → **Add user** → **Create new user**.
2. E-Mail und Passwort eintragen, **Auto Confirm User** anhaken → **Create user**.
3. Links **Authentication** → **Sign In / Providers** (bei älteren Oberflächen: *Settings*):
   **Allow new users to sign up** ausschalten und speichern. Damit kann sich niemand sonst ein Konto machen.

### 4. Schlüssel kopieren
**Project Settings** → **API Keys** (bzw. **Data API**):
- **Project URL**, sieht aus wie `https://abcdefgh.supabase.co`
- **publishable** Key (`sb_publishable_…`) oder, bei älteren Projekten, der **anon public** Key (`eyJ…`)

⚠ Niemals den **secret** / **service_role** Key verwenden. Der Build bricht ab, falls du es doch versuchst.

### 5. Netlify verbinden
1. Auf [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project** → GitHub → `resell-tracker`.
2. Build-Einstellungen kommen aus `netlify.toml`, einfach **Deploy** drücken.
3. **Site configuration** → **Environment variables** → zwei Variablen anlegen:
   - `SUPABASE_URL` = Project URL aus Schritt 4
   - `SUPABASE_KEY` = publishable/anon Key aus Schritt 4
4. **Deploys** → **Trigger deploy** → **Deploy site**, damit die Werte übernommen werden.

### 6. Passwort-vergessen-Link aktivieren
In Supabase: **Authentication** → **URL Configuration** → **Site URL** = deine Netlify-Adresse
(z. B. `https://resell-timo.netlify.app`). Sonst führt der Link in der E-Mail ins Leere.

Der eingebaute E-Mail-Versand von Supabase schickt nur wenige Mails pro Stunde und nur an Adressen
aus deinem Supabase-Team. Für ein Konto nur für dich reicht das, solange du dieselbe E-Mail benutzt.

### 7. Als App aufs Handy
Netlify-Adresse im Handy öffnen, dann:
- **iPhone:** in **Safari** (nicht Chrome) Teilen → „Zum Home-Bildschirm“. Falls der Schalter **„Als Web-App öffnen“**
  erscheint: einschalten, sonst gibt es Adressleiste und Safari-Leiste.
- **Android (Chrome):** Menü ⋮ → „App installieren“

Die installierte App hat einen eigenen Speicher, du musst dich dort einmal neu anmelden. Das ist die Anmeldung
der App (E-Mail/Passwort aus Supabase), nicht Netlify. Fragt die Seite nach einem **Netlify**-Login, hast du
eine geschützte Vorschau-Adresse erwischt: nimm die Hauptadresse `https://<dein-name>.netlify.app`.

## Updates einspielen

Wenn sich `supabase/schema.sql` geändert hat (steht dann im Commit), das Skript einfach nochmal komplett im
SQL Editor ausführen. Es ist dafür gebaut: vorhandene Daten bleiben erhalten, nur Neues kommt dazu.
Die Oberfläche aktualisiert Netlify bei jedem Push automatisch.

## Gut zu wissen

- **Pausieren:** Im Gratis-Plan pausiert Supabase ein Projekt nach ca. einer Woche ohne Zugriff. Die Daten bleiben erhalten,
  im Supabase-Dashboard auf „Restore project“ tippen. Wer die App regelmäßig nutzt, merkt davon nichts.
- **Speicher:** Gratis sind 500 MB Datenbank und 1 GB Dateien. Fotos werden vor dem Hochladen verkleinert
  (groß + Vorschau zusammen ca. 200–400 KB), das reicht für einige Tausend Fotos.
- **Backup:** Unter *Konto* → „Alle Artikel als CSV“. Fotos sind nicht in der CSV. Im lokalen Modus gibt es unter *Daten* eine komplette Sicherung samt Fotos (JSON).
- **Sicherheit:** Jede Tabelle und jeder Foto-Ordner ist per Row Level Security auf das eigene Konto beschränkt.
  Der publishable/anon Key darf öffentlich sein, ohne Anmeldung gibt er keinen Zugriff auf irgendwas.
- **Offline:** Die Oberfläche startet auch ohne Netz, Daten laden und speichern braucht aber Internet.

## Lokal ausprobieren

Braucht Node.js 20+:

```bash
npm run dev            # -> http://localhost:5173, lokaler Modus
cp .env.example .env   # optional: Supabase-Werte eintragen für den Cloud-Modus
```

## Aufbau

```
supabase/schema.sql   Tabellen, Kostenverteilung, Trigger, Sicherheitsregeln, Foto-Speicher
public/
  index.html, styles.css, sw.js, manifest.webmanifest, icons/
  js/app.js          Start, Anmeldung, Navigation
  js/store.js        Datenzugriff, Fotos (Supabase oder lokal)
  js/local.js        lokaler Modus: IndexedDB, gleiche Regeln wie schema.sql
  js/demo.js         Beispieldaten
  js/i18n.js         Sprache, i18n-en.js enthält die englischen Texte
  js/shared.js       Rechenlogik (Kostenverteilung, Gewinn, Lagerdauer)
  js/inventory.js    Inventar
  js/article.js      Artikel: Detail, Formular, Verkauf, Crosslisting
  js/haul.js         Hauls
  js/stats.js        Auswertung, DAC7, Nebenkosten
  js/labels.js       QR-Etiketten
  js/prompts.js      KI-Prompts
  js/account.js      Konto/Daten, Export, Sicherung, Sprache, App installieren
  vendor/            supabase-js und qrcode-generator (MIT), fest eingebunden
scripts/
  build-config.mjs   schreibt public/js/config.js aus SUPABASE_URL/SUPABASE_KEY (Netlify-Build)
  dev.mjs            lokaler Testserver
```

Geldbeträge werden als ganze Cent gespeichert. Die Kostenverteilung eines Hauls rechnet die Datenbank selbst
(`reallocate_haul`), der Browser zeigt mit identischer Logik vorher die Vorschau.

## Mitmachen

Issues und Pull Requests sind willkommen, siehe [CONTRIBUTING.md](CONTRIBUTING.md).

## Lizenz

[MIT](LICENSE)
