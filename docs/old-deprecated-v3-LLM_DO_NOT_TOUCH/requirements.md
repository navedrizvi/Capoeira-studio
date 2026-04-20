# Requirements Document — Capoeira Sequencia MVP (v4)

## Introduction

The Capoeira Sequencia MVP is a local-first capoeira movement glossary and relationship graph with a Movement Studio and pose-strip renderer attached. Its primary value is not full animation; it is constructing a structured pattern language for capoeira movement: canonical pose panels, mechanics descriptions, lineage-aware naming, source-grounded glossary entries, and typed connections between moves. A practitioner types messy after-class notes, the system parses them into graph nodes, shows the relevant canonical pose strips where available, and makes the flow relationships visible enough that the learner understands what to do at each moment and what the movement connects to.

The first shippable MVP is intentionally tiny in rendered-content scope and broad in vocabulary/graph scope. It uses the **behind-the-mestre camera** for canonical panels: a backshot practice view as if the learner is standing behind the mestre in class. First ship renders **canonical pose strips** for exactly two movements: `bencao` plus one circular kick selected by rear-view readability, with `queixada` as the default second movement and `meia_lua_de_frente` as the fallback/alternate circular candidate. Each selected movement is authored on both left and right sides. `ginga` remains the substrate/base model for stance, entry/exit reference, sequence alternation, parser recognition, and `substrate_id`, but it is not a first-ship rendered delivery artifact. Each rendered move starts with three canonical panels — entry, action/impact, and exit — and adds a fourth or fifth panel only if three panels cannot teach the movement honestly. Parser/glossary entries may still recognize other raw-note moves as unrendered placeholders. Everything else is a post-MVP release.

**Revised MVP proof target:** First ship proves a repeatable glossary-building and canonical movement-authoring pipeline, not a broad animation library. The critical path is: builder-owned or explicitly cleared source clips and descriptions → Movement Studio source ingest → MediaPipe Pose trace extraction and/or manual drafting → builder-selected canonical points → manual correction and semantic review → canonical panels plus SourceClip/ExtractedPoseTrace provenance → Move JSON and RelationshipEdge JSON drafts → behind-the-mestre projection → practitioner playback → save/load → silent WebM export. React, Zod, parser, and storage are support systems around that proof; the product risk is whether the Movement Studio lets the builder turn real source material into trustworthy glossary nodes, pose panels, and connection edges quickly enough.

**Normative domain source:** This requirements document is the single normative home for capoeira domain truth, shippability, canonical meaning, source precedence, lineage/variation policy, and the First-Ship Domain Review Rubric. Design, LLD, task, capture, and tech-stack docs may describe evidence, schema fields, or workflow hooks, but they must point back here rather than redefining those domain rules.

**First-ship product target:** This is a localhost builder-operated MVP for technically comfortable practitioners. The user runs the app from a terminal, uses Chrome, and stores sequences locally. It is not yet packaged as a general consumer-facing product, hosted service, or installer-based desktop app.

**Architecture:** TypeScript monorepo. React/Vite single-process frontend with Canvas pose-strip rendering, TypeScript pose/projection and rhythm helpers, deterministic parser running in-browser (direct import from `@capoeira/shared`), IndexedDB for saved notes, Zod schemas as the single source of truth for all data contracts. No backend process in v1 — content JSON is served as static assets by Vite. Internal builder-only Movement Studio (standalone Vite app at `tools/movement-studio/`) is a core glossary-building and pose-authoring lane: it ingests local source clips, stores SourceClip metadata, runs MediaPipe Pose drafts when useful, maps traces into the 18-joint schema, proposes candidate keyframes, supports manual correction, and authors Move/Relationship JSON. No Rust, no WASM, no compiled-language boundary in v1. Backend API (Hono or similar) is Phase 2 only if LLM parsing or hosted ingestion needs a server process. Rust/WASM engines are Phase 3+ only if continuous animation becomes worth hardening.

**Parser:** Deterministic alias resolver. Normalize whitespace, punctuation, and diacritics, preserve valid intra-alias hyphens/spaces, resolve the longest matching alias spans first, then fuzzy-match remaining unmatched spans against canonical move aliases using scaled Levenshtein tolerance `min(⌊token_length / 3⌋, 2)`. No LLM, no provider dependency, no timeout, no network latency. Parser-core execution is budgeted separately from end-to-end UX latency.

**ML is assistive, cheap, and never authoritative.** The practitioner app, renderer, and first-ship editing work without any trained model and without runtime API calls. MediaPipe Pose is core builder infrastructure inside the Movement Studio for extracting rough motion traces, 33-landmark frames, 3D-ish world landmarks, stance hints, and candidate keyframes from local source clips. It is not the semantic source of truth. LLMs or vision APIs may help draft mechanics summaries, typed graph edges, or rough pose panels during builder-only content authoring, but the target cash budget is portfolio-scale: ideally <$100 and never dependent on custom model training. Later video-to-movement or critique work may propose kinematic features, pose panels, action primitives, and critique. In every phase, builder review decides canonical content.

**Movement intelligence split:** The glossary/taxonomy and the ingestion pipeline are separate problems. The glossary describes moves independent of any pose-estimation tool: categories, aliases, lineage tags, variation axes, canonical panels, stance, beat anchors, action primitives, movement qualities, muscle-group tags, and typed relationships. The ingestion pipeline converts source clips, written descriptions, optional comic/photo panels, and extracted pose traces into draft Move/Relationship JSON that tries to satisfy that target schema. MediaPipe, HMR/SMPL, LLMs, or any later model must not dictate the taxonomy, collapse lineage variants into aliases, or silently define movement identity.

**Lineage posture:** The product is variant-aware from day one. First-ship movement content reflects the builder's school practice, which sits between Regional and contemporânea, and is grounded in cited sources plus builder validation. The MVP does not claim one universal canonical form. Ontology entries must state lineage tags, source refs, and known variations so later glossary/content work can show how shared vocabulary differs across Regional, Angola, and contemporânea as practitioners add them.

**Canonical meaning types:** "Canonical" has three distinct meanings in this project. Pedagogically canonical means a selected panel teaches a useful movement moment for first ship. Taxonomically canonical means the normalized glossary ID/name used by the parser and graph. Lineage/stylistically canonical means the builder's reviewed school-specific realization for a move. None of these means a single universal form of capoeira.

**Roadmap phases:**

