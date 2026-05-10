# Requirements Document — Capoeira Sequencia MVP (v2)

## Introduction

The Capoeira Sequencia MVP is a local-first web application that lets capoeira practitioners capture, visualize, iterate on, and share class-note sequences of capoeira moves. A practitioner types a sequencia in freeform natural language — the messy shorthand scribbled after class to capture what their mestre showed that day — and the system parses it into a structured sequence, renders it as beat-correct single-player behind-the-mestre stick-figure animation, and lets the user iterate visually until the rendering matches the remembered lesson. Sequences are saved to a personal library with one freeform notes field and exported as shareable video clips.

The first shippable MVP is intentionally tiny in animation scope and broad in vocabulary scope. It uses the **behind-the-mestre camera**: a backshot practice view as if the learner is standing behind the mestre in class. First ship animates **ginga plus two builder-selected basic kicks, each authored on both left and right sides**. The exact two kicks are chosen during content authoring from the simplest useful basics; parser/glossary entries may still recognize other raw-note moves as unanimated placeholders. Everything else is a post-MVP release.

**First-ship product target:** This is a localhost builder-operated MVP for technically comfortable practitioners. The user runs the app from a terminal, uses Chrome, and stores sequences locally. It is not yet packaged as a general consumer-facing product, hosted service, or installer-based desktop app.

**Architecture:** TypeScript monorepo. React/Vite single-process frontend with Canvas rendering, TypeScript motion and rhythm engines, deterministic parser running in-browser (direct import from `@capoeira/shared`), IndexedDB for library storage, Zod schemas as the single source of truth for all data contracts. No backend process in v1 — content JSON is served as static assets by Vite. Internal builder-only pose extraction tool (standalone Vite app at `tools/pose-extractor/`) included in first ship as a content-authoring accelerator. No Rust, no WASM, no compiled-language boundary in v1. Backend API (Hono or similar) is Phase 2 when LLM parsing needs a server process. Rust/WASM engines are Phase 3.

**Parser:** Deterministic alias resolver. Normalize whitespace, punctuation, and diacritics, preserve valid intra-alias hyphens/spaces, resolve the longest matching alias spans first, then fuzzy-match remaining unmatched spans against canonical move aliases using scaled Levenshtein tolerance `min(⌊token_length / 3⌋, 2)`. No LLM, no provider dependency, no timeout, no network latency. Parser-core execution is budgeted separately from end-to-end UX latency.

**ML is assistive, never authoritative.** The stick-figure renderer and first-ship editing work without any trained model. LLMs may help summarize book mechanics and propose rough keyframes during content authoring. Later, the MovementCritiqueModel and video-to-movement pipeline may propose kinematic features, keyframes, action primitives, and critique. In every phase, builder review decides canonical content.

**Movement intelligence split:** The glossary/taxonomy and the video ingestion pipeline are separate problems. The glossary describes moves independent of any pose-estimation tool: categories, aliases, lineage tags, stance, beat anchors, action primitives, movement qualities, and muscle-group tags. The ingestion pipeline converts video into draft Move JSON and draft annotations that try to satisfy that target schema. MediaPipe or any later model must not dictate the taxonomy.

**Lineage posture:** The product is variant-aware from day one. First-ship movement content reflects the builder's school practice, which sits between Regional and contemporânea, and is grounded in cited sources plus builder validation. The MVP does not claim one universal canonical form. Ontology entries must state lineage tags, source refs, and known variations so later glossary/content work can show how shared vocabulary differs across Regional, Angola, and contemporânea as practitioners add them.

**Roadmap phases:**

