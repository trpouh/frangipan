# Reading: select phrases, add cards, conjugate, stories in all languages

**Why:** words and phrases met while reading should become cards without retyping, and there should be more to read.

**Decided by Leon**
- Several words can be selected; words and phrases become cards; verbs become conjugation cards, also single persons.
- Design approved in Paper ("Französisch-App – Mockup", screens 16–20).
- Same for Spanish and Chinese as far as the grammar allows.

**How it works**
- Tap a word, tap its neighbour to extend, tap an end word to shorten, tap elsewhere to start again (`src/lib/selection.ts`).
  Picked over dragging / native selection, which clash with scrolling and the phone's copy menu.
- "Als Karte" opens the normal card form, prefilled with the word-by-word German. No translation service: phrases are corrected by hand.
- The build marks verbs in texts using verbs.yaml (`src/content/load.ts`). Other forms (imparfait, "c'est") are listed under `verbs:` in texts.yaml.
- Conjugation cards from a text use the ids of the lesson cards, so a later lesson does not create them twice.
- Spanish has only the present tense, Chinese has no conjugation; Chinese words carry pinyin (`[pinyin, German]`).
- Stories are adapted from African Storybook (CC BY only, no NC). Author, translator, licence and "bearbeitet" are shown.
  Literary past (passé simple) is rewritten. A1/A2/B1 are our own estimates.