1. **First shippable MVP:** Solo behind-the-mestre canonical pose-strip glossary with rendered `bencao` plus one selected circular kick (`queixada` by default; `meia_lua_de_frente` only if it is the better rear-view/readability choice), both sides, `ginga` substrate logic without rendered ginga delivery, core Movement Studio for source clips/MediaPipe traces/manual correction/connection authoring, raw-note glossary/ontology seed for additional moves, a small human-reviewed relationship graph seed, one toque, deterministic in-browser parser, chip correction, local save/load via IndexedDB, one notes field, warnings, minimal beat cue for panel stepping, and Chrome silent WebM export of the pose-strip/beat-stepped view. TypeScript-only. No backend process. Additional rendered moves, relationships, and views are promoted one by one after the authoring pipeline proves repeatable.
2. **Content and UX expansion:** Batched move additions, fuller graph/glossary browser, LLM-assisted description extraction, edge suggestions, richer notes, multi-angle pose strips, optional interpolated animation between panels, aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, and source-validated Mestre Bimba preset combinations.
3. **Rust/WASM engines:** Rust motion-core and rhythm-core for cross-client determinism, headless rendering, golden-vector CI.
4. **Jogo and synchronization:** P2 rendering, SyncBlocks, InteractionWindows, Jogo view grid.
5. **Sound release:** Web Audio bateria, per-instrument controls, audio-bearing export.
6. **Corpus and stylization:** MovementCritiqueModel automation, automated book ingestion, and optional stylized renderer work. Do not train a Carybé-style model without a separate legal/source assessment.

**First-Ship Domain Review Rubric — specific checkpoints:**
1. **Stance and base:** feet placement, weight distribution, stance width match the technique.
2. **Guard continuity and counterbalance:** guard behavior is reviewed as a capoeira teaching heuristic, not a rigid wrist-height law. Hands/arms should preserve functional guard, counterbalance, and school-appropriate shape unless the technique explicitly changes or drops guard.
3. **Weight transfer:** visible weight shift on the correct beat, not just foot placement. Weight transfer direction matches the technique.
4. **Ground contact:** feet contact the ground plane at the right moments; no floating or sinking.
5. **Canonical point and panel clarity:** builder-identified video points and exported panels match a teachable movement moment, not just a visually interesting frame. Entry, action/impact, and exit are the required first-pass points. Extra points/panels are added when three cannot teach the movement honestly.
6. **Mechanical truth:** a rendered move is not shippable merely because a practitioner can recognize or name it from the behind-the-mestre view. It must preserve the move's intended initiation, support-leg behavior, hip path, weight transfer, guard behavior, groundedness, and recovery.
7. **Pedagogical panel rationale:** each exported first-ship panel records what it teaches, why that moment is canonical for first ship, and which mechanical truth it preserves.
8. **Rhythm alignment:** canonical panel timing aligns with São Bento Grande de Regional beat structure, and the technique's strike, squat, sweep, or weight-change moment lands on its authored beat anchor when a beat anchor exists.
9. **Behind-the-mestre readability without overfitting:** the shipping technique is useful from the backshot practice camera — stance width, torso rotation, guard, groundedness, weight transfer, and left/right side are visible enough for drilling. Rear-view readability is necessary but insufficient: side and front-oblique validation must confirm that the panels preserve the move's mechanics, not just a convincing rear silhouette. First-ship UI does not add alternate views to rescue readability; if a move does not teach honestly from the behind-the-mestre view, do not ship it as rendered content yet.
10. **Technique identity:** a capoeira practitioner watching the stick figure would identify the correct move name, but identity alone does not satisfy the rubric.
11. **Ginga-side appropriateness:** techniques enter from the correct left/right ginga half and exit into the next expected half. Consecutive pose strips must not imply every movement fires from the same stance unless the sequence explicitly requests that.
12. **Flow/connection literacy:** rendered panels make the contrast between the linear `bencao` and selected circular kick visible, and glossary entries expose how moves connect even when a move has no rendering yet. Movement connections are a primary human-authored asset: the builder may author reviewed edges between rendered or unrendered glossary nodes when source evidence and school knowledge support them. Do not invent a fake edge between the selected rendered pair; do preserve honest natural-follow, same-side/switch-side, feint, counter, escape, setup, family, and variation relationships when the builder can defend them.
13. **Groundedness:** panels show low center of gravity, level change, and floor relationship without floating or sinking.

**Behind-the-mestre camera justification:** The MVP shipping camera is the learning-behind-the-mestre view: the learner watches from behind the person ahead, like following a mestre in class, which makes stance width, guard, weight transfer, torso rotation, directional stepping, and left/right side readable for basic drilling. This is the only first-ship UI angle. The builder still captures side and front-oblique reference now because multi-angle footage is hard to recreate later and is valuable for validation, correction, future multi-view, future reconstruction, and any later training corpus.

**Canonical source precedence:** First-ship movement geometry follows this authority order:
1. Builder-owned or explicitly cleared video footage is the highest authority for joint positioning, weight transfer, panel selection, timing, left/right validation, groundedness, and manual correction.
2. Builder-identified canonical points in those videos define the authoritative pedagogical moments: entry, action/impact, exit, and any extra point needed to teach the move honestly.
3. Builder manual correction overrides pose extraction output.
4. Books support naming, lineage notes, mechanics summaries, and semantic cross-checking, but they are not geometry authority.
5. Historical artwork supports aesthetic inspiration, composition, motion rhythm, and stylization research only. It is not canonical geometry.

**First-ship capture protocol:** For each selected rendered movement (`bencao` plus the selected circular kick) and each side, capture 5–10 repetitions from three angles: behind-the-mestre, side profile, and front/3-quarter front. Include at least one slow controlled repetition per side for canonical panel extraction and normal-speed repetitions for rhythm/flow validation. Use the Sony a7R III on a tripod or stand, clear lighting, whole-body framing, and a 50mm-equivalent lens when possible; 35mm equivalent is acceptable. Avoid ultra-wide distortion, handheld footage, low light, and extreme telephoto framing. Store raw footage, manifests, or stable local references under `content/capture/{move_id}/{rear,side,front_oblique}/` and never overwrite original takes. First ship does not require synchronized multi-camera timing, lens calibration, or reconstruction. The three angles are independent reference captures, not a calibrated multi-view computer-vision system.

---

## Effort Estimation

Estimates are in **builder-days**. S = 1–2 days, M = 3–5 days, L = 6–10 days.

**First shippable MVP: ~24–40 builder-days.** Two rendered movements are the primary rendered target: `bencao` and one selected circular kick, each authored on both sides as canonical pose strips. The budget covers Zod schemas, TS pose/projection/rhythm helpers, ginga substrate logic, three-angle capture, Movement Studio source ingestion and pose-trace drafting, one toque, four first-ship rendered artifacts, a small human-reviewed relationship graph seed, raw-note glossary/ontology seed, deterministic parser, chip editor, minimal beat cue, behind-the-mestre pose-strip playback, save/load, Chrome silent WebM export with tempo override, WarningsPanel, and targeted unit + property tests. This budget assumes MediaPipe helps produce draft traces/keyframe suggestions, but the builder still performs the semantic and rubric loop by hand.

The schedule-critical proof is not parser or renderer completion; it is whether one side of one move can be captured, reviewed, corrected, and accepted as a trustworthy teaching artifact quickly enough to repeat for the remaining sides.

The primary implementation lane is the builder plus a high-capability coding/review model chosen per slice. Local agents, Codex, Google AI Pro, or other tools may be used depending on task risk, cost, and fit.