1. **First shippable MVP:** Solo behind-the-mestre graphics loop with `ginga` plus two builder-selected basic kicks, both sides, raw-note glossary/ontology seed for additional moves, one toque, first ontology, deterministic in-browser parser, chip correction, local save/load via IndexedDB, one notes field, warnings, minimal beat cue in preview, Chrome silent WebM video export with tempo override. TypeScript-only. No backend process. Additional animated moves are promoted one by one after the first loop feels useful.
2. **Content and UX expansion:** Batched move additions, fuller glossary, LLM-based parser (requires backend API), suggestions, richer notes, multi-angle solo views, aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, and source-validated Mestre Bimba preset sequências.
3. **Rust/WASM engines:** Rust motion-core and rhythm-core for cross-client determinism, headless rendering, golden-vector CI.
4. **Jogo and synchronization:** P2 rendering, SyncBlocks, InteractionWindows, Jogo view grid.
5. **Sound release:** Web Audio bateria, per-instrument controls, audio-bearing export.
6. **Corpus and stylization:** MovementCritiqueModel automation, automated book ingestion, Carybé training/rendering.

**Gold Regional Standard rubric — specific checkpoints:**
1. **Stance and base:** feet placement, weight distribution, stance width match the technique.
2. **Guard continuity:** hands stay in guard through transitions unless the technique explicitly drops guard. Guard position means wrists above waist level.
3. **Weight transfer:** visible weight shift on the correct beat, not just foot placement. Weight transfer direction matches the technique.
4. **Ground contact:** feet contact the ground plane at the right moments; no floating or sinking.
5. **Entry/exit shape:** starting and ending body positions match the canonical technique. Entry pose of move N+1 is compatible with exit pose of move N.
6. **Rhythm alignment:** keyframe timing aligns with São Bento Grande de Regional beat structure, and the technique's strike, squat, sweep, or weight-change moment lands on its authored beat anchor.
7. **Behind-the-mestre readability:** the technique is useful from the backshot practice camera — stance width, torso rotation, guard, groundedness, weight transfer, and left/right side are visible enough for drilling. The MVP does not add extra angles to rescue readability; if a move does not teach well from this view, do not animate it yet.
8. **Technique identity:** a capoeira practitioner watching the stick figure would identify the correct move name.
9. **Ginga-side appropriateness:** techniques enter from the correct left/right ginga half and exit into the next expected half. Consecutive moves must not all fire from the same stance unless the sequence explicitly requests that.
10. **Phrasing and groundedness:** motion is not linearly flat or bouncy; windup, strike/squat/sweep, and recovery have deliberate easing, low center of gravity, and visible floor relationship.

**Behind-the-mestre camera justification:** The MVP camera is the learning-behind-the-mestre view: the learner watches from behind the person ahead, like following a mestre in class, which makes stance width, guard, weight transfer, torso rotation, directional stepping, and left/right side readable for basic drilling. This is the only MVP angle. The product can add other views later, but first ship succeeds or fails on this one teaching view.

---

## Effort Estimation

Estimates are in **builder-days**. S = 1–2 days, M = 3–5 days, L = 6–10 days.

**First shippable MVP: ~30–50 builder-days.** Three basics are the primary target: `ginga` plus two human-aided basic kicks authored on both sides. The budget covers Zod schemas, TS motion/rhythm engines, ginga-in-browser proof, one toque, five first-ship Move JSON artifacts (`ginga` + two side-specific Move JSONs per selected kick), raw-note glossary/ontology seed, deterministic parser, chip editor, minimal beat cue, behind-the-mestre playback, save/load, Chrome silent WebM video export with tempo override, WarningsPanel, and targeted unit + property tests. This budget assumes the internal authoring tool helps but the builder still performs the rubric loop by hand.

The primary implementation lane is the builder plus a high-capability coding/review model chosen per slice. Local agents, Codex, Google AI Pro, or other tools may be used depending on task risk, cost, and fit.

**Performance budget:**
| Metric | Target | Notes |
|--------|--------|-------|
| Parser core latency | < 10ms | Deterministic alias resolution only, no network |
| Parse UI state update | < 75ms | Store update, warning derivation, and chip model creation |
| Chip-strip layout/render | < 150ms | React render and layout on first-ship prompt sizes |
| Optional first preview compute | < 150ms | First projected pose or placeholder preview after parse |
| First frame after Play | < 1s | TS engine, no WASM cold start |
| WebM export | ≤ sequence duration at export tempo + 5s | Browser MediaRecorder, silent |
| Frame rate | 30 fps | Canvas 2D stick figure |
| Beat cue sync | perceptually aligned to BeatClock | Preview cue only; export remains silent |

