# Corpus and Style Strategy for the Capoeira Sequencia App

## Executive summary

The visible attached materials already answer the most important architectural question: this app should not ingest “capoeira books” into one undifferentiated vector soup. The requirements and design docs define a **layered corpus**—ontology, lineage, coach, and renderer—while keeping the builder as the semantic authority, preserving conflict sets instead of flattening them, and treating stylization as a visual layer over a trusted motion core. They also explicitly anticipate provenance, multilingual fidelity, school sensitivity, Carybé-inspired rendering, and a single authoritative beat clock. That means the right book set is not merely “good capoeira reading”; it is a deliberately separated corpus for move names, regional history, embodied pedagogy, and visual-machinic language. fileciteturn1file0 fileciteturn1file1

My recommended **minimal viable corpus** is six books: entity["book","Learning Capoeira","greg downey 2005"], entity["book","A Street-Smart Song","nestor capoeira 2006"], entity["book","Capoeira 100","gerard taylor 2007"], entity["book","Capoeira: The History of an Afro-Brazilian Martial Art","matthias assuncao 2005"], entity["book","Ring of Liberation","j lowell lewis 1992"], and entity["book","O jogo da capoeira","carybe 1955"]. Together, they give you embodied pedagogy and malícia, street-and-media philosophy, a parsable move lexicon, Bahian/lineage history, ritual-performance grammar, and a regionally grounded visual soul. citeturn0search2turn1search0turn14search12turn9search2turn1search14turn2search3turn5search0turn5search21

If I were implementing this now, I would roll out in three steps: **minimal viable corpus** for parser and glossary, **renderer/composition layer** for traces and stylization, and only then an **accent corpus** for sonic-fiction, urban texture, and place-writing. I would also keep retrieval **hybrid**—symbolic alias tables plus sparse search plus late-interaction dense reranking—because capoeira vocabulary is school-specific, multilingual, and full of exact-match load-bearing terms that dense-only retrieval will mangle. fileciteturn1file0 fileciteturn1file1 citeturn3search0turn3search1turn3search2turn4search0turn4search1

I could directly rely on the surfaced requirements/design snippets; additional attached-text contents beyond those surfaced snippets were not fully queryable here, so any further attachment-specific detail is unspecified.

## What the visible attached texts already fix

The surfaced docs commit the product to a very specific worldview: local-first, school-specific, provenance-aware, rhythm-led, and explicitly layered. Books are enrichment, not truth; the builder is the truth source. The ontology can be broader than the animation library. Unknown-but-valid moves should surface as placeholders. And disagreement between books or schools should survive as conflict sets rather than disappearing into premature normalization. Those choices are unusually strong and, in my view, correct for capoeira. fileciteturn1file0 fileciteturn1file1

They also already imply the correct aesthetic split: pedagogy and timing belong to a deterministic motion/rhythm core, while visual style rides on top of that core. The Carybé renderer is therefore not a second semantic engine; it is a visual transformation layer. That is exactly why the corpus must be separated into “what a move is,” “where it comes from,” “how it is taught,” and “how it should look/feel when rendered.” fileciteturn1file0 fileciteturn1file1

```mermaid
flowchart LR
    A[Manuals and vocabularies] --> O[Ontology index]
    B[History and lineage texts] --> L[Lineage index]
    C[Pedagogy and philosophy] --> Cx[Coach index]
    D[Visual and choreography sources] --> R[Renderer index]
    E[Accent books] --> S[Style lexicon]

    O --> P[Parser, glossary, alias resolver]
    L --> Q[Lineage diff, conflict sets, provenance lens]
    Cx --> T[Coach voice, notes, teaching copy]
    R --> U[Trace mode, motion overlays, stylization]
    S --> V[UI tone, visual motifs, sonic mood]
```

The other decisive signal from the docs is that “100 Movements” should be interpreted as a structured illustrated movement-manual archetype, not as a vague desire for more books with lots of moves. The requirements explicitly call out **Capoeira 100** as an ontology-first ingestion source before lineage, coach, and renderer layers. fileciteturn1file0 citeturn14search12turn14search13