**Performance budget:**
| Metric | Target | Notes |
|--------|--------|-------|
| Parser core latency | < 10ms | Deterministic alias resolution only, no network |
| Parse UI state update | < 75ms | Store update, warning derivation, and chip model creation |
| Chip-strip layout/render | < 150ms | React render and layout on first-ship prompt sizes |
| Optional first preview compute | < 150ms | First projected pose-strip panel or placeholder preview after parse |
| First frame after Play | < 1s | TS engine, no WASM cold start |
| WebM export | ≤ sequence duration at export tempo + 5s | Browser MediaRecorder, silent |
| Frame rate | 30 fps | Canvas 2D pose-strip stepping/export target; continuous animation is not required |
| Beat cue sync | perceptually aligned to BeatClock | Preview cue only; export remains silent |

End-to-end perceived parse time, including state update, chip layout, warnings, and optional first preview compute, should remain under 500ms for first-ship inputs. The remaining budget is slack for browser scheduling and GC; dev timing overlay must report the components separately.

---

## Glossary

- **Sequencia**: A choreographed sequence of capoeira moves played to a specific toque
- **Move**: A named capoeira technique / graph node with glossary metadata, variation axes, and optional canonical pose-strip data
- **Pose**: A 3D skeleton snapshot with 18 joints (index-based identity via `JOINT_NAMES` constant) plus `hip_world: Vec3`. Units are meters. Joint coordinates are hip-local: Hip is local origin and all joints are relative to Hip. `hip_world` places that hip-local skeleton in a shared world frame so cocorinha, rasteira, bênção weight transfer, and groundedness remain visible across panels. The world frame is y-up, ground plane at `world_y = 0`, x lateral, and z forward from the player's starting orientation. The 18th joint (Chest/Sternum) sits between Hip and Neck for waist rotation, which is core to ginga.
- **Canonical_Point**: A builder-selected timestamp/frame in a captured reference asset that marks a pedagogically meaningful movement moment, such as `entry`, `impact`, or `exit`. Canonical points are the source-of-truth decisions; MediaPipe trace drafts, manual authoring, and correction turn them into canonical panels.
- **Canonical_Panel**: A culturally/pedagogically meaningful Pose at a specific phase of a Move, such as `entry`, `chamber`, `impact`, `sweep`, `low_point`, or `exit`. Panels are derived from builder-identified canonical points and are the MVP rendering primitive.
- **Keyframe**: A Pose at a beat offset used by later interpolation/animation. In the MVP, canonical panels may also carry beat offsets, but full in-between animation is not required.
- **Relationship_Edge**: A first-class typed graph edge between moves, variants, transitions, or combinations. The schema supports connection, tactical, family, and variation relationships. First ship authors a small reviewed graph seed without forcing any one edge between the two rendered moves.
- **Connection_Edge / MoveConnection**: A Relationship_Edge focused on move-to-move literacy. Supported relationship kinds include `natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`, `variation_of`, `lineage_variant_of`, `prerequisite_of`, `responds_to`, `sets_up`, `sets_up_from`, and `same_family`. First ship treats these edges as core glossary content, but only builder-reviewed edges appear as trusted connections.
- **SourceClip**: A source video segment or local reference used by the Movement Studio. It records URI/path/reference, ownership or permission posture, guessed move, lineage tags, camera view, quality, optional segment bounds, and notes. Third-party clips may exist as reference-only metadata unless rights are explicitly cleared for pose extraction.
- **ExtractedPoseTrace**: A Movement Studio artifact produced from a SourceClip by a pose-estimation pass such as MediaPipe Pose Landmarker. It stores timestamps, raw 33-landmark trace data, mapped 18-joint draft poses, model/version metadata, confidence/visibility summaries, and normalization notes. It is draft evidence, not canonical movement identity.
- **Combination**: A named/cultural sequence of moves and relationships, such as a drill or Bimba sequência. First ship may define the schema but does not need complete preset combinations.
- **Toque**: A rhythmic pattern defining meter, tempo range, and per-instrument beat events. First ship uses São Bento Grande de Regional with a default tempo of 100 BPM and a documented 80–120 BPM practice range.
- **Ontology**: The vocabulary of move tokens with canonical names, aliases, categories, and metadata
- **Action_Primitive**: A controlled glossary tag for movement mechanics such as `weight_shift`, `hip_rotation`, `knee_chamber`, `leg_extension`, `pivot`, `spin_entry`, `guard_counterbalance`, `level_drop`, `hand_support`, or `recovery_to_ginga`
- **Movement_Quality**: A controlled glossary tag for effort/shape descriptors such as `smooth`, `sharp`, `grounded`, `airy`, `compact`, `extended`, `circular`, or `linear`
- **Muscle_Group_Tag**: A controlled glossary tag for likely loaded muscle groups, e.g. `hip_flexors`, `glutes`, `quadriceps`, `hamstrings`, `adductors`, `abductors`, `core_rotators`, `calves`, `ankle_stabilizers`, `shoulder_stabilizers`, and `wrist_loading`. This is not EMG or precise activation data.
- **Pose_Rendering_Engine**: TypeScript module producing deterministic projected panels via bone-length enforcement and behind-the-mestre projection. Continuous interpolation is optional/post-MVP.
- **Ginga_Substrate**: Builder-reviewed base stance model for `left_forward` and `right_forward` half-stances, default alternation, and rendered-move entry/exit reference. It is not counted as a first-ship rendered Move artifact.
- **Rhythm_Engine**: TypeScript module producing beat-event streams from toque patterns
- **Parser**: Deterministic fuzzy matcher. Normalize input → resolve longest alias spans first → fuzzy-match remaining unmatched spans via Levenshtein. No LLM in v1.
- **Behind_Mestre_View**: backshot practice camera behind and slightly above the capoeirista, as if learning behind the mestre
- **First_Ship_Domain_Review_Rubric**: Quality bar for first-ship movement content — see rubric in Introduction
- **MovementCritiqueModel**: Post-MVP movement-domain ML layer for local critique
- **Movement_Studio**: Internal builder-only authoring studio at `tools/movement-studio/`. It ingests SourceClips, runs MediaPipe Pose drafts, normalizes traces, proposes keyframes/beat anchors/stance hints, supports manual joint correction, compares multi-angle/multi-clip evidence, and authors Move/Relationship JSON for builder review.
- **Beat_Clock**: Single authoritative timing reference for all playback subscribers
- **Minimal_Beat_Cue**: First-ship Web Audio click/thump driven by BeatClock so movement is not practiced in silence. It is not the full bateria, is disabled/mutable by the user, and is intentionally omitted from first-ship WebM export.
- **Schema**: Zod schemas are the single source of truth. `z.infer<T>` produces TypeScript types. No generated files, no CI diff gates.

---

## Not Doing (Explicit Rejections)

1. User accounts, login, profiles
2. Cloud sync (local-first only)
3. Mobile UI (desktop browser only)
4. User-facing sequence import from video. Internal builder-only local video ingestion via `tools/movement-studio` is included for content authoring, but practitioners do not import videos into the first-ship product flow.
5. Collaborative editing
6. Real-time motion tracking / webcam pose estimation
7. Competition scoring
8. General fitness features

