# Book Corpus Strategy for the Capoeira Sequencia App


## Executive summary

This app is not a generic capoeira content app. It is a rhythm-first, school-aware, multi-angle, local-first system with provenance-aware book ingestion, parser confidence and alternatives, and a renderer stack that can range from minimal pedagogy to a stylized Carybé layer.

The book strategy therefore cannot be a single undifferentiated reading list. It has to be a layered corpus that separates move ontology, lineage/history, embodied pedagogy, renderer/style, and later accent material for tone and atmosphere.

The latest requirements make one rule explicit and non-negotiable: **the builder is the semantic source of truth for the school-specific ontology**. Books are an enrichment and provenance layer, never the final authority. Book-derived entries are draft proposals that the builder reviews, validates, rejects, or overrides.

The corpus should therefore be organized as **four core ingestion layers plus a fifth accent layer**:
1. **Ontology**
2. **Lineage**
3. **Coach**
4. **Renderer**
5. **Accent (post-MVP)**

That distinction matters. The product pipeline uses the first four layers directly; the accent layer is valuable, but it should come in after the parser and core ontology are stable.

The strongest initial stack remains:
- **Capoeira 100**
- **The Little Capoeira Book**
- **Learning Capoeira**
- **A Street-Smart Song**
- **Capoeira: The History of an Afro-Brazilian Martial Art**
- **Ring of Liberation**
- **O jogo da capoeira**

Those seven books give you the movement manual, bridge text, embodied pedagogy, philosophy/street intelligence, lineage/history, ritual-performance grammar, and visual seed you need for the MVP and near-post-MVP phases.

## Books to get

### Buy first
1. **Capoeira 100** - ontology manual
2. **The Little Capoeira Book** - ontology/pedagogy bridge
3. **Learning Capoeira** - embodied pedagogy and listening
4. **A Street-Smart Song** - tone, philosophy, malícia, modernity
5. **Capoeira: The History of an Afro-Brazilian Martial Art** - lineage/history skeleton
6. **Ring of Liberation** - body play, musical play, verbal play
7. **O jogo da capoeira** - renderer and visual soul

### Buy next
8. **William Forsythe: Improvisation Technologies** - trace mode, overlays, trajectories
9. **A Choreographer's Handbook** - sequencing logic, repetition, rhythm, score language
10. **Capoeira: A Brazilian Art Form** - corroborating mestre-authored layer

### Buy later / post-MVP accent layer
11. **Black Noise**
12. **More Brilliant Than the Sun**
13. **Bahia de Todos os Santos**

## Quick matrix

| Priority | Book | Layer | Primary use | Timing |
|---|---|---|---|---|
| Essential | Capoeira 100 | Ontology | Cleanest movement-manual source for move names, aliases, drills, counters, and application notes. | Buy now |
| Essential | The Little Capoeira Book | Ontology + bridge | Best bridge between move vocabulary, jogo, music, and teachable structure. | Buy now |
| Essential | Learning Capoeira | Coach | Best source for embodied pedagogy, listening, imitation, timing, and malícia as lived practice. | Buy now |
| Essential | A Street-Smart Song | Coach | Best tone-and-worldview source for street intelligence, philosophy, ritual, and modernity. | Buy now |
| Essential | Capoeira: The History of an Afro-Brazilian Martial Art | Lineage | Best scholarly frame for region, lineage, conflict, Bahia/Rio history, Bimba, and Pastinha. | Buy now |
| Essential | Ring of Liberation | Lineage | Best ritual-performance grammar for body play, musical play, verbal play, and notation bridges. | Buy now |
| Essential | O jogo da capoeira | Renderer | Best visual seed for an authentic Bahian stylized renderer and body-line language. | Buy now |
| Strong secondary | William Forsythe: Improvisation Technologies | Renderer | Best machinic/analytic movement companion for traces, overlays, trajectories, and spatial inscription. | Buy soon |
| Strong secondary | A Choreographer's Handbook | Renderer | Best compositional companion for sequencing, repetition, rhythm, style, scores, and rule systems. | Buy soon |
| Strong secondary | Capoeira: A Brazilian Art Form | Corroborating mestre layer | Useful mestre-authored corroboration for history, philosophy, and practice. | Buy later |
| Optional accent | Black Noise | Accent | Useful for dense urban rhythm, Black sonic modernity, and anti-corporate texture. | Post-MVP |
| Optional accent | More Brilliant Than the Sun | Accent | Useful for a non-generic hi-tech vocabulary and sonic-fiction intensity. | Post-MVP |
| Optional accent | Bahia de Todos os Santos | Accent | Useful for place-language, Bahian atmosphere, and neighborhood texture. | Post-MVP |