## Recommended book corpus

### Core books

Contribution tags below name how I would use each title inside the app: **pedagogical**, **visual**, **sonic**, and **machinic**.

1. **entity["book","Learning Capoeira","greg downey 2005"]** — The best single foundation for coach voice and embodied pedagogy. It explains how capoeira changes hearing, timing, gait, attention, and social reading, which is exactly what your app needs if it wants to sound like apprenticeship rather than glossary text. **Contribution:** pedagogical, sonic. citeturn0search2turn5search0turn5search21turn13search11

2. **entity["book","A Street-Smart Song","nestor capoeira 2006"]** — The closest direct match to your request. It braids street intelligence, philosophy, media modernity, television, ritual, and illustrated movement into one voice. This is the book that keeps the app from sounding like either a fitness tracker or a museum label. **Contribution:** pedagogical, sonic, machinic. citeturn1search0turn12search1turn12search2

3. **entity["book","Capoeira 100","gerard taylor 2007"]** — The best parser/ontology source: structured, photographic, move-level, drill-heavy, and already segmented in app-friendly ways. This is the closest thing to a machine-readable capoeira move bible in English. **Contribution:** pedagogical, visual. citeturn14search12turn14search13turn14search3turn14search0

4. **entity["book","Capoeira: The History of an Afro-Brazilian Martial Art","matthias assuncao 2005"]** — The best historical and lineage skeleton, especially for entity["state","Bahia","state, brazil"], entity["city","Salvador","bahia, brazil"], Angola/Regional differentiation, and the politics of regional formation. **Contribution:** pedagogical, regional grounding. citeturn9search2turn16search6turn16search11

5. **entity["book","Ring of Liberation","j lowell lewis 1992"]** — The best ritual-performance schema. Lewis’s split into body play, musical play, and verbal play is almost a ready-made product architecture for move explanation, song context, and verbal/social cues. **Contribution:** pedagogical, sonic. citeturn1search14turn10search2

6. **entity["book","O jogo da capoeira","carybe 1955"]** — The essential renderer seed. This is not a movement manual so much as a concise visual grammar of Bahian capoeira line, silhouette, spacing, and tempo. Modern scholarship also treats it as a counter-archive to racist ethnographic imagery. **Contribution:** visual, regional grounding. citeturn2search3turn2search6

7. **entity["book","The Little Capoeira Book","nestor capoeira 1995"]** — The best bridge between history, jogo, berimbau, teaching, and sequence logic. It is smaller and easier to operationalize than most broader capoeira books. **Contribution:** pedagogical, sonic. citeturn1search1turn13search10turn13search3

8. **entity["book","Capoeira: A Brazilian Art Form","bira almeida 1986"]** — A mestre-authored panoramic source for history, philosophy, and practice. I would use it as a corroborating “mestre layer” rather than as the primary parser source. **Contribution:** pedagogical, regional ethos. citeturn2search0turn2search22

9. **entity["book","Capoeira: Roots of the Dance-Fight-Game","nestor capoeira 2002"]** — A broader historical-cultural companion to A Street-Smart Song. Useful for balancing philosophy with a wider cultural and historical frame. **Contribution:** pedagogical, regional grounding. citeturn15search0turn15search21turn15search11

10. **entity["book","Capoeira Conditioning","gerard taylor 2012"]** — Not a style book, but excellent for drill architecture, progression, conditioning blocks, and “what do I practice next?” logic. **Contribution:** pedagogical. citeturn10search7turn13search5turn13search13

11. **entity["book","Improvisation Technologies","william forsythe 1999"]** — The strongest bridge from organic body practice to machinic/analytic motion language. Forsythe’s traced lines, inscriptions, and spatial writing are exactly the right precedent for ghost frames, trajectories, and analysis overlays. **Contribution:** visual, machinic. citeturn2search11turn8search10turn8search6turn15search23