End-to-end perceived parse time, including state update, chip layout, warnings, and optional first preview compute, should remain under 500ms for first-ship inputs. The remaining budget is slack for browser scheduling and GC; dev timing overlay must report the components separately.

---

## Glossary

- **Sequencia**: A choreographed sequence of capoeira moves played to a specific toque
- **Move**: A named capoeira technique with keyframe-based motion data and duration in beats
- **Pose**: A 3D skeleton snapshot with 18 joints (index-based identity via `JOINT_NAMES` constant) plus `hip_world: Vec3`. Units are meters. Joint coordinates are hip-local: Hip is local origin and all joints are relative to Hip. `hip_world` places that hip-local skeleton in a shared world frame so cocorinha, rasteira, bênção weight transfer, and groundedness remain visible across keyframes. The world frame is y-up, ground plane at `world_y = 0`, x lateral, and z forward from the player's starting orientation. The 18th joint (Chest/Sternum) sits between Hip and Neck for waist rotation, which is core to ginga.
- **Keyframe**: A Pose at a specific beat offset within a Move
- **Toque**: A rhythmic pattern defining meter, tempo range, and per-instrument beat events. First ship uses São Bento Grande de Regional with a default tempo of 100 BPM and a documented 80–120 BPM practice range.
- **Ontology**: The vocabulary of move tokens with canonical names, aliases, categories, and metadata
- **Action_Primitive**: A controlled glossary tag for movement mechanics such as `weight_shift`, `hip_rotation`, `knee_chamber`, `leg_extension`, `pivot`, `spin_entry`, `guard_counterbalance`, `level_drop`, `hand_support`, or `recovery_to_ginga`
- **Movement_Quality**: A controlled glossary tag for effort/shape descriptors such as `smooth`, `sharp`, `grounded`, `airy`, `compact`, `extended`, `circular`, or `linear`
- **Muscle_Group_Tag**: A controlled glossary tag for likely loaded muscle groups, e.g. `hip_flexors`, `glutes`, `quadriceps`, `hamstrings`, `adductors`, `abductors`, `core_rotators`, `calves`, `ankle_stabilizers`, `shoulder_stabilizers`, and `wrist_loading`. This is not EMG or precise activation data.
- **Motion_Engine**: TypeScript module producing deterministic 3D poses via cubic Hermite interpolation and bone-length enforcement
- **Rhythm_Engine**: TypeScript module producing beat-event streams from toque patterns
- **Parser**: Deterministic fuzzy matcher. Normalize input → resolve longest alias spans first → fuzzy-match remaining unmatched spans via Levenshtein. No LLM in v1.
- **Behind_Mestre_View**: backshot practice camera behind and slightly above the capoeirista, as if learning behind the mestre
- **Gold_Regional_Standard**: Quality bar for movement content — see rubric in Introduction
- **MovementCritiqueModel**: Post-MVP movement-domain ML layer for local critique
- **Beat_Clock**: Single authoritative timing reference for all playback subscribers
- **Minimal_Beat_Cue**: First-ship Web Audio click/thump driven by BeatClock so movement is not practiced in silence. It is not the full bateria, is disabled/mutable by the user, and is intentionally omitted from first-ship WebM export.
- **Schema**: Zod schemas are the single source of truth. `z.infer<T>` produces TypeScript types. No generated files, no CI diff gates.

---

## Not Doing (Explicit Rejections)

1. User accounts, login, profiles
2. Cloud sync (local-first only)
3. Mobile UI (desktop browser only)
4. User-facing sequence import from video. Internal builder-only local video ingestion via `tools/pose-extractor` is included for content authoring, but practitioners do not import videos into the first-ship product flow.
5. Collaborative editing
6. Real-time motion tracking / webcam pose estimation
7. Competition scoring
8. General fitness features