## Not In First Ship

1. Full audio system (authentic Web Audio bateria, per-instrument controls, audio-bearing export)
2. Multi-angle or jogo mode (mirror/OTS/side/overhead views, P2 rendering, SyncBlocks)
3. Automated book ingestion, Carybé-style model training, general-purpose user-facing authoring UI, full glossary, suggestions, Phase 2 eval harness
4. Rendered/animated content expansion beyond `bencao` and the selected circular kick on both sides. Larger expansion includes rendered ginga, martelo, queixada or meia-lua de frente if not selected, armada, aú, negativa, chapa, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, and source-validated Mestre Bimba combination presets.
5. LLM-based parser
6. Rust/WASM engines
7. CLI toolkit (logic lives in TS modules; CLIs extractable later)
8. InteractionWindow, SyncBlock, p2_moves, NoteType enum, TimestampedNote, SessionNote, SuggestionPayload — these schema types ship when their features ship
9. MP4/GIF export (post-MVP share-format upgrades; WebM is the first-ship format, MP4 is higher priority than GIF)
10. Fully automatic video-to-Move ingestion, automatic transition generation, custom capoeira pose-model training, EMG-level muscle activation claims, or OpenSim-style biomechanical simulation. Movement Studio may extract pose traces and suggest candidate panels/edges, but first ship remains builder-authored and reviewed.

---

## Functional Requirements

### Req 1: Reference Corpus, Movement Studio, and Canonical Pose-Strip Authoring

**Effort: M/L.** Video/text/image-first corpus + Movement Studio assisted pose-strip and connection authoring for `bencao` plus one selected circular kick, both sides. This is the main schedule risk because each movement requires source ingest, trace extraction, source review, canonical panel selection, camera/view calibration, beat/phase anchoring, connection authoring, and human iteration. Full continuous animation is out of MVP.

**Acceptance Criteria:**
1. Reference corpus includes curated source notes, capture notes, and builder-selected canonical point notes for `ginga` substrate, `bencao`, and the selected circular kick. "Both sides" means each rendered movement ships as two side-specific pose-strip artifacts, named by entry/kicking-side convention such as `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. Programmatic mirroring is not a runtime behavior in first ship; if mirroring is used as an authoring shortcut, the mirrored side is still exported as its own reviewed pose strip and the corpus note records `mirrored_from`.
2. Movement Studio authoring converts builder-owned or explicitly cleared clips plus supporting written descriptions and optional still/comic references into SourceClip records, ExtractedPoseTrace drafts, OntologyEntry fields, RelationshipEdge candidates, and canonical pose panels with builder review.
3. Alias fields preserve true synonyms, common school forms, and stable shorthand only. Dirty raw-note spellings and typos are parser correction cases, not ontology aliases. For example, real spelling/name variants can be aliases, while messy note forms such as missing diacritics, transposed letters, or phonetic approximations must resolve through fuzzy/correction tests without being treated as canonical aliases.
4. Provenance metadata stored for every claim and reference asset. Video provenance records `builder_owned` or explicit permission/license status, capture angle, date, and usage posture. Book-grounded claims store source, author, page/section, and rights posture.
5. LLM output is draft-only until builder validates.
6. Every rendered move passes the First-Ship Domain Review Rubric via close human iteration loop. Recognizability from the rear view is not enough; the rendered side must preserve the move's intended mechanics.
7. Every rendered Move carries `canonical_panels: CanonicalPanel[]` metadata derived from builder-identified canonical points in the reference capture asset. Each first-ship exported panel includes `source_point_ref` metadata pointing to a stable `capture_asset_id`, angle, side, timestamp or frame number, and rationale. Each panel's `teaching_note` or corpus note also records what the panel teaches, why the moment is canonical for first ship, and which mechanical truth it preserves. Capture asset IDs are resolved to file paths, links, or local manifests in the reference corpus/capture manifest so Move JSON does not depend on brittle literal file paths. Minimum panels: exactly `entry`, one action panel such as `impact`/`sweep`/`low_point`, and `exit` for first pass. Add a fourth or fifth panel only when the builder confirms three canonical points cannot teach the movement honestly. Ginga substrate carries reviewed half-stance/weight-transfer reference panels but does not ship as a rendered Move artifact.
8. Every rendered Move may carry `beat_anchors: BeatAnchor[]` metadata for visible actions (`strike`, `squat`, `sweep`, or `weight_change`) so meaningful panels can be stepped on downbeats or authored beat positions. Beat anchors support later animation, but MVP rendering is panel-first.
9. Movement Studio (internal builder-only authoring UI, Phase 1.5) supports source clip registration, local video loading, MediaPipe Pose JS trace extraction, manual pose-panel creation, candidate keyframe suggestions, multi-clip comparison, canonical panel correction, and relationship-edge drafting. This is a standalone Vite app at `tools/movement-studio/`, launched with `npm run dev -w tools/movement-studio`. It is not user-facing. Extracted poses and suggested edges are draft evidence — builder reviews and adjusts every rendered move and trusted connection. ML is assistive, not authoritative. This is distinct from the post-MVP general-purpose user-facing authoring UI (R11).
10. MediaPipe validation gate: first run a hand-draft baseline in the manual-adjust workflow, then compare MediaPipe-assisted extraction on the same movement side. Keep MediaPipe in the first-ship Studio lane as a trace/keyframe-suggestion aid only when it produces useful SourceClip/ExtractedPoseTrace evidence and shortens correction time for at least one rendered movement side. If results are ambiguous, preserve the Movement Studio but reduce MediaPipe to optional trace-inspection tooling for that move rather than blocking the MVP.
11. Manual authority fallback rule: if manual authoring is faster than extraction plus correction for the first two rendered movements, manual correction becomes the MVP default inside Movement Studio. Do not spend MVP time pursuing automatic extraction quality after manual authoring proves cheaper. The Studio still remains core because it owns source provenance, canonical point decisions, panel correction, and relationship authoring.
12. Movement selection is fixed in shape, with one mandatory linear kick and one selected circular kick: `bencao` must render in first ship, and the second rendered movement defaults to `queixada` unless the builder selects `meia_lua_de_frente` as the better rear-view circular candidate. Raw-note frequency snapshot from `docs/raw-notes-input.md` informs glossary seed and parser fixtures, not rendered movement selection. `finta/feint` remains a modifier/annotation, not a standalone rendered movement in first ship.
13. Movement differentiation gate: before finalizing the second rendered movement, the builder must compare rear-view pose strips for `queixada` and `meia_lua_de_frente`. If the selected circular kick collapses visually into another candidate or does not stay clearly distinguishable from `bencao` in the behind-the-mestre view, replace the second movement rather than shipping ambiguous panels. `bencao` is the required fallback linear anchor for visual contrast.
14. Other recognizable raw-note terms SHALL be included in the first ontology/glossary/parser seed with `has_rendering: false`, unless the builder marks them too uncertain to normalize. Initial glossary-only candidates include `au`, `chapa`, `negativa`, `gancho`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia`; `bencao` is rendered, not glossary-only.
15. First-ship video/image/text authoring uses existing tools only. Do not train a capoeira-specific pose, panel, or critique model. If MediaPipe or a vision API does not produce useful drafts for a movement, keep manual-adjust authoring and use the extracted trace only as optional evidence/debugging.
16. Canonical geometry must prefer builder-owned or explicitly cleared video over books or third-party images. Third-party instructional videos may inform mechanics notes only unless usage rights are confirmed. Copyrighted illustrations, book scans, museum images, and historical artwork must not be traced, extracted as geometry, or shipped as product assets.
17. Capture includes three angles now even though first-ship UI uses only behind-the-mestre. Side profile is the correction authority for weight transfer, chamber, extension, balance, center-of-gravity changes, and groundedness. Front/3-quarter front supports guard, crossing paths, torso shape, and rotation validation. First ship does not require synchronized multi-camera timing or calibrated reconstruction; each angle is an independent reference capture.
18. Movement Studio and corpus notes must preserve the builder's canonical point decisions: `capture_asset_id`, angle, side, timestamp or frame number, canonical kind, short rationale, and whether that point became an exported panel. These decisions are part of the core UX and review surface, not hidden metadata.
19. First-ship rendered Move JSON files must have non-null `source_point_ref` on every exported canonical panel. Substrate/reference panels and post-MVP imported legacy content may use null only when no video point exists.
20. Do not ship a move that only appears correct from the rear view. Side and front-oblique validation must confirm support-leg behavior, hip path, weight transfer, guard timing, groundedness, and recovery before `BuilderValidated`.
21. SourceClip records must distinguish builder-owned/cleared clips from third-party reference-only clips. Third-party videos, including open web libraries, may seed glossary notes and connection hypotheses, but they must not be bulk-scraped, redistributed, or treated as cleared ML training data without explicit permission or licensing review.
22. ExtractedPoseTrace records must retain enough metadata to audit the draft: model name/version, source clip ID, frame timestamps, raw 33-landmark availability, mapped 18-joint draft availability, confidence/visibility summary, and normalization notes. The Move JSON stores reviewed canonical panels, not raw trace blobs.
23. The first-ship Studio may ingest videos from diverse angles and practitioners. It should support comparison/reconciliation, not automatic merging. Multi-angle clips inform correction and future multi-view rendering; first-ship practitioner playback still shows only the behind-the-mestre view.