12. **entity["book","A Choreographer's Handbook","jonathan burrows 2010"]** — The best compact source for sequencing, scores, rhythm, limitation, repetition, and style decisions. It is ideal for building editor language and suggestion logic. **Contribution:** pedagogical, machinic. citeturn2search2turn2search16turn8search22

13. **entity["book","A Beautiful Fight","esther viola kurtz 2025"]** — Essential if you want authenticity without depoliticized folklore. It brings contemporary Bahian racial politics, spirituality, and responsibility back into view and keeps the app from aestheticizing capoeira while stripping out stakes. **Contribution:** pedagogical, regional grounding. citeturn10search12turn15search15turn5search18

### Accent books

These should be **low-weight** style or motif corpora, not primary truth sources.

- **entity["book","Black Noise","tricia rose 1994"]** — Best for dense Black urban rhythm, sampling logic, and non-generic street intelligence. Use for sonic and copy accents, not ontology. citeturn6search8turn6search0
- **entity["book","More Brilliant Than the Sun","kodwo eshun 1998"]** — Best for Afrofuturist/machinic sonic vocabulary. Use sparingly to inflect the hi-tech layer without sliding into generic cyberpunk. citeturn18search1turn18search10turn17search0
- **entity["book","Bahia de Todos-os-Santos","jorge amado 1945"]** — Best for neighborhood texture, spatial mood, and the lived language of Salvador. Use to keep place present in visual and textual atmosphere. citeturn10search9turn10search13
- **entity["book","Digital Performance","steve dixon 2007"]** — Best for thinking clearly about digital doubles, virtual bodies, mediated liveness, and the representation of body/space/time. Use for renderer and interaction design, not capoeira semantics. citeturn17search2turn17search10

### Comparative table

Page numbers vary by edition; whenever pagination appears unstable or edition-specific, I prefer chapter anchors.

| Priority | Book | Author | Year | Why relevant | Recommended anchors | Est. difficulty / read time | Refs |
|---|---|---:|---:|---|---|---|---|
| Essential | Learning Capoeira | Greg Downey | 2005 | Best source for embodied learning, malícia, hearing, and apprenticeship | “Inside and Outside the Roda”; “Following in a Mestre’s Footsteps”; “Hearing the Berimbau”; “The Rogue’s Swagger”; “Closing the Body” | Advanced / 8–10 hrs | citeturn0search2turn7search11turn5search21 |
| Essential | A Street-Smart Song | Nestor Capoeira | 2006 | Best direct match for street-philosophical and media-modern tone | “Capoeira’s Role in the Space Age”; “A Type of Game for Each Berimbau Rhythm”; “About Malicia”; “The Fundamento of Capoeira”; “The Roda”; “Training with TV” | Intermediate / 7–9 hrs | citeturn1search0turn12search1turn12search2 |
| Essential | Capoeira 100 | Gerard Taylor | 2007 | Best ontology/manual source | Intro and “Using the Book”; Ginga; selected move entries; Focus Games; Useful Words and Phrases; Q&A | Beginner–Intermediate / 5–7 hrs selective | citeturn14search12turn14search3turn14search0 |
| Essential | Capoeira: The History of an Afro-Brazilian Martial Art | Matthias Röhrig Assunção | 2005 | Best historical skeleton for lineage, region, and politics | chapters on origins, Rio, Bahia, Regional, Angola, modern globalization | Advanced / 7–8 hrs | citeturn9search2turn16search6turn16search11 |
| Essential | Ring of Liberation | J. Lowell Lewis | 1992 | Best schema for body, music, and language as one system | “The Origins of Capoeira”; “Capoeira in Salvador”; “Jogar—Body Play”; “Tocar—Musical Play”; “Brincar—Verbal Play”; Laban appendix | Advanced / 7–8 hrs | citeturn1search14turn10search2 |
| Essential | O jogo da capoeira | Carybé | 1955 | Best visual seed for a Bahian renderer | entire 24-drawing sequence | Light text / 1–2 hrs | citeturn2search3turn2search6 |
| Strong core | The Little Capoeira Book | Nestor Capoeira | 1995 | Best compact bridge between game, music, and teaching | History; O Jogo; The Roda; Malicia; music/berimbau; Bimba’s sequences | Beginner–Intermediate / 4–5 hrs | citeturn1search1turn13search10 |
| Strong core | Capoeira: A Brazilian Art Form | Bira Almeida | 1986 | Mestre-grounded overview for history/philosophy/practice | chapter-level history/philosophy/practice blocks from owned edition | Intermediate / 5–6 hrs | citeturn2search0turn2search22 |
| Strong core | Capoeira: Roots of the Dance-Fight-Game | Nestor Capoeira | 2002 | Broader Nestor corpus for history and cultural framing | chapter-level historical and cultural sections; use exact pagination from owned edition | Intermediate / 9–11 hrs | citeturn15search0turn15search21 |
| Strong core | Capoeira Conditioning | Gerard Taylor | 2012 | Great for drills, conditioning, and progression logic | “Core Movements”; “Workout Menu”; “7½-Minute Maintenance Workouts” | Beginner / 3–4 hrs selective | citeturn10search7turn13search5 |
| Strong core | Improvisation Technologies | William Forsythe | 1999 / 2020s web relaunch | Best trace/overlay precedent for motion analysis | intro; “Point-Point Line”; “Rotating Inscription”; “Room Writing” | Intermediate / 2–4 hrs + video | citeturn8search10turn8search2turn15search23 |
| Strong core | A Choreographer’s Handbook | Jonathan Burrows | 2010 / 2024 rev. | Best for sequencing logic, scores, limitation, rhythm | sections on repetition, improvisation, relation, rhythm, sequencing | Intermediate / 4–5 hrs | citeturn2search2turn8search22turn2search16 |
| Strong core | A Beautiful Fight | Esther Viola Kurtz | 2025 | Contemporary Bahian ethics and racial politics | chapters on Bahian sertão, spirituality, responsibility, race/community | Intermediate / 5–6 hrs | citeturn10search12turn15search15 |