## Not In First Ship

1. Full audio system (authentic Web Audio bateria, per-instrument controls, audio-bearing export)
2. Multi-angle or jogo mode (mirror/OTS/side/overhead views, P2 rendering, SyncBlocks)
3. Automated book ingestion, Carybé, general-purpose user-facing authoring UI, full glossary, suggestions, Phase 2 eval harness
4. Animated content expansion beyond `ginga` plus the first two selected kicks. Larger expansion includes aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, and source-validated Mestre Bimba sequência presets.
5. LLM-based parser
6. Rust/WASM engines
7. CLI toolkit (logic lives in TS modules; CLIs extractable later)
8. InteractionWindow, SyncBlock, p2_moves, NoteType enum, TimestampedNote, SessionNote, SuggestionPayload — these schema types ship when their features ship
9. MP4/GIF export (post-MVP share-format upgrades; WebM is the first-ship format, MP4 is higher priority than GIF)
10. Fully automatic video-to-Move ingestion, custom capoeira pose-model training, EMG-level muscle activation claims, or OpenSim-style biomechanical simulation. Post-MVP movement intelligence may suggest kinematics and controlled tags, but first ship remains builder-authored and reviewed.

---

## Functional Requirements

### Req 1: Reference Corpus and Book-Grounded Authoring

**Effort: L.** Manual corpus + video-assisted move authoring for `ginga` plus two selected basic kicks, both sides. This is the main schedule risk because each movement requires source review, keyframe authoring, camera calibration, beat anchoring, and human iteration.

**Acceptance Criteria:**
1. Reference corpus includes curated source notes for `ginga` and the two selected basic kicks. "Both sides" means each selected kick ships as two side-specific Move JSON artifacts, named by entry/kicking-side convention such as `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. Programmatic mirroring is not a runtime behavior in first ship; if mirroring is used as an authoring shortcut, the mirrored side is still exported as its own reviewed Move JSON and the corpus note records `mirrored_from`.
2. Book-grounded authoring converts notes into OntologyEntry fields and Move keyframes with builder review.
3. Alias fields preserve true synonyms, common school forms, and stable shorthand only. Dirty raw-note spellings and typos are parser correction cases, not ontology aliases. For example, real spelling/name variants can be aliases, while messy note forms such as missing diacritics, transposed letters, or phonetic approximations must resolve through fuzzy/correction tests without being treated as canonical aliases.
4. Provenance metadata stored for every book-grounded claim (source, author, page/section, rights posture).
5. LLM output is draft-only until builder validates.
6. Every animated move passes the Gold Regional Standard rubric via close human iteration loop.
7. Every Move carries `beat_anchors: BeatAnchor[]` metadata for visible actions (`strike`, `squat`, `sweep`, or `weight_change`) so meaningful moments land on downbeats or authored beat positions. Ginga uses multiple `weight_change` anchors because it has two weight transfers per bar.
8. Pose extraction tool (internal builder-only authoring UI, Phase 1.75) uses MediaPipe Pose JS to extract keyframes from local video clips of capoeira moves. This is a standalone Vite app at `tools/pose-extractor/`, launched with `npm run dev -w tools/pose-extractor`, included in first ship as a content-authoring accelerator. It is not user-facing. Extracted poses are draft keyframes — builder reviews and adjusts every move. ML is assistive, not authoritative. This is distinct from the post-MVP general-purpose authoring UI (R11), which is a user-facing visual editor for creating Move data from scratch.
9. Pose-extractor validation gate: first run a Week 1 hand-draft baseline in the manual-adjust workflow. The MediaPipe path is kept only if it clearly speeds up authoring one selected kick on both sides; if results are ambiguous, drop MediaPipe integration and keep the manual-adjust UI only.
10. Raw-note frequency snapshot from `docs/raw-notes-input.md` informs, but does not dictate, v1 movement selection. The builder picks the two basic kicks based on teachability from the behind-the-mestre view and usefulness for a first practice loop. `finta/feint` remains a modifier/annotation, not a standalone animated movement in first ship.
11. Other recognizable raw-note terms SHALL be included in the first ontology/glossary/parser seed with `has_animation: false`, unless the builder marks them too uncertain to normalize. Initial glossary-only candidates include `au`, `chapa`, `negativa`, `gancho`, `bencao_kick`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia`.
12. First-ship video authoring uses existing pose tools only. Do not train a capoeira-specific pose model. If MediaPipe does not produce useful drafts for standing moves, keep manual-adjust authoring and defer richer ingestion.