### Req 2: Ontology and Movement Connection Graph

**Effort: M/L.** This is the durable product asset. Rendered panels make the graph inspectable; they are not the whole product.

**Acceptance Criteria:**
1. Ontology includes rendered entries for `bencao` and the selected circular kick, a parser-recognized unrendered/substrate entry for `ginga`, plus stretch/glossary entries for recognizable moves from `docs/raw-notes-input.md`, with canonical names, aliases, categories, mechanics summaries, source refs or raw-note provenance, lineage posture, non-empty `lineage_tags`, `has_rendering`, and `variation_axes` where a token is a variant rather than a synonym.
2. Every alias and canonical name resolves to the correct canonical ID.
3. Fuzzy match uses the scaled tolerance in Req 6 and ranks suggestions by edit distance ascending.
4. Unknown tokens produce unresolved spans, never silent substitutions.
5. Conflict sets between sources preserved with provenance.
6. First-ship rendered content must load only when `review_status` is `BuilderValidated`. `AutoExtracted` or uncertain raw-note entries may exist only as unrendered glossary/parser placeholders until the builder validates them.
7. First-ship aliases SHALL keep semantic aliases separate from fuzzy typo handling. Raw spellings from `docs/raw-notes-input.md` are used in parser fixtures, but they do not automatically become aliases. Normalized glossary terms may later map to multiple school-specific realizations; aliases must not prematurely collapse meaningful lineage or stylistic variation.
8. *Capoeira 100* is an acceptable first-ship naming spine for the builder's Regional/contemporânea school context. Entries that use Taylor naming must say so in `source_refs`. It is not a geometry authority.
9. For each rendered movement, mechanics summary must name the exact builder-lineage form and side behavior before pose-strip JSON is authored. `finta/feint` tokens SHALL be preserved as parser annotations/modifiers when present, not as standalone first-ship Move JSON.
10. First-ship relationship edges are required as a small graph seed, but no specific edge is forced between the two rendered moves. If the rendered pair is `queixada` plus `meia_lua_de_frente`, include one builder-authored `same_family` edge. If the rendered pair is `bencao` plus a circular kick, do not force `same_family`; either omit that pair's relationship or add only a separately justified edge after explicit builder review. The graph seed may include reviewed edges among rendered and unrendered glossary entries when raw notes, source clips, or builder knowledge support them.
11. RelationshipEdge entries are first-class content with their own IDs, `from_id`, `to_id`, `kind`, `lineage_tags`, `source_refs`, `review_status`, `confidence_level`, and optional `rationale`. `confidence_level` is one of `canonical`, `common`, `school_specific`, or `experimental`; it describes domain confidence, not parser confidence.
12. Post-MVP glossary expansion adds controlled vocabulary fields for action primitives, movement qualities, and likely loaded muscle groups. Muscle tags are builder-assigned taxonomy, not automatic ML output and not EMG-level muscle activation. Kinematic analysis may later suggest tags, but builder review owns them.
13. The glossary schema must remain independent from any single pose-estimation model. MediaPipe/HMR/SMPL outputs are ingestion inputs; OntologyEntry and RelationshipEdge vocabulary is the product's domain model and must preserve variation rather than flattening school-specific forms into one alias bucket.
14. Relationship kinds include connection-specific forms (`natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`) alongside taxonomy/source forms (`variation_of`, `lineage_variant_of`, `prerequisite_of`, `responds_to`, `sets_up`, `sets_up_from`, `same_family`). Use the most specific honest kind; do not overload `same_family` for flow or tactical edges.
15. Movement Studio must support drafting or editing relationship edges while reviewing a move, because connections are part of glossary construction rather than a separate late-stage metadata chore.

### Req 3: Pose Rendering Engine

**Effort: S/M.** TypeScript module. Bone-length enforcement, behind-the-mestre projection, canonical panel stepping. 18-joint hip-local skeleton with `hip_world`. Continuous interpolation is preserved as roadmap work, not an MVP dependency.