## Feeding and retrieval strategy

I would implement five ingestion passes, and I would **never** let later expressive layers overwrite earlier semantic layers. That recommendation follows directly from the visible app docs, which already separate ontology, lineage, coach, and renderer corpora while preserving builder review and conflict sets. fileciteturn1file0 fileciteturn1file1

### Ingestion order

**Pass one** should ingest move manuals and compact teaching books: *Capoeira 100*, *The Little Capoeira Book*, and selected move/drill sections from *Capoeira Conditioning*. This creates canonical move candidates, aliases, drill patterns, level tags, and move-family links. citeturn14search12turn13search10turn10search7

**Pass two** should ingest lineage/history texts: *Capoeira: The History of an Afro-Brazilian Martial Art*, *Ring of Liberation*, and *Capoeira: A Brazilian Art Form*. These should enrich entries with Angola/Regional distinctions, place, chronology, ritual expectations, and competing claims, but should not rewrite move mechanics. citeturn9search2turn10search2turn2search0

**Pass three** should ingest coach/philosophy texts: *Learning Capoeira*, *A Street-Smart Song*, and *Capoeira: Roots of the Dance-Fight-Game*. This is where the app learns how to explain, caution, correct, motivate, and frame uncertainty in a voice that sounds like an art and not a dashboard. citeturn0search2turn1search0turn15search0turn5search0turn5search21

**Pass four** should ingest renderer/composition sources: *O jogo da capoeira*, *Improvisation Technologies*, and *A Choreographer’s Handbook*. These should populate visual tokens, trace grammars, motion overlays, sequence labels, and compositional heuristics. They should never be used as authority for lineage or alias resolution. citeturn2search3turn8search10turn2search2

**Pass five** should ingest accents at very low weight: *Black Noise*, *Bahia de Todos-os-Santos*, *Digital Performance*, and—if you want a stronger Afrofuturist edge—*More Brilliant Than the Sun*. Use these for motifs, atmosphere, and metaphor, not for factual or pedagogical claims. citeturn6search8turn10search9turn17search2turn18search1

