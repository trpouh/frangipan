# Login sheet, Spanish course, YAML content

**Why:** offer saving progress right at the start, add a second language, and let lessons be written without touching code.

**Decided by Leon**
- Users are created in the Supabase dashboard for now; the app has sign-in and "Ohne Login nutzen", no sign-up.
- Spanish starts simple (6 lessons). French moves to YAML too, with identical content and progress.

**Approaches for content:** YAML in the repo (picked: readable, comments, checked at build), JSON in the repo
(fussier to write), Supabase tables (edit without deploy, but needs an editor and offline handling).

**How it works**
- `content/<lang>/` → `src/content/load.ts` validates → Vite serves it as `virtual:content/<lang>`. No YAML parser in the bundle.
- `src/course.ts` holds language logic and the active course (per device, `franigpan:lang`).
- One progress record for all courses: French ids unchanged, Spanish cards prefixed `es:`, Spanish lessons 1001+.
  So sync, merge and the database stay as they are.
- Streak, activity and the daily limit of new cards are shared between languages.
- Devices without a language choice continue with the course that has progress.

**Not included:** sign-up and password reset, random sentences ("Sätze") and clock times for Spanish, past and future tense in Spanish.

Mockups: Paper file "Französisch-App – Mockup", screens 10–13.