**Acceptance Criteria:**
1. `panelAt(move, panelIdOrIndex)` returns a valid 18-joint Pose for any canonical panel in a rendered move.
2. Optional `poseAt(move, beatOffset)` may interpolate between panels if implemented cheaply, but MVP success does not require continuous animation.
3. Bone-length enforcement: after correction, every bone matches canonical length within 0.001 meters.
4. Deterministic within a single JS runtime: identical inputs → identical output. No randomness, no mutable state. Cross-engine determinism (TS ≡ Rust/WASM) is a Phase 3 concern with golden-vector tolerance, not a v1 guarantee.
5. Sequence panel stepping: sequence preview/export can advance through canonical panels in beat order. Boundary blending is not required in MVP.
6. If interpolation is implemented, it interpolates both hip-local joints and `hip_world`. Bone-length enforcement runs on hip-local joints; `hip_world` is preserved/interpolated as the world-frame placement of the Hip.
7. Behind-the-mestre projection: `computeNormalizationBox(poses, camera)` converts each pose to world-space joints (`pose.hip_world + joint`) and computes a stable bounding box once per move preview or sequence session. The box spans all canonical panels or representative sampled poses for that move/sequence; it MUST NOT be computed from each pose independently. `projectPose(pose, camera, box)` produces 18 normalized [0,1] 2D coordinate pairs using that precomputed box. Preview, playback, and export MUST use the identical sampling policy and normalization logic for the same loaded artifact. Recomputing the box for an export session is allowed only when it produces equivalent framing. No per-frame recomputation, no hidden mutable state.
8. V1 defines three stance labels: `left_forward`, `right_forward`, and `paralela`. The first-ship authored moves use the two canonical ginga half-stances for entry/exit, but `paralela` is included now to avoid schema churn when neutral/even-foot entries arrive. Every rendered Move declares `entry_stance` and `exit_stance`; Sequence carries `substrate_id: 'ginga'` and `initial_stance` with default `left_forward`; sequence panel stepping carries a stance-state bit and alternates by default from that initial side when the stance is a ginga half. This is required for technique identity, not deferred polish.
9. The one-move pipeline proof is a movement-authoring proof before UI build-out: it must take one side of `bencao` or the selected circular kick from captured/hand-drafted reference through canonical point selection, canonical panels, Move JSON validation, behind-the-mestre projection, and preview/export sampling. Ginga substrate half-stances must exist before this proof, but rendered ginga is not the gate.
10. Moves may support per-segment easing metadata so later interpolation can phrase windup, strike/squat/sweep, and recovery differently. Easing segments must be monotonic, bounded by `[0, duration_beats]`, non-overlapping, and have `start_beat < end_beat`. MVP panel stepping does not need to consume easing.
11. Beat anchors must be bounded by `duration_beats`. A beat anchor should land exactly on a canonical panel beat unless it explicitly sets `allow_interpolated: true` for future interpolation.

### Req 4: Rhythm Engine

**Effort: S.** TypeScript module. Beat-event generation, BeatClock timing math.

**Acceptance Criteria:**
1. `generateBeatEvents(toque, tempoBpm, beatRange)` returns deterministic sorted events.
2. BeatClock: `beatToMs(b) = b * msPerBeat`, round-trip within 1e-9.
3. Typed stroke validation per instrument at schema parse time via Zod. `validateToque` handles structural/semantic consistency only (bar_length, event bounds, instrument presence) — it does NOT re-check stroke enum values.
4. Allowed strokes use Portuguese capoeira terms: atabaque (`tom`, `tapa`, `base`, `fechado`), berimbau (`dobrao`, `solta`, `presa`), pandeiro (`grave`, `tapa`, `platinela`). Caxixi is not a berimbau stroke; berimbau events may carry `caxixi_accent: boolean`.

### Req 5: 18-Joint Skeleton

**Effort: S.** Index-based identity via `JOINT_NAMES` constant. No `id` field on individual joints.

**Acceptance Criteria:**
1. `JOINT_NAMES`: Head, Neck, Chest, LeftShoulder, RightShoulder, LeftElbow, RightElbow, LeftWrist, RightWrist, Hip, LeftHip, RightHip, LeftKnee, RightKnee, LeftAnkle, RightAnkle, LeftFoot, RightFoot.
2. Chest sits between Neck and Hip in bone topology for waist rotation.
3. 17 bone connections.
4. Pose validation rejects arrays with length ≠ 18.
5. Pose validation requires `hip_world: Vec3`. Hip-local `joints[Hip]` remains `{ x: 0, y: 0, z: 0 }` after content authoring and bone enforcement.

### Req 6: Deterministic Parser

**Effort: S.** No LLM. Normalize input, preserve valid alias shapes, resolve longest alias spans first, then fuzzy-match unmatched spans against aliases.

**Acceptance Criteria:**
1. Exact alias match → confidence 1.0.
2. Fuzzy match with Levenshtein distance ≤ `min(⌊token_length / 3⌋, 2)` → confidence based on edit distance. This prevents short tokens (3–4 chars) from matching too broadly.
3. Multi-word and hyphenated aliases remain matchable after normalization.
4. No match → unresolved span preserved in output.
5. No timeout, no retries, no network dependency.
6. Parser-core execution completes synchronously in < 10ms.
7. Parser fixtures include `jinga` resolving to substrate/glossary `ginga`, `bencao` and the selected circular kick resolving through exact aliases, the unselected circular candidate resolving as `has_rendering: false` unless promoted, and representative raw-note typos resolving through fuzzy/correction handling. Recognized but unrendered moves may resolve as placeholders until promoted.
8. Deterministic tie-break in two tiers. **Exact tier** (confidence 1.0): longest matching span > canonical ID lexical order. **Fuzzy tier** (confidence < 1.0): longest matching span > lower edit distance > canonical ID lexical order. Exact always beats fuzzy. Output is stable regardless of ontology load order.
9. Normalization strips Portuguese diacritics before matching, so `bênção`/`bencao`, `rolê`/`role`, and `sequência`/`sequencia` resolve identically while preserving the user's original text in annotations.
10. Builder-approved raw-note correction fixtures may map noisy phrases to canonical IDs without turning those phrases into ontology aliases. Corrections are deterministic, versioned test data; they preserve the original text in annotations and receive confidence < 1.0.

### Req 7: Typed Beat Event Strokes

**Effort: S.** Replace `note: string` with typed stroke enums per instrument.

Beat events are schema-validated using instrument-specific note types; invalid strokes are rejected by Zod validation before runtime generation.

**Acceptance Criteria:**
1. `AtabaqueStroke = 'tom' | 'tapa' | 'base' | 'fechado'`
2. `BerimbauStroke = 'dobrao' | 'solta' | 'presa'`
3. `PandeiroStroke = 'grave' | 'tapa' | 'platinela'`
4. Invalid strokes rejected at schema validation, not at runtime.
5. `ToqueSchema` uses instrument-specific event schemas, not a generic `note: string` field.
6. `BerimbauBeatEvent` includes `caxixi_accent: boolean`; caxixi is modeled as rattle texture/accent, not as a stroke enum value.

### Req 8: Zod Schema Pipeline

**Effort: S.** Zod schemas define all data contracts. Types via `z.infer`. No generated files.