### Metadata schema and taxonomy

The visible requirements already specify much of the right metadata: corpus layer, provenance, lineage, region, interaction role, pedagogical mode, school sensitivity, and multilingual fidelity. I would formalize that with a W3C-style provenance model—**entity, activity, agent**—plus explicit rights flags and schema versions, using JSON Schema as the validation contract. fileciteturn1file0 citeturn4search0turn4search4turn4search1turn4search17

```json
{
  "schema_version": "1.0.0",
  "excerpt_id": "capoeira100.en.2007.p003-006.ginga",
  "source": {
    "title": "Capoeira 100",
    "author": "Gerard Taylor",
    "year": 2007,
    "edition": "illustrated",
    "language": "en",
    "publisher": "Blue Snake Books"
  },
  "layer": "ontology",
  "chunk_type": "move_definition",
  "region_tags": ["Brazil"],
  "lineage_tags": ["mixed"],
  "move_family": ["ginga", "base", "transition"],
  "pedagogical_mode": ["glossary", "drill"],
  "aesthetic_register": ["manual", "street"],
  "school_sensitivity": "canonical",
  "text": {
    "portuguese_terms": ["ginga"],
    "english_glosses": ["swinging base step"],
    "summary": "Foundational triangular footwork pattern."
  },
  "relations": {
    "aliases": ["jinga"],
    "prerequisites": [],
    "related_moves": ["esquiva", "au"]
  },
  "provenance": {
    "page_start": 3,
    "page_end": 6,
    "chapter_anchor": "Ginga",
    "ingestion_method": "text_extract",
    "ocr_used": false,
    "confidence": 0.98,
    "review_status": "auto_extracted"
  },
  "rights": {
    "internal_only": true,
    "allow_verbatim": false,
    "max_quote_words": 0
  }
}
```

A second, shorter object should describe the relationship between that excerpt and the builder-reviewed ontology entry.

```json
{
  "ontology_entry_id": "move.ginga",
  "proposed_by_excerpt": "capoeira100.en.2007.p003-006.ginga",
  "field_overrides": [],
  "conflict_set": [],
  "builder_review": {
    "status": "validated",
    "reviewed_at": "2026-04-19T00:00:00-07:00",
    "notes": "Alias jinga retained; duration left school-specific"
  }
}
```

My tagging taxonomy would be:

- **lineage**: Angola, Regional, Contemporânea, mixed, unknown  
- **region**: Bahia, Salvador, Rio, Recôncavo, sertão, transatlantic, global  
- **move_family**: ginga, esquiva, kick, sweep, floreio, transition, sequence, song, ritual, glossary  
- **pedagogical_mode**: imitation, scaffold, drill, correction, anecdote, parable, glossary, notation  
- **aesthetic_register**: street, ritual, archival, graphite, terreiro, phosphor, machinic  
- **provenance_confidence**: born-digital, OCR, image-linked, disputed, builder-validated. fileciteturn1file0 citeturn4search0turn4search1

### Chunking and index design

The chunking strategy should differ by layer, exactly as the requirements imply. For **ontology** texts, chunk one move, one drill, or one glossary item at a time. For **lineage** and **coach** texts, chunk one argument, one anecdote, or one scene at roughly 300–700 words. For **renderer** sources, keep image, caption, and adjacent explanation together. For **accents**, use smaller 150–400 word chunks and mark them low-authority. fileciteturn1file0

I would keep **separate indexes**: `ontology_idx`, `lineage_idx`, `coach_idx`, `renderer_idx`, and `accent_idx`. The runtime should route queries by task. “What is this move?” should hit ontology first; “How should I explain this?” should fuse coach plus lineage; “How should this look?” should hit renderer plus accents; “What are the competing names?” should surface conflict sets and provenance. That follows both the visible app requirements and the strengths of hybrid IR systems. fileciteturn1file0 fileciteturn1file1 citeturn3search0turn3search1turn3search2

For retrieval, I recommend a **symbolic+dense stack**:

- exact alias graph and school dictionary first  
- sparse retrieval for exact Portuguese and lineage terms  
- ColBERT-style late interaction as semantic reranker  
- HyDE only for messy novice notes or under-specified prompts  
- hard provenance requirement before writing factual app copy. citeturn3search0turn3search1turn3search2turn4search0turn4search1

```mermaid
erDiagram
    BOOK ||--o{ EXCERPT : contains
    EXCERPT ||--|| PROVENANCE : has
    EXCERPT ||--o{ MOVE_PROPOSAL : yields
    ONTOLOGY_ENTRY ||--o{ MOVE_PROPOSAL : receives
    ONTOLOGY_ENTRY ||--o{ CONFLICT_ENTRY : stores
    EXCERPT ||--o{ CONFLICT_ENTRY : supports
```

### Engineering shelf for motion capture, retrieval, and schema work

These are references for the **implementation team**, not for the user-facing style corpus.

| Area | Reference | Why it matters | Refs |
|---|---|---|---|
| Motion-capture discourse | *Motion Capture in Performance* | Best compact book on performance capture as a discourse of body, space, frame, and time | citeturn11search0turn11search20 |
| Movement notation | *Labanotation* | Useful for structured movement description and archival rigor | citeturn4search11turn4search15 |
| Spatial movement theory | *Choreutics* | Strong for space harmony and body-in-space grammar | citeturn11search14turn11search18 |
| Pose extraction | OpenPose paper | Practical reference for 2D body/foot keypoint extraction in authoring flows | citeturn3search3turn3search7 |
| Dense reranking | ColBERT | Late interaction is a strong fit for multilingual, exact-term-heavy move notes | citeturn3search0turn3search4 |
| Sparse lexical retrieval | SPLADE | Retains exact-match behavior while expanding sparse representations | citeturn3search1turn3search13 |
| Zero-shot retrieval fallback | HyDE | Useful when the user’s freeform note is vague or malformed | citeturn3search2turn3search6 |
| Provenance model | W3C PROV-DM | Gives robust entity/activity/agent structure for trust and reviewability | citeturn4search0turn4search4 |
| Schema/versioning | JSON Schema 2020-12 | Best current official basis for validation and dialect/version declaration | citeturn4search1turn4search17 |

## Research synthesis and technical shelf

The capoeira circle, as documented by entity["organization","UNESCO","un agency"] and entity["organization","IPHAN","brazil heritage agency"], is not just a set of movements: it is a social and ethical device in which participants learn by observation and imitation, maintain instruments and songs, and enact codes of conduct and mutual respect. That means your app should not present movement as detached biomechanics. It must braid body, music, call-and-response, and conduct into one experience. citeturn0search0turn0search5turn0search17

Downey’s work makes the same point from inside practice: capoeira learning is embodied, scaffolded, and auditory, not purely conceptual. His book and papers on imitation and listening show that the skill lies partly in learning to hear, anticipate, and sense possibilities in the roda, not merely in naming techniques. Lewis reinforces this by treating capoeira as simultaneous body play, musical play, and verbal play. In practical product terms, that means the app should coach **timing, invitation, deceit, and answer**, not just body positions. citeturn5search0turn5search21turn1search14turn10search2

Regional specificity matters because capoeira is not “Brazilian flavor” in the abstract. Assunção treats entity["country","Brazil","south america"] and especially Bahia’s role as historically formative, while Downey’s ethnography focuses on Salvador and Lewis devotes a full chapter to capoeira there. Kurtz’s recent work on backland Bahia adds a contemporary ethical and political dimension: call-and-response is not just musical form, but a structure of obligation, responsibility, and racial politics. If the app wants to feel authentic, it should feel Bahian in tempo, social density, and historical memory—not just in a few Portuguese nouns. citeturn9search2turn13search11turn10search2turn5search2turn10search12

