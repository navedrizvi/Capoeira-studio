# MVP Resource and Capture Plan

## Purpose

This file is the handoff-grade resource plan for the revised MVP. It supports the requirements, design, tasks, and LLD files; it does not replace them.

The MVP proof is not "ship many movements." The MVP proof is:

`builder-owned/cleared source clips -> Movement Studio SourceClip records -> MediaPipe trace drafts -> builder-identified canonical points -> manual correction -> canonical panels + connection edges -> Move/Relationship JSON -> projection -> playback -> save/load -> export`

First-ship rendered movement scope is fixed at two movements:
- `bencao`
- one selected circular kick: `queixada` by default, with `meia_lua_de_frente` as the alternate if it is the stronger rear-view teaching choice

Both movements ship on both sides. `ginga` is substrate/base logic only in first ship. The Movement Studio is core internal infrastructure because it builds the glossary/connection asset; MediaPipe is a draft trace/keyframe aid inside that studio, not an authority.

## Canonical Source Precedence

1. Builder-owned or explicitly cleared video footage
2. Builder-identified canonical points in those videos
3. Builder manual correction
4. Books and trusted instruction sources for naming, lineage, semantics, and mechanics summaries
5. Historical artwork for aesthetic inspiration only

Books, museum images, historical artwork, and third-party videos are not canonical geometry unless rights and usage are explicitly cleared. Copyrighted illustrations and video frames must not be traced, extracted, or shipped as product assets.

## Capture Checklist

Use the Sony a7R III on a tripod or stand.

Recommended lens/framing:
- Ideal: 50mm equivalent
- Acceptable: 35mm equivalent
- Avoid: ultra-wide distortion, handheld footage, low light, and extreme telephoto framing

For each movement:
- Capture left side and right side
- Capture 5-10 repetitions per side
- Capture at least one slow controlled repetition per side
- Capture normal-speed repetitions for rhythm and flow validation

Required angles:
- `rear`: behind-the-mestre, centered on spine line, chest height to slightly above chest, 8-12 feet back
- `side`: 90-degree side profile, hip-to-chest height, 10-12 feet back
- `front_oblique`: 45-degree front/3-quarter view, slightly off-center, chest height

No synchronized multi-camera timing, lens calibration, triangulation, or reconstruction is required for first ship. Treat the angles as independent reference captures for selection, correction, validation, and future corpus value.

Optional later:
- Slightly elevated shot for step paths, arcs, and foot geometry

## File Organization

Store raw footage, local manifests, or stable local references here:

```text
content/capture/queixada/
  rear/
  side/
  front_oblique/

content/capture/meia_lua_de_frente/
  rear/
  side/
  front_oblique/

content/capture/bencao/
  rear/
  side/
  front_oblique/
```

Keep raw footage. Never overwrite original takes. Commit lightweight folder placeholders, manifests, and logs, but keep large raw video files out of git unless the repository intentionally adopts a large-file storage policy later.

Maintain a capture log at:

```text
content/reference-corpus/first-ship/capture-log.md
```

Each log entry should record:
- movement id
- side
- angle
- capture asset id
- file path
- date
- lens/framing notes
- ownership or permission status
- preferred takes for panel extraction
- obvious issues

Maintain Movement Studio source metadata at:

```text
content/sources/source-clips/
content/sources/pose-traces/
```

Each SourceClip entry should record:
- source clip id
- URI/path/local manifest reference
- ownership or permission posture
- guessed move id before validation
- lineage tags
- camera view
- quality (`clean`, `combo`, or `noisy`)
- segment bounds if a longer clip is clipped
- notes

Each ExtractedPoseTrace entry should record:
- trace id
- source clip id
- MediaPipe model name/version
- timestamps and frame count
- mapped 18-joint pose availability
- raw/world landmark availability
- confidence/visibility summary
- normalization notes

## Capture Asset IDs and Canonical Point Log

Use stable `capture_asset_id` values in canonical point references, then map those IDs to paths, links, or local-only manifests in the capture log. Paths can move; IDs should survive renames and folder cleanup.

For each rendered side, the builder identifies the canonical points directly in the videos before panel export.

Required first-pass points:
- `entry`
- action/impact point, usually `impact`, `sweep`, `low_point`, or `weight_change`
- `exit`

Record each point with:
- capture asset id
- angle
- side
- timestamp or frame number
- canonical kind
- short rationale
- whether it became an exported panel
- exported panel id, if applicable

The authoring tool may draft pose landmarks at these points, but it must not silently choose the points. Your point selection is the canonical UX decision.