### Req 2: Ontology

**Effort: M.**

**Acceptance Criteria:**
1. Ontology includes animated entries for `ginga` and the two selected basic kicks, plus stretch/glossary entries for recognizable moves from `docs/raw-notes-input.md`, with canonical names, aliases, categories, mechanics summaries, source refs or raw-note provenance, lineage posture, non-empty `lineage_tags`, `has_animation`, and `variation_of` where a token is a variation rather than a synonym.
2. Every alias and canonical name resolves to the correct canonical ID.
3. Fuzzy match uses the scaled tolerance in Req 6 and ranks suggestions by edit distance ascending.
4. Unknown tokens produce unresolved spans, never silent substitutions.
5. Conflict sets between sources preserved with provenance.
6. First-ship animated content must load only when `review_status` is `BuilderValidated`. `AutoExtracted` or uncertain raw-note entries may exist only as unanimated glossary/parser placeholders until the builder validates them.
7. First-ship aliases SHALL keep semantic aliases separate from fuzzy typo handling. Raw spellings from `docs/raw-notes-input.md` are used in parser fixtures, but they do not automatically become aliases.
8. *Capoeira 100* is an acceptable first-ship naming spine for the builder's Regional/contemporânea school context. Entries that use Taylor naming must say so in `source_refs`.
9. For any selected kick, mechanics summary must name the exact builder-lineage form and side behavior before Move JSON is authored. `finta/feint` tokens SHALL be preserved as parser annotations/modifiers when present, not as standalone first-ship Move JSON.
10. Post-MVP glossary expansion adds controlled vocabulary fields for action primitives, movement qualities, and likely loaded muscle groups. Muscle tags are builder-assigned taxonomy, not automatic ML output and not EMG-level muscle activation. Kinematic analysis may later suggest tags, but builder review owns them.
11. The glossary schema must remain independent from any single pose-estimation model. MediaPipe/HMR/SMPL outputs are ingestion inputs; OntologyEntry vocabulary is the product's domain model.

### Req 3: Motion Engine

**Effort: M.** TypeScript module. Cubic Hermite interpolation, bone-length enforcement, behind-the-mestre projection. 18-joint hip-local skeleton with `hip_world`.

