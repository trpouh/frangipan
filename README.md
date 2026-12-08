# Franigpan – Französisch lernen

Mobile Web-App zum Französischlernen (DE ⇄ FR): Lektionen, Anki-Karten mit Spaced Repetition
(Aufdecken **oder** Tippen), Konjugation, Zahlen, Hören, Lückentexte und Übersetzen.

- React + TypeScript + Vite, deployt als statische Single-Page-App auf **Cloudflare Workers**
- Fortschritt liegt im `localStorage` des Browsers (Sichern/Laden unter *Fortschritt*)
- Aussprache über die Web-Speech-API des Browsers (französische Stimme)

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Unit-Tests (Prüflogik, Zahlen, SRS, Konjugation)
```

## Deployment auf Cloudflare

```bash
npx wrangler login   # einmalig
npm run deploy       # baut nach dist/ und lädt hoch → https://franigpan.<dein-account>.workers.dev
```

Konfiguration: `wrangler.jsonc` (statische Assets mit SPA-Fallback, kein Worker-Code nötig).

## Inhalte erweitern

- Lektionen: `src/data/lessons.ts` (Wörter, Phrasen, Verben, Übungen)
- Verben & Konjugationstabellen: `src/data/verbs.ts`
- Karten werden automatisch aus den Lektionen erzeugt (`src/data/cards.ts`) und beim
  Abschließen einer Lektion in die Decks übernommen.