## Corpus architecture

### 1) Ontology layer
**Purpose:** move names, aliases, mechanics, counters, categories, body orientation, and short application notes.

**Primary books:**
- **Capoeira 100**
- **The Little Capoeira Book**

This layer should feed the parser-grade ontology. It is the cleanest place to extract move names, alias tables, drill structure, prerequisites, and basic relationships. It should produce structured entries, not poetic prose.

### 2) Lineage layer
**Purpose:** region, chronology, style distinctions, dispute handling, school sensitivity, ritual expectations, and histories of use.

**Primary books:**
- **Capoeira: The History of an Afro-Brazilian Martial Art**
- **Ring of Liberation**

This layer should enrich ontology entries with provenance, conflict sets, lineage tags, region tags, and historical framing. It should not overwrite move mechanics directly.

### 3) Coach layer
**Purpose:** explanatory voice, pedagogy, correction language, confidence notes, malícia, mandinga, axé, listening, and embodied learning.

**Primary books:**
- **Learning Capoeira**
- **A Street-Smart Song**

This layer should feed teacher voice, explanatory prose, microcopy, and coaching behavior. It is where the app learns how to sound like apprenticeship rather than glossary.

### 4) Renderer layer
**Purpose:** visual tokens, body-line language, trace logic, overlay behavior, sequencing language, and camera discipline.

**Primary books:**
- **O jogo da capoeira**
- **William Forsythe: Improvisation Technologies**
- **A Choreographer's Handbook**

This layer should inform the renderer and visual system. It should not change the ontology.

### 5) Accent layer (post-MVP)
**Purpose:** urban density, anti-corporate texture, hi-tech register, sonic-fiction energy, and place-language.

**Primary books:**
- **Black Noise**
- **More Brilliant Than the Sun**
- **Bahia de Todos os Santos**

This layer is valuable, but it should be applied after the parser and core ontology are stable. It is for mood, voice, sonic design, and interface atmosphere - not for core move parsing.

## Recommended books in detail

### Capoeira 100
The best movement-manual feed for ontology building. It is highly structured, photographically explicit, granular at the move level, and already subdivides content into movements, drills, focus games, glossary, and Q&A. It is the cleanest starting point for move-name extraction, aliases, prerequisites, counters, and application notes.

### The Little Capoeira Book
The best bridge text between ontology and pedagogy. It combines history, jogo, music, learning structure, movement presentation, Bimba's sequences, and the language of Angola in a form that is easier to operationalize than denser histories. It is especially useful as a second-pass normalizer after Capoeira 100.

### Learning Capoeira
The strongest single foundation text for embodied pedagogy. It explains what capoeira learning does to perception, posture, hearing, timing, and social behavior, not just what movements are called. It is the best source for an app voice that sounds like guided apprenticeship.

### A Street-Smart Song
The best direct match to the desired spirit. It links capoeira to street knowledge, media modernity, television, the space age, ritual, Candomblé, and practical malícia while still carrying songs, instruments, and illustrated movement matter. This is the book most likely to keep the app from sounding either sterile-academic or fake-mystical.

### Capoeira: The History of an Afro-Brazilian Martial Art
The best historical skeleton. It organizes the field around competing origin narratives, the Black Atlantic, Rio/Bahia social history, and the codification of Regional and Angola. It is ideal for lineage metadata, regional tags, and school-sensitive explanatory copy.

### Ring of Liberation
The best ritual-performance grammar book. Its division into origins, body play, musical play, and verbal play is almost a ready-made schema for app subsystems. It is especially useful for ritual framing, song context, verbal play, and notation bridges.

### O jogo da capoeira
The essential visual bible for a stylized renderer. It gives the shortest path to an authentic Bahian capoeira visual soul: silhouette, line economy, body emphasis, and iconic motion language.

### William Forsythe: Improvisation Technologies
The most useful non-capoeira movement text for the machinic side of the brief. It is the right companion for trace mode, ghost frames, trajectory overlays, arcs, and body-inscribed lines in space.

### A Choreographer's Handbook
The best compositional companion. It is especially useful for sequencing, repetition, rhythm, score language, constraints, style, and arrangement logic.

### Capoeira: A Brazilian Art Form
Useful as a corroborating mestre-authored reference layer. It should not be the first ingestion source, but it is valuable for cross-checking history, philosophy, and practice.

### Black Noise
A strong optional accent book for dense urban rhythm, Black sonic modernity, and interface mood.

### More Brilliant Than the Sun
A strong optional accent book for a non-generic hi-tech vocabulary and sonic-fiction intensity.

### Bahia de Todos os Santos
A strong optional accent book for neighborhood texture, place-language, and Bahian atmosphere.

## Feeding strategy for the app

### Order of ingestion
1. **Ontology pass:** start with **Capoeira 100** and **The Little Capoeira Book**.
2. **Lineage pass:** add **Assunção** and **Lewis**.
3. **Coach pass:** add **Downey** and **Nestor Capoeira**.
4. **Renderer pass:** add **Carybé**, **Forsythe**, and **Burrows**.
5. **Accent pass (post-MVP):** add **Rose**, **Eshun**, and **Amado**.

### Builder authority and merge policy
- The builder remains the semantic authority.
- Book-extracted entries are always draft proposals.
- Builder-validated data is never overwritten by ingestion.
- Conflicts between sources should be preserved as conflict sets with provenance, not flattened prematurely.
- Ontology coverage can be broader than animation coverage; known-but-unanimated moves should remain visible as flagged placeholders.

### Retrieval strategy
- Use **retrieval first, generation second**.
- Keep separate indexes for parser-grade ontology, lineage/history, coach prose, renderer/style, and accent material.
- Fuse results at runtime according to the task instead of building one slurry index.
- Use **hybrid retrieval**: symbolic alias tables plus dense embeddings.
- Symbolic rules handle synonym-rich, school-sensitive naming.
- Embeddings handle descriptive prose that explains a move without using the expected name.

### Metadata and tagging
Each excerpt should store at minimum:
- `source_title`
- `author`
- `year`
- `edition`
- `language`
- `translator`
- `source_layer` (`ontology`, `lineage`, `coach`, `renderer`, `accent`)
- `lineage` (`Angola`, `Regional`, `Contemporânea`, `mixed`, `unknown`)
- `region` (`Bahia`, `Salvador`, `Rio`, `Recôncavo`, `transatlantic`, `global`)
- `move_family`
- `interaction_role`
- `musical_context`
- `pedagogical_mode`
- `aesthetic_register`
- `provenance` (page spans, headings, image refs, ingestion date, confidence)
- `school_sensitivity` (`canonical`, `variant`, `disputed`, `school-specific`)

### Excerpt selection
- For ontology/manual texts, chunk by **one move, one drill, or one glossary item** where possible.
- For lineage and coach texts, chunk by **one argument or one scene**, usually about 300-700 words.
- For image-rich books, keep the **caption, image description, and surrounding explanation together**.
- For all load-bearing Portuguese terms, keep the **Portuguese original and English gloss in parallel fields**. Do not flatten `ginga`, `mandinga`, `malícia`, `jogo de dentro`, `toque`, or `axé` into crude English replacements.