The “street” side of your brief is best framed not as grime for its own sake but as cunning, compression, and public improvisation under pressure. Nestor’s writing explicitly moves through the streets of Salvador and Rio, the impact of television, and the place of capoeira in a media-saturated world; Rose explains how Black urban music cultures build formal invention under material constraint; and Eshun shows how technological intensity can remain Black, rhythmic, and speculative rather than defaulting to generic chrome futurism. The most successful app voice will therefore be **streetwise and exact**, not polished-luxury and not pseudo-mystical. citeturn12search1turn12search2turn6search0turn6search8turn18search1turn18search10

The “machinic” side should come from analysis, traces, timing, and digital doubles—not from cyberpunk decoration. The official Forsythe materials are ideal because they literally annotate movement with lines and inscriptions, presenting the body as a formal drawing in space. Dixon’s *Digital Performance* broadens that logic by discussing virtual bodies, avatars, doubles, and altered relations between body, space, and time. This is exactly the right precedent for a capoeira app whose hi-tech aura should emerge from confidence overlays, trajectory ghosts, multi-angle sync, and provenance layers. citeturn8search10turn8search6turn15search23turn17search2

image_group{"layout":"carousel","aspect_ratio":"16:9","query":["Carybé capoeira drawings Bahia","William Forsythe improvisation technologies movement lines","berimbau close up capoeira instrument Brazil","capoeira roda Salvador Bahia"],"num_per_query":1}

Motion-trace technology should follow the same principle. Use pose extraction methods such as OpenPose in the authoring tool, convert the result into a normalized skeleton, and then generate renderer-side traces inspired by Forsythe rather than photoreal “AI dance” effects. For archival and debugging rigor, movement notation references such as *Labanotation* and *Choreutics* are valuable even if the final user never sees them: they help keep the system honest about orientation, levels, timing, and body-in-space relations. citeturn3search3turn3search7turn4search11turn11search14turn8search10

## Product translation and rollout

### Feature mapping

| Feature | Corpus layers | What it should do | Why it fits |
|---|---|---|---|
| Lineage diff | lineage + ontology | Show school-sensitive names, definitions, and conflict sets side by side | Honors disagreement instead of flattening it fileciteturn1file0 |
| Trace mode | renderer + motion shelf | Overlay ghost arcs, body lines, and foot trajectories | Forsythe-style body-as-drawing, but grounded in capoeira timing citeturn8search10turn15search23 |
| Berimbau-first playback | coach + sonic | Let toque set entry and pace before visual detail fills in | Rhythm is structural, not decorative citeturn0search0turn5search21 |
| Mandinga view | coach + lineage | Annotate bait, invitation, trap, and delayed answer | Makes malícia legible without flattening it into “attack/defense” citeturn12search2turn5search11 |
| Street-roda mode | accent + coach | Tight UI, louder room tone, less tutorial polish, more social density | Feels lived and public, not clinical citeturn12search1turn6search0 |
| Confidence overlays | ontology + provenance | Show parse uncertainty, source layer, and review status directly in UI | Matches the visible spec’s no-silent-fallback philosophy fileciteturn1file1 |
| Provenance lens | provenance + lineage | Tap a claim to see book, chapter, page anchor, edition, and review status | Necessary for trust, especially across schools fileciteturn1file0 citeturn4search0turn4search1 |
| Drill composer | ontology + conditioning + choreography | Generate practice blocks from move family, entry/exit logic, and load | Turns corpus into actionable training structures citeturn10search7turn2search2 |

### UI language, tone, and motifs

I would make the UI voice **warm, exact, and streetwise**. It should prefer verbs like *listen*, *enter*, *answer*, *bait*, *wait*, *close*, *open*, and *change the game*. It should avoid corporate verbs like *optimize*, *unlock*, *consume*, and *maximize*. That language better matches capoeira’s ethics of response and musical action than generic sports-app phrasing. citeturn5search2turn12search2turn5search21

For visual style, I would keep the human world warm and the machine world precise. Use a palette anchored in **terreiro clay, berimbau wood, smoke charcoal, and aged paper**, with **one electric phosphor accent** reserved for parsing state, motion traces, and confidence signals. That choice aligns with the surfaced renderer spec’s “intentional aesthetic color schemes” and machine-state accent, while also staying faithful to Carybé’s line economy and Bahian warmth. fileciteturn1file0 fileciteturn1file1 citeturn2search3turn2search6