**Acceptance Criteria:**
1. `poseAt(move, beatOffset)` returns a valid 18-joint Pose for any beat in [0, duration_beats].
2. Cubic Hermite interpolation with tangent estimation and epsilon guard (< 1e-9 denominator → error).
3. Bone-length enforcement: after correction, every bone matches canonical length within 0.001 meters.
4. Deterministic within a single JS runtime: identical inputs → identical output. No randomness, no mutable state. Cross-engine determinism (TS ≡ Rust/WASM) is a Phase 3 concern with golden-vector tolerance, not a v1 guarantee.
5. Sequence boundary blending: linear interpolation over 0.25 beats at move boundaries.
6. `poseAt` interpolates both hip-local joints and `hip_world`. Bone-length enforcement runs on hip-local joints; `hip_world` is preserved/interpolated as the world-frame placement of the Hip.
7. Behind-the-mestre projection: `computeNormalizationBox(poses, camera)` converts each pose to world-space joints (`pose.hip_world + joint`) and computes a stable bounding box once per move preview or sequence session. The box spans all keyframes or representative sampled poses for that move/sequence; it MUST NOT be computed from each pose independently. `projectPose(pose, camera, box)` produces 18 normalized [0,1] 2D coordinate pairs using that precomputed box. Preview, playback, and export MUST use the identical sampling policy and normalization logic for the same loaded artifact. Recomputing the box for an export session is allowed only when it produces equivalent framing. No per-frame recomputation, no hidden mutable state.
8. V1 defines three stance labels: `left_forward`, `right_forward`, and `paralela`. The first-ship authored moves may use only the two canonical ginga half-stances, but `paralela` is included now to avoid a schema churn when neutral/even-foot entries arrive. Every Move declares `entry_stance` and `exit_stance`; Sequence carries `initial_stance` with default `left_forward`; sequence playback carries a stance-state bit and alternates by default from that initial side when the stance is a ginga half. Boundary blending connects the previous move's exit stance to the next move's entry stance over 0.25 beats. This is required for technique identity, not deferred polish.
9. The Phase 0.5 ginga-in-browser proof is a hard motion milestone before UI build-out: it must render both ginga half-stances, default alternation from `initial_stance`, one boundary blend, and the behind-the-mestre projection through the same `computeNormalizationBox`/`projectPose` path used by playback/export.
10. Moves support per-segment easing metadata so windup, strike/squat/sweep, and recovery can be phrased differently. Easing segments must be monotonic, bounded by `[0, duration_beats]`, non-overlapping, and have `start_beat < end_beat`. Gaps are allowed and fall back to linear interpolation.
11. Beat anchors must be bounded by `duration_beats`. A beat anchor should land exactly on a keyframe beat unless it explicitly sets `allow_interpolated: true`.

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
7. Parser fixtures include `jinga` resolving to `ginga`, both selected kick names resolving through exact aliases, and representative raw-note typos resolving through fuzzy/correction handling. Recognized but unanimated moves may resolve as placeholders until promoted.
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

### Req 9: Sequence Editor and Chip Correction

**Effort: M.** Chip-based UI for reviewing, reordering, swapping, inserting, and deleting moves.

**Acceptance Criteria:**
1. Each MoveChip shows canonical name and confidence indicator.
2. Low-confidence chips (`<= 0.70`) have warning-color border.
3. Clicking a chip shows inline animated move preview.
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
8. First launch seeds 1–2 builder-authored example LibraryEntry JSONs so the empty library shows a working example before the user types. At least one seed should look like a real after-class note: messy, 6–10 moves/tokens, and at least one typo or fuzzy correction. Because first ship only animates `ginga` plus two kicks, this seed intentionally includes recognized `no_animation` placeholders to demonstrate honest partial coverage; include a short seed comment/note that placeholders are expected. These are ordinary demonstrator sequências, not Mestre Bimba presets.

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
1. Warning kinds: `low_confidence_parse`, `unresolved_parse`, `no_animation`, `export_failure`, `incomplete_toque_pattern`, `save_failure`, `ontology_load_failure`, `toque_load_failure`, `schema_version_mismatch`, `stance_override`.
2. Every anomaly pushes a Warning to the store.
3. WarningsPanel renders all active warnings.
4. No toast notifications, no console-only warnings that bypass the store.
5. "Move not found" (move_id in sequence but no Move JSON loaded) maps to `no_animation` warning kind. The renderer shows a placeholder for that move; the rest of the sequence remains visible and editable.
6. Unresolved parse spans (no alias match found) map to `unresolved_parse` warning kind. The chip strip shows the raw span text; the warning includes the unresolved text and its position in the input.
7. Explicit same-side stance overrides that break default alternation map to `stance_override` warning kind. They are allowed when user-authored, but visible.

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
Local movement-domain ML layer. Structured critique output: issue, evidence, affected joints/beats, confidence, source refs, suggested revision. Movement_Domain_Learnings store. Advisory only — builder approval required.