## First-Ship Panel Rule

Start each rendered side with exactly three canonical points and panels:

1. Entry
2. Action/impact
3. Exit

Only add a fourth or fifth point/panel if the builder records why three points fail the teaching bar.

## Movement-Specific Notes

### Queixada

Primary rear-view questions:
- Is the crossing/arc leg path readable?
- Is guard continuity visible?
- Is the entry stance unambiguous?
- Does the exit return cleanly to the expected ginga side?

Use side view to validate:
- weight transfer
- groundedness
- hip path
- balance during arc

Use front-oblique to validate:
- guard and torso shape
- crossing path
- rotational structure

### Bencao

Primary rear-view questions:
- Is the linear push-kick path readable?
- Is the chamber distinct from the extension/impact point?
- Is the standing leg and weight transfer grounded?
- Does the exit return cleanly to the expected ginga side?

Use side view to validate:
- chamber height
- extension line
- balance and groundedness
- hip path and center-of-gravity shift

Use front-oblique to validate:
- guard and torso counterbalance
- kicking-leg alignment
- left/right clarity

### Meia Lua de Frente

Primary rear-view questions:
- Is the front crescent arc readable?
- Is the support foot/hip rotation honest?
- Is the striking leg path distinct from queixada?
- Does the exit return cleanly to the expected ginga side?

Use side view to validate:
- chamber/extension path
- center-of-gravity control
- groundedness

Use front-oblique to validate:
- leg arc
- torso/guard counterbalance
- crossing/uncrossing clarity

## Movement Connection Scope

First ship treats movement connections as a primary human-authored asset, but it does not force a relationship edge for `bencao` plus a circular kick.

If `queixada` and `meia_lua_de_frente` are both selected or later promoted, one `same_family` edge between them is valid. Otherwise, create no first-ship edge unless the builder separately writes a defensible reviewed rationale.

The first graph seed may include reviewed edges among rendered or unrendered glossary nodes when raw notes, source clips, or builder knowledge support them. Valid connection kinds include `natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`, `same_family`, `variation_of`, `lineage_variant_of`, `prerequisite_of`, `responds_to`, `sets_up`, and `sets_up_from`.

Do not author a trusted edge from pose similarity alone. Pose traces can suggest motion compatibility, but the builder must decide what the connection means in capoeira terms.

## Resource Buckets

Primary:
- builder-owned video footage
- builder manual correction

Naming and semantics:
- Capoeira 100
- trusted instructional references
- lineage-specific notes from the builder's school context

Aesthetic/reference only:
- Carybe
- Rugendas
- museum-hosted capoeira imagery
- historical capoeira images with clear metadata

Tooling:
- internal `tools/movement-studio`
- MediaPipe Pose as a core draft trace/keyframe helper inside Movement Studio
- Blender Pose Library / Rigify later, after canonical panels exist
- SMPL/HMR/sketch-to-3D only after MVP, and only with licensing/research constraints reviewed

## Kill Criteria

Reduce MediaPipe to optional trace inspection for a movement if:
- correction takes longer than manual authoring
- feet/groundedness are unreliable
- side identity is ambiguous
- the rear-view preview needs too much manual repair
- it encourages automatic-truth thinking

If manual authoring is faster than extraction plus correction for the first two rendered movements, manual correction becomes the MVP default inside Movement Studio. The studio itself remains on the first-ship critical path because it owns SourceClip provenance, canonical point decisions, manual correction, and connection graph authoring.

Movement selection gate:
- `bencao` stays in MVP as the linear anchor.
- The selected circular kick must remain visually distinguishable in rear-view pose strips.
- Compare `queixada` and `meia_lua_de_frente`; if the default choice collapses visually or reads ambiguously from the rear, pick the clearer circular kick or defer the ambiguous one.

Review evidence gate:
- Requirements is the normative home for the First-Ship Domain Review Rubric and panel-rationale bar.
- This capture plan only ensures rear, side, and front-oblique evidence exists for that review.

Defer a rendered side if:
- rear-view readability is weak
- three-to-five panels cannot teach the movement honestly
- side/front validation contradicts the rear-view panel plan
- the builder cannot defend the mechanics summary and side behavior

## Later, Not Now

Do not add these before the two-movement pipeline proof works:
- rendered ginga
- martelo
- the unselected circular kick
- armada
- negativa
- aú
- full multi-view UI
- Blender rig pipeline
- SMPL/HMR experiments
- custom trained movement model
