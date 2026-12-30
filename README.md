<p align="center">
  <img src="docs/images/banner.png" alt="Frangipan – Vokabeln, die hängen bleiben. Startseite und eine Konjugationskarte der App." width="100%">
</p>

<p align="center">
  Eine Web-App fürs Handy, mit der du auf Deutsch <b>Französisch</b>, <b>Spanisch</b> und <b>Chinesisch</b> lernst.<br>
  Ohne Konto nutzbar. Mit Login auf allen Geräten gleich weit.
</p>

<p align="center">
  <a href="#loslegen">Loslegen</a> ·
  <a href="#deployment-auf-cloudflare">Deployment</a> ·
  <a href="#supabase-fortschritt-pro-nutzer">Login &amp; Sync</a> ·
  <a href="#inhalte-erweitern">Eigene Lektionen</a>
</p>

## Was die App kann

<p align="center">
  <img src="docs/images/screens.png" alt="Vier Ansichten: Lektionen, Karten, eine Hörübung und der Fortschritt" width="100%">
</p>

| | |
|---|---|
| **Lektionen** | 21 für Französisch, 6 für Spanisch, 11 für Chinesisch, mit Wörtern, Phrasen, Grammatik und Übungen |
| **Grammatik** | vor jeder Lektion die Regeln mit kurzen Fragen zum Satzbau – nur zum Verstehen, ohne Punkte und ohne Karten |
| **Karten** | Wiederholung in wachsenden Abständen wie bei Anki, zum Tippen **oder** Aufdecken, auch mit eigenen Karten |
| **Üben** | Hören, Lückentexte, Übersetzen, Verben und Zahlen, für Französisch auch zufällige Sätze |
| **Lesen** | kurze Texte und Geschichten (A1–B1) in allen drei Sprachen – Wörter oder ganze Phrasen antippen, übersetzen, als Karte merken und Verben pro Person konjugieren |
| **Fehler** | landen automatisch in einem eigenen Deck und kommen wieder dran |
| **Aussprache** | über die Stimmen des Geräts, auf Wunsch langsamer |
| **Fortschritt** | Streak, Kalender der letzten vier Wochen und Sicherung als Datei |

## Loslegen

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Unit-Tests (Prüflogik, Zahlen, SRS, Konjugation)
```

Gebaut mit React, TypeScript und Vite. Die App ist eine statische Single-Page-App auf **Cloudflare Workers**.
Der Fortschritt liegt im `localStorage` und mit Login zusätzlich in **Supabase**.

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
content/fr/texts.yaml                  Kurze Texte für „Lesen“
content/es/…                           dasselbe für Spanisch
content/zh/lessons/…                   Chinesisch (keine verbs.yaml – chinesische Verben werden nicht konjugiert)
content/zh/readings.yaml               Pinyin für Wörter, die in keiner Wortliste stehen
```

Am einfachsten eine bestehende Lektion kopieren. `npm run dev` lädt bei jeder Änderung neu. Fehler (fehlende
Übersetzung, Tippfehler im Feldnamen, falsche Anzahl Lücken …) brechen Build und Deploy mit Datei und Stelle ab.

- **`id` nie ändern**: Daran hängt der gespeicherte Fortschritt. Neue Lektionen bekommen eine neue Nummer (1–999).
- **Wörter und Phrasen**: Der fremdsprachige Text ist zugleich die Karten-ID. Wer ihn ändert, setzt den Fortschritt
  dieser Karte zurück; `de`, `alt`, `deAlt` und `note` sind frei änderbar. Für Französisch prüft das
  `src/lib/course.test.ts` gegen `src/lib/fixtures/fr-card-ids.json`.
- **Grammatikfragen**: Jede Regel unter `grammar` kann eine `quiz`-Liste haben
  (`{ q: Frage, options: [ … ], answer: 0, explain: Warum }`, `answer` zählt ab 0). Sie stehen in der Einführung
  der Lektion, werden sofort erklärt und weder gewertet noch zu Karten.
- **Übungen**: Jedes Wort und jede Phrase, die in keiner Übung genau so vorkommt, wird in der Lektion automatisch abgefragt, jedes Verb
  als Tabelle. Falsches kommt am Ende noch bis zu zweimal dran, dann mit Tipp.
- **Verben**: `verbs` stehen vor der Lektion als Übersicht und werden Karten. `recap` zeigt schon bekannte Verben nur zur Erinnerung.
- **Chinesisch**: Zu jedem Wort, jeder Phrase, jedem Beispiel und jeder `listen`-/`build`-Übung gehört `py`
  (Pinyin mit Tonzeichen, Wörter mit Leerzeichen getrennt). Die Wortkacheln sind die Pinyin-Wörter. In Lücken
  und Übersetzungen nach Chinesisch Zeichen **und** Pinyin als Antwort eintragen. Getippt werden darf Pinyin mit
  Tonzeichen, mit Tonziffern (`ni3 hao3`) oder Zeichen; ohne Töne gilt es als „fast richtig“.
- **Pinyin über den Zeichen** erscheint in Übungen und Erklärungen automatisch, aus den Wortlisten und
  `content/zh/readings.yaml`. Fehlt ein Wort, nennt `npm test` es.
- **Alltagssprache**: `{ type: translate, dir: fr-fr, src: Je ne mange pas., answers: [ Je mange pas. ] }` zeigt einen korrekten
  Satz und fragt nach der lockeren Form. In `explain` gehört die deutsche Bedeutung.
- **Lesetexte** (`texts.yaml`): `glossary` gilt für alle Texte, `words` nur für einen Text und geht vor. Übersetzt wird die
  Form, wie sie im Text steht; Einträge aus mehreren Wörtern (`il y a`) werden zusammen angetippt. Ein Apostroph trennt
  (`j'` + `ai`). Auf Chinesisch steht bei jedem Wort `[Pinyin, Deutsch]`. Fehlt ein Wort, bricht der Build ab und nennt es.
- **Verben in Lesetexten** erkennt der Build an den Formen in `verbs.yaml`. Andere Formen (`était`, `c'est`) stehen in
  `texts.yaml` unter `verbs` (`était: être`, mit Zeitform `[ casser, passe ]`, `false` = kein Verb). Nur erkannte Verben lassen sich
  aus dem Text konjugieren.
- **Geschichten von anderen** brauchen `source` (Titel, Autor, Übersetzer, Link, Lizenz). Erlaubt sind nur CC BY 3.0 und 4.0;
  die App zeigt die Quelle mit dem Hinweis „bearbeitet“. Die jetzigen stammen von [African Storybook](https://africanstorybook.org).
- **Sanfter Einstieg**: `tap: true` macht eine Lektion ohne Tippen (nur `choose`, `listen`, `build`; ihre Karten werden
  aufgedeckt statt getippt). `kind: theory` erklärt nur: eine Regel pro Seite, danach ein kurzes Quiz, keine Wörter und
  keine Karten.
- Texte mit Komma, Doppelpunkt, `?` am Anfang oder nur aus Ziffern in Anführungszeichen setzen.
- Karten entstehen automatisch aus den Lektionen (`src/data/cards.ts`).
- Im Code (`src/course.ts`) steht nur, was Sprachlogik ist: Zahlwörter, Stimme, Akzenttasten, kurze Texte.