**Acceptance Criteria:**
1. One `packages/shared/src/schemas/` directory with all Zod schemas.
2. `z.infer<typeof PoseSchema>` produces the TypeScript Pose type.
3. No generated files checked into git.
4. Schema round-trip: parse → serialize → parse produces identical instance.
5. V1 uses one lockstep `APP_SCHEMA_VERSION`. Every persisted or content schema's `schema_version` must equal the current app schema version. Saved data with any mismatched nested schema version is rejected with `schema_version_mismatch`; no auto-migration in first ship.
6. Golden-vector fixture drift fails `npm test` in v1 and blocks merge. The fixtures later become Phase 3 TS/Rust/WASM equivalence vectors, but they are already enforced against the TypeScript implementation.
7. Golden-vector updates require a documented regeneration command and human review of fixture diffs before commit. Blind fixture regeneration is not an acceptable fix for failing tests.
8. `paralela` stance is schema-supported but not first-ship authored content. Add schema round-trip tests for Move and Sequence examples using `paralela` entry/exit so the first Phase 2 consumer does not discover basic validation bugs.
9. SourceClip and ExtractedPoseTrace schemas validate Movement Studio source provenance and draft pose data separately from reviewed Move JSON. Move JSON must not be the only place where raw-source and extraction metadata can live.

### Req 9: Sequence Editor and Chip Correction

**Effort: M.** Chip-based UI for reviewing, reordering, swapping, inserting, and deleting moves.

**Acceptance Criteria:**
1. Each MoveChip shows canonical name and confidence indicator.
2. Low-confidence chips (`<= 0.70`) have warning-color border.
3. Clicking a chip shows inline pose-strip preview.
4. Swap, reorder, insert, delete operations update the sequence.
5. Edit history tracked with precise semantics: `swap` replaces the move at `position` with `new_move_id`; `reorder` moves the existing chip from `position` to `to_position`; `insert` inserts `new_move_id` at `position`; `delete` removes `old_move_id` at `position`; `update_ref_props` records edits to an existing chip. `update_ref_props.old_props` and `new_props` are schema-narrowed to the editable MoveRef fields `stance_side`, `annotations`, and `confidence` rather than arbitrary records.

### Req 10: Behind-the-Mestre Playback

**Effort: M.** Single Canvas with the behind-the-mestre stick-figure rendering driven by PlaybackEngine, plus a minimal BeatClock-driven audio cue for practice timing.

**Acceptance Criteria:**
1. Play/pause/scrub controls.
2. Beat position indicator visible during playback.
3. First frame renders < 1s after pressing Play.
4. 30 fps target.
5. Ground plane shadow line.
6. Downbeat flash using phosphor accent color.
7. Minimal beat cue plays on preview/playback by default at gain `0.3` (about -10.5 dB) and can be muted or adjusted. It is a timing cue, not an authentic bateria, and first-ship WebM export remains silent.
8. Audio cue and visual downbeat flash schedule from the same BeatClock tick, not independent rAF timing, so click/flash sync stays perceptually tight.

### Req 11: Stick Figure Renderer

**Effort: M.** Canvas 2D with variable line thickness, earth-tone palette, phosphor accent for machine state only.

**Acceptance Criteria:**
1. Background: aged paper `#E8DDC7`.
2. Player 1 warm palette: terreiro clay `#8B3A1F`, berimbau wood `#6B4226`.
3. Phosphor accent `#C4F54A` reserved for machine-state indicators only.
4. Variable line width per body region.
5. Rounded joint markers with subtle shadow.
6. CVD-safe P1/P2 differentiation via luminance contrast.

### Req 12: Save/Load with Notes

**Effort: S.** IndexedDB storage with StorageBackend interface. One freeform notes textarea.

**Acceptance Criteria:**
1. `LibraryEntry` has `notes: string` (not a complex note system).
2. Save/load/list/delete/export/import via StorageBackend interface backed by IndexedDB.
3. Saved sequences retrievable after page reload.
4. `edit_history` is capped at 100 entries per LibraryEntry. Oldest entries are dropped on save. This prevents unbounded growth in persisted data.
5. Exports (WebM files) are downloaded directly — not stored in IndexedDB.
6. Each save writes one `LibraryEntry` in one IndexedDB transaction. IndexedDB transaction atomicity is the v1 atomic-save guarantee: no partial writes; failed transactions surface `save_failure`.
7. Library backup/share supports "export library as JSON" and "import library from JSON." Import validates lockstep `APP_SCHEMA_VERSION` for all entries before writing, then writes the full import in one IndexedDB transaction. Failed imports surface `save_failure` or `schema_version_mismatch` and must not partially import a library.
8. First launch seeds 1–2 builder-authored example LibraryEntry JSONs so the empty library shows a working example before the user types. At least one seed should look like a real after-class note: messy, 6–10 moves/tokens, and at least one typo or fuzzy correction. Because first ship only renders `bencao` plus one selected circular kick, this seed intentionally includes recognized `no_rendering` placeholders, including `ginga` if shown as a chip, to demonstrate honest partial coverage; include a short seed comment/note that placeholders are expected. These are ordinary demonstrator sequências, not Mestre Bimba presets.

### Req 13: Video Export

**Effort: S.** Silent WebM video via MediaRecorder with tempo override.

**Acceptance Criteria:**
1. Export captures the behind-the-mestre Canvas frames as WebM video via MediaRecorder. `canvas.captureStream(30)` is a browser hint, not a hard guarantee; dev instrumentation records actual encoded frame rate.
2. Export dialog lets user set tempo (BPM) for the exported video, independent of the playback tempo used during editing.
3. Export tempo override applies only to the export job. It does not mutate the loaded sequence, the current playback tempo, or any editor state.
4. WebM export completes in ≤ (sequence duration at export tempo + 5s overhead). Export UI shows estimated duration before the user confirms.
5. Silent export in first ship. Exported video still includes the visual downbeat flash/beat indicator so the clip carries a visible tempo cue.
6. Download triggers automatically.
7. Export filename convention is `{sequence_name}_{toque_id}_{tempo_bpm}bpm_{YYYYMMDD_HHmmss}.webm`, e.g. `my-sequencia_sbgr_120bpm_20260420_183045.webm`.
8. MP4 is the post-MVP share-format upgrade after WebM because Instagram, WhatsApp, and TikTok handle it better. GIF export is a lower-priority easy add after MP4, not a first-ship blocker.

### Req 14: WarningsPanel

**Effort: S.** Single zustand store + single WarningsPanel component.

**Acceptance Criteria:**
1. Warning kinds: `low_confidence_parse`, `unresolved_parse`, `no_rendering`, `missing_relationship`, `export_failure`, `incomplete_toque_pattern`, `save_failure`, `ontology_load_failure`, `toque_load_failure`, `schema_version_mismatch`, `stance_override`.
2. Every anomaly pushes a Warning to the store.
3. WarningsPanel renders all active warnings.
4. No toast notifications, no console-only warnings that bypass the store.
5. "Move not found" or "move has no rendered panels" maps to `no_rendering` warning kind. The renderer shows a placeholder for that move; the rest of the sequence remains visible and editable.
6. Unresolved parse spans (no alias match found) map to `unresolved_parse` warning kind. The chip strip shows the raw span text; the warning includes the unresolved text and its position in the input.
7. Explicit same-side stance overrides that break default alternation map to `stance_override` warning kind. They are allowed when user-authored, but visible.
8. Missing expected graph edges map to `missing_relationship` only when the UI expected to show a specifically configured first-ship relationship for the selected rendered pair but no RelationshipEdge exists. Do not warn for every unrendered placeholder adjacency, and do not require a `same_family` edge for `bencao` plus a circular kick. This is informational, not a hard playback failure.

