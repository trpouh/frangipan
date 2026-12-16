# Frangipan – Französisch und Spanisch lernen

Mobile Web-App zum Sprachenlernen (DE ⇄ FR, DE ⇄ ES): Lektionen, Anki-Karten mit Spaced Repetition
(Aufdecken **oder** Tippen), Konjugation, Zahlen, Hören, Lückentexte und Übersetzen.

- React + TypeScript + Vite, deployt als statische Single-Page-App auf **Cloudflare Workers**
- Fortschritt liegt im `localStorage`; mit Login (E-Mail + Passwort) wird er in **Supabase** gespeichert und zwischen Geräten synchronisiert
- Aussprache über die Web-Speech-API des Browsers (Stimme der gewählten Sprache)

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Unit-Tests (Prüflogik, Zahlen, SRS, Konjugation)
```

## Deployment auf Cloudflare

```bash
npx wrangler login   # einmalig
npm run deploy       # baut nach dist/ und lädt hoch → https://frangipan.<dein-account>.workers.dev
```

Konfiguration: `wrangler.jsonc` (statische Assets mit SPA-Fallback, kein Worker-Code nötig).

## Supabase (Fortschritt pro Nutzer)

Ohne `.env` läuft die App wie bisher nur mit `localStorage`.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push                      # Migration supabase/migrations/*_progress.sql einspielen
cp .env.example .env                 # URL + Publishable Key eintragen
```

Im Supabase-Dashboard:
- *Authentication → Users → Add user → Create new user*: E-Mail + Passwort, **Auto Confirm User** anhaken (es wird keine Mail verschickt)
- *Authentication → Sign In / Providers*: **Allow new users to sign up** ausschalten (die App hat keine Registrierung; Nutzer werden hier angelegt)

Auf dem iPhone: App vom Home-Bildschirm öffnen und dort einmal anmelden – die Home-Bildschirm-App hat einen eigenen Speicher (getrennt von Safari) und bleibt danach angemeldet.

Lokal (Docker nötig): `npm run db:start`, dann die ausgegebene URL/Key in `.env.local`; Nutzer im lokalen Studio (http://localhost:54323) unter *Authentication → Add user* anlegen.

Sync: `src/sync.ts` (versioniertes Speichern über `save_progress()`, bei Konflikt Merge via `src/lib/merge.ts`).

## Inhalte erweitern

Alle Kursinhalte sind YAML-Dateien, für eine neue Lektion ist kein TypeScript nötig:

```
content/fr/lessons/01-bonjour.yaml …   Lektionen – die Dateinamen bestimmen die Reihenfolge
content/fr/verbs.yaml                  Konjugationstabellen
content/fr/everyday.yaml               Alltagssätze für „Sätze“ (nur Französisch)
content/es/…                           dasselbe für Spanisch
```

Am einfachsten eine bestehende Lektion kopieren. `npm run dev` lädt bei jeder Änderung neu. Fehler (fehlende
Übersetzung, Tippfehler im Feldnamen, falsche Anzahl Lücken …) brechen Build und Deploy mit Datei und Stelle ab.

- **`id` nie ändern**: Daran hängt der gespeicherte Fortschritt. Neue Lektionen bekommen eine neue Nummer (1–999).
- **Wörter und Phrasen**: Der fremdsprachige Text ist zugleich die Karten-ID. Wer ihn ändert, setzt den Fortschritt
  dieser Karte zurück; `de`, `alt`, `deAlt` und `note` sind frei änderbar. Für Französisch prüft das
  `src/lib/course.test.ts` gegen `src/lib/fixtures/fr-card-ids.json`.
- Texte mit Komma, Doppelpunkt, `?` am Anfang oder nur aus Ziffern in Anführungszeichen setzen.
- Karten entstehen automatisch aus den Lektionen (`src/data/cards.ts`).
- Im Code (`src/course.ts`) steht nur, was Sprachlogik ist: Zahlwörter, Stimme, Akzenttasten, kurze Texte.