### R6: Automated Book Ingestion (Phase 6)
Six-pass layered ingestion: ontology spine → movement domain → lineage → coach → renderer → accent. Conflict set preservation. PROV-DM provenance. Builder review queue.

### R7: Carybé Renderer (Phase 6+)
Style transfer network (pix2pix/CycleGAN). ONNX export for onnxruntime-web. 15fps target at 720p. Fallback to stick-figure if quality/perf misses. Legal/sourcing assessment required before training.

### R8: Multi-Angle Views (Phase 2)
Mirror, SideProfile, OverTheShoulder, Overhead projections. View grid with synchronized playback.

### R9: Suggestion Engine (Phase 2)
Heuristic first, ML upgrade later. Exit→entry pose compatibility. Category transition rules. Cold-start gate: N ≥ 10 saved sequences.

### R10: Eval Harness (Phase 2)
Gold corpus of 20+ labeled prompt-expected pairs. Per-move accuracy, sequence-level accuracy, confidence calibration. CI regression tracking.

### R11: General-Purpose User-Facing Authoring UI (Phase 2)
Visual draggable-joint Canvas for creating Move animation data. Keyframe management. Schema validation inline. This is a user-facing tool for broader move creation and editing — distinct from the internal builder-only pose extraction tool shipped in Phase 1.75.

### R12: Complex Notes System (Phase 2)
NoteType enum (Solo, Jogo with p1/p2 notes). TimestampedNote with beat position. SessionNote for standalone practice notes.

### R13: CLI Toolkit (Phase 3)
Rust CLIs: cli-validate, cli-timeline, cli-project, cli-pose-at-beat. TS CLIs: parse, eval-parse, library-list, library-save. JSON in/out, exit 0/1/2.

### R14: Full Ops Apparatus (when scale demands)
Filesystem-authoritative human gates. Three-lane review (local agents, Google AI Pro, Codex). Worktree-per-task workflow. Task ledger with ready/active/review/blocked queues. Task class prefixes. UX-0 through UX-4 gates. BE-0 through BE-5 gates.

### R15: Content Expansion (Phase 2+)
10–15+ animated moves, 4 toques, 100–150 ontology entries. Batched move additions may include aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, and rabo-de-arraia, depending on what still reads honestly from the behind-the-mestre view and what later multi-angle work unlocks. Add source-validated preset library entries for Mestre Bimba's numbered sequências as part of this Phase 2 content expansion, once the expanded movement vocabulary can represent them honestly. The exact unlock order depends on the two selected first-ship kicks plus later additions; do not claim a preset sequência is representable until every named movement is animated or clearly flagged as `no_animation`. Longer term, the glossary becomes variant-aware: common moves can show Regional, Angola, and contemporânea forms side by side, with source refs and user/community additions over time. Unsupported moves may appear as clearly flagged `no_animation` placeholders, never as incorrect substitutions.

### R16: Movement Glossary Intelligence + Video-to-Move Ingestion (Phase 2+ / Phase 6)
Design the target glossary taxonomy first, then build ingestion to hit it. The movement intelligence layer separates: (A) glossary taxonomy — action primitives, movement qualities, likely loaded muscle groups, lineage variants, stance/entry/exit, and beat anchors; (B) ingestion pipeline — video to dense pose track to normalized 18-joint trajectory to sparse keyframes to draft Move JSON. Muscles are controlled human-reviewed tags, not measured activation. Start with non-ground standing moves (`ginga`, `bencao`, `martelo`, `chapa`, `queixada`, `armada`, `meia_lua_de_frente`) before ground/inversion movements (`au`, `negativa`, `role`, `esquivas`, `queda_de_rins`, `meia_lua_de_compasso`). Use existing models and algorithms first: MediaPipe Pose for standing moves, later HMR2/4D-Humans or equivalent SMPL-based fitters for inversion/ground clips, One-Euro smoothing, manual or click-track beat alignment, curve simplification for keyframe distillation, and builder review as the final gate. Do not train custom capoeira pose models until the project has enough owned, labeled data and a proven need.