### Req 15: Simplified Ops

**Effort: S.** One branch per slice. `npm test` before merge. Human review on anything user-facing.

**Acceptance Criteria:**
1. PR workflow: branch → implement → test → review → merge.
2. Human review required for: content changes, UX changes, schema changes.
3. `npm test` and `tsc --noEmit` must pass before merge.

---

## Roadmap — Preserved, Not Deleted

Every cut feature remains here with its original acceptance criteria. These do NOT influence v1 schema, interfaces, or implementation.

### R1: LLM-Based Parser (Phase 2)
LLMProvider interface with OllamaProvider and HostedProvider. Structured output via Zod schema. 5s timeout, 3 retries. Confidence merging between fuzzy pre-processing and LLM output. Provider-unavailable → 503 with `llm_unavailable` warning.

### R2: Rust/WASM Engines (Phase 3)
Rust `motion-core` and `rhythm-core` as source of truth. WASM adapters for browser. Golden-vector CI tests enforce TS ≡ Rust equivalence within 1e-6 absolute / 1e-9 relative tolerance. TypeScript engines become reference for migration testing.

### R3: Jogo Mode and SyncBlocks (Phase 4)
Two-player rendering. SyncBlock timing alignment (±1ms). InteractionWindows with threat joints and typical responses. P2 move independence property. View grid with synchronized camera angles.

### R4: Sound Release (Phase 5)
Web Audio synthesis with per-instrument recipes. AudioBackend interface with SynthAudioBackend and SampleAudioBackend. Per-instrument mute/volume. Offline audio render for export. Audio-visual sync < 10ms.

### R5: MovementCritiqueModel (Phase 6)
Local movement-domain ML layer. Structured critique output: issue, evidence, affected panels/joints/beats, confidence, source refs, suggested revision, and flow/relationship concerns. Movement_Domain_Learnings store. Advisory only — builder approval required.

### R6: Automated Book Ingestion (Phase 6)
Six-pass layered ingestion: ontology spine → movement domain → relationship graph → lineage → coach → renderer/stylization. Conflict set preservation. PROV-DM provenance. Builder review queue. Book text and images are never shipped verbatim; summaries and panels remain original/builder-authored.

### R7: Carybé Renderer (Phase 6+)
Optional stylized renderer inspired by capoeira study art, not an MVP feature. Any Carybé-specific training/rendering requires a separate legal/sourcing assessment before training. Fallback remains the stick-figure pose strip.

### R8: Multi-Angle Views (Phase 2)
Mirror, SideProfile, OverTheShoulder, Overhead projections. View grid with synchronized playback.

### R9: Suggestion Engine (Phase 2)
Heuristic first, ML upgrade later. Uses RelationshipEdge graph, variation axes, exit→entry pose compatibility, category transition rules, and saved combination patterns. Cold-start gate: N ≥ 10 saved sequences or enough builder-authored edges to make suggestions honest.

### R10: Eval Harness (Phase 2)
Gold corpus of 20+ labeled prompt-expected pairs. Per-move accuracy, sequence-level accuracy, confidence calibration. CI regression tracking.

### R11: General-Purpose User-Facing Authoring UI (Phase 2)
Visual draggable-joint Canvas for creating canonical pose panels and, later, animation keyframes. Relationship edge authoring and schema validation inline. This is a user-facing tool for broader move creation and editing — distinct from the internal builder-only pose-strip authoring tool.

### R12: Complex Notes System (Phase 2)
NoteType enum (Solo, Jogo with p1/p2 notes). TimestampedNote with beat position. SessionNote for standalone practice notes.

### R13: CLI Toolkit (Phase 3)
Rust CLIs: cli-validate, cli-timeline, cli-project, cli-pose-at-beat. TS CLIs: parse, eval-parse, library-list, library-save. JSON in/out, exit 0/1/2.

### R14: Full Ops Apparatus (when scale demands)
Filesystem-authoritative human gates. Three-lane review (local agents, Google AI Pro, Codex). Worktree-per-task workflow. Task ledger with ready/active/review/blocked queues. Task class prefixes. UX-0 through UX-4 gates. BE-0 through BE-5 gates.

### R15: Content Expansion (Phase 2+)
10–15+ rendered moves, 4 toques, 100–150 ontology entries, and a richer RelationshipEdge graph. Batched move additions may include rendered ginga, martelo, the unselected circular kick, armada, aú, negativa, chapa, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, and rabo-de-arraia, depending on what reads honestly from canonical panels and what later multi-angle work unlocks. Add source-validated Combination entries for Mestre Bimba's numbered sequências as part of Phase 2+ content expansion, once the expanded movement vocabulary can represent them honestly. The exact unlock order depends on `bencao`, the selected circular kick, and later additions; do not claim a preset sequência is representable until every named movement is rendered or clearly flagged as `no_rendering`. Longer term, the glossary becomes variant-aware: common moves can show Regional, Angola, and contemporânea forms side by side, with source refs and user/community additions over time. Unsupported moves may appear as clearly flagged `no_rendering` placeholders, never as incorrect substitutions.

### R16: Movement Glossary Intelligence + Video-to-Move Ingestion (Phase 2+ / Phase 6)
Design the target glossary taxonomy first, then build ingestion to hit it. The movement intelligence layer separates: (A) glossary taxonomy — action primitives, movement qualities, likely loaded muscle groups, lineage variants, variation axes, stance/entry/exit, canonical panels, beat anchors, and typed relationships; (B) ingestion pipeline — written description + source clips + optional comic/photo panels + ExtractedPoseTrace data to draft Move, RelationshipEdge, and eventually Transition JSON. Muscles are controlled human-reviewed tags, not measured activation. First ship implements the local Movement Studio as the seed of this pipeline. Post-MVP expands it from two rendered moves into broader canonical-panel extraction and relationship authoring for standing moves (`ginga`, `bencao`, `martelo`, `chapa`, `queixada`, `armada`, `meia_lua_de_frente`) before ground/inversion movements (`au`, `negativa`, `role`, `esquivas`, `queda_de_rins`, `meia_lua_de_compasso`). Use cheap existing tools first: LLM structured extraction for descriptions, vision API only when useful for panel drafting, MediaPipe Pose for standing video traces, later HMR2/4D-Humans or equivalent SMPL-based fitters for inversion/ground clips, One-Euro smoothing, manual or click-track beat alignment, curve simplification for optional animation keyframes, and builder review as the final gate. Do not train custom capoeira pose/panel/critique models until the project has enough owned, labeled data and a proven need.

### R17: Authored Transitions and Continuous Animation (Phase 2+)
Transitions are preserved as a product-vision feature but are not MVP scope. A Transition is a first-class connector between two Moves or variants with its own canonical panels, optional animation keyframes, beat anchors, easing, lineage tags, source refs, and review status. Sequence playback may later compose substrate ginga + Move panels + authored Transition panels + optional interpolation. Automatic transition generation is explicitly not first ship.