## Translating the corpus into product expression

### Product implications
The app should not speak like a fitness tracker or a generic move database. It should speak like a coach situated at the crossroads of rhythm, risk, invitation, deception, attention, and lineage-sensitive interpretation.

### Feature implications
- **Lineage diff:** compare how a move or sequence is named, framed, or deployed across books and schools.
- **Beat-first playback:** Phase 1 can use a minimal drum cue if it helps. Later capoeira palettes can become berimbau-first, and post-MVP experimental palettes can reinterpret the same timing without changing the domain model.
- **Trace mode:** use vectors, arcs, and body-inscribed lines in space.
- **Street roda mode:** compress the interface, raise ambient room presence, and privilege call-response.
- **Mandinga view:** annotate bait, feint, shield, opening, and counter roles instead of reducing everything to attack/defense.

### UI language
Prefer verbs like:
- listen
- enter
- answer
- bait
- close
- open
- swing through
- keep low
- mark the beat
- change the game

Avoid corporate verbs like:
- consume
- unlock
- optimize
- maximize

### Sample microcopy
- Listen first. The berimbau sets the road.
- This parse is school-sensitive. Pick the version you train.
- Too clean. Add malícia: invite, wait, answer.
- Low confidence on the entry. Compare the Bahia and Senzala readings.
- You arrived early. Hold the esquiva half a beat longer.
- Street mode on: tighter frame, louder room, less polish.
- Closed body here. Do not give the head away.
- Good line. Now make it playable.

### Visual guidelines
Base the visual system on earth, charcoal, oxidized metal, and one electric accent. Let the electric accent appear only when the machine is speaking: active beat, trajectory prediction, parser confidence state, or alternative lineage branch. Keep the human world warm and porous; keep the machine world precise and spare.

### Sonic guidelines
Do not let sound palettes overwrite the capoeira timing model. The core sonic system should eventually learn from berimbau attack, pandeiro edge, claps, room air, shoe/floor friction, and the unstable energy of the roda. But sound is a presentation layer over the Beat_Clock: a minimal drum cue is acceptable for Phase 1, authentic bateria can arrive later, and post-MVP experimental palettes such as techno are valid as explicit alternate modes rather than replacements for the capoeira reference palette.

## Risks and guardrails

### False universalism
Capoeira names, relationships, and emphasis vary by school, mestre, and region. If the app collapses everything into one canonical graph too early, it becomes legible but inauthentic.

### Acrobatics without ritual
Manuals alone can over-index visible movement and under-index song, timing, ethics, verbal play, and social reading. That is why the lineage and coach books are core, not optional.

### Generic futurism
A hi-tech overlay is useful; a generic cyberpunk skin is not. The app should feel machinic because it can analyze traces, preserve provenance, compare variants, and surface uncertainty - not because it swaps Bahia for chrome.

### Ingestion drift
OCR errors, translator choices, and edition mismatch can quietly damage the ontology. Retain page provenance, edition metadata, and conflict sets from the beginning.

## Bottom line

Use the following as the working spine of the corpus strategy:

- **Ontology:** Capoeira 100, The Little Capoeira Book
- **Lineage:** Capoeira: The History of an Afro-Brazilian Martial Art, Ring of Liberation
- **Coach:** Learning Capoeira, A Street-Smart Song
- **Renderer:** O jogo da capoeira, William Forsythe: Improvisation Technologies, A Choreographer's Handbook
- **Accent (post-MVP):** Black Noise, More Brilliant Than the Sun, Bahia de Todos os Santos

That is the cleanest alignment with the latest requirements: school-specific, provenance-aware, builder-led, rhythm-first, renderer-aware, and intentionally layered.
