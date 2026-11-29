# Contributing

Thanks for helping out! Resell Tracker is deliberately simple: plain JavaScript modules, no framework, no build step besides writing `config.js`.

## Getting started

```bash
git clone https://github.com/timithegamer/Resell-tracker
cd Resell-tracker
npm run dev   # http://localhost:5173, runs in local mode, no Supabase needed
```

Click "Try it with sample data" to get a filled-in app.

## Guidelines

- **Keep it dependency-free.** If you really need a library, vendor it into `public/vendor/` and mention its license.
- **Money is whole cents** (integers). Never store floats.
- **Cost splitting lives in two places**: `public/js/shared.js` (`allocateHaul`) and `supabase/schema.sql` (`reallocate_haul`). If you change one, change the other so both give identical results.
- **Local and cloud mode must behave the same.** `public/js/local.js` mirrors the database rules.
- **Texts**: the UI strings in the code are German and act as keys. Wrap new strings in `t('…')` and add the English version to `public/js/i18n-en.js`. Use `{name}` placeholders instead of string concatenation.
- **Schema changes** must be safe to run again on an existing database (`if not exists`, `create or replace`), because users update by re-running the whole file.
- Test on a phone-sized screen too. Most people use this on their phone.

## Ideas

- More languages (copy `i18n-en.js`, add the language to `LANGS` in `i18n.js`)
- Import from Vinted / eBay / Depop sales exports
- More platforms in `shared.js`
- Fee presets per platform

Open an issue first for bigger changes so we can agree on the approach.