For typography, I would use a narrow grotesk or humanist sans for controls, a calmer editorial serif or humanist sans for notes and lineage text, and a monospaced face only for provenance chips, parser states, timestamps, and export/debug views. The app should feel like an annotated scorebook crossed with a street manual, not like a gaming HUD.

For sonic design, start from berimbau onset, caxixi noise, room air, claps, pandeiro edge, and the low pulse of atabaque. Add the machinic layer sparingly: spectral traces, filtered sine accents, and granular breath-like transitions only when the system is analyzing or previewing. Rose and Eshun are useful here because they show how technological intensity can still feel rhythmic, Black, and embodied rather than sterile. citeturn5search21turn6search8turn18search1

### Sample microcopy

- *Listen first. The berimbau sets the road.*
- *School-sensitive name. Tap to compare variants.*
- *Low confidence on the entry. Check the Bahia reading.*
- *Too clean. Add invitation before the answer.*
- *Hold the esquiva half a beat longer.*
- *Street mode on. Tighter frame, louder room.*
- *Trace view: show path, not just pose.*
- *This claim is provisional until builder review.*
- *Regional and Angola use differ here; open lineage diff.*
- *Good shape. Make it playable.*

### Guardrails, provenance, and QA

Because the requirements already flag legal and sourcing risk, I would treat book ingestion as an **internal authoring aid**, not a redistribution engine. Store excerpt IDs, page anchors, rights status, and quote permissions, but keep verbatim reproduction off by default. The safest pattern is short summaries, structured facts, and provenance links back to owned sources rather than long copied passages. fileciteturn1file0 citeturn4search0turn4search1

For ingestion guardrails, prefer born-digital extraction when possible; use OCR only for image-only pages; preserve the original page image reference whenever an illustration influences a move entry; and require builder review for any alias, lineage claim, or conflict-set merge generated from text extraction. That is especially important for Portuguese terms with load-bearing nuance such as *ginga*, *axé*, *mandinga*, and *malícia*. fileciteturn1file0

My minimum QA suite would include: a gold parse set built from real class notes; school-specific alias regression tests; OCR-noise perturbation tests; provenance completeness checks; conflict-set round-trips; retrieval precision on move-definition queries; and confidence calibration checks so low-confidence parses surface alternatives instead of false certainty. The surfaced docs already describe an eval harness and edit-history signal loop; that should become the backbone of corpus QA. fileciteturn1file0 fileciteturn1file1

### Rollout sequence

I recommend this rollout:

| Phase | Corpus | Goal |
|---|---|---|
| Minimal viable corpus | *Capoeira 100*, *Learning Capoeira*, *A Street-Smart Song*, Assunção, Lewis, Carybé | Get parser, glossary, coach voice, and one authentic visual register working |
| Renderer/composition layer | *The Little Capoeira Book*, *Improvisation Technologies*, *A Choreographer’s Handbook*, *Capoeira Conditioning* | Add trace mode, drill logic, and stronger sequence intelligence |
| Accent corpus | *Black Noise*, *Bahia de Todos-os-Santos*, *Digital Performance*, optional *More Brilliant Than the Sun*, plus *A Beautiful Fight* | Deepen regional atmosphere, sonic language, and political/ethical seriousness |
| Hardening | PROV-DM, JSON Schema, OpenPose, retrieval stack | Improve trust, versioning, authoring, and retrieval quality |

The main risk is drift: either toward generic cyber aesthetics or toward flattened “capoeira content” that ignores region, lineage, and ritual. The cure is the same in both cases: keep the builder authoritative, keep provenance visible, separate your indexes, and let the machine become visible only where it is genuinely useful—timing, traces, confidence, and comparison—while the human world remains warm, rhythmic, and specific to Bahia and Salvador. fileciteturn1file0 fileciteturn1file1 citeturn0search0turn0search5turn8search10turn17search2