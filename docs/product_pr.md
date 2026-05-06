# Capoeira Sequencia Product PR

Status: historical product draft
Owner: builder

> This preserves product positioning context. It is not the current implementation scope; use `../README.md` and `../specs/` for the live local compiler/render pipeline.

## Product Intent

Capoeira Sequencia helps a practitioner turn messy class notes into a beat-correct visual sequence they can review, correct, save, and share.

The long-term product is a capoeira-native practice memory and analysis tool. It should respect school vocabulary, rhythm, movement quality, and the reality that practitioners often remember lessons as shorthand rather than formal choreography.

## First Ship

First ship is a localhost builder-operated MVP for technically comfortable practitioners. It is run from a terminal, tested in Chrome, and stores data locally. It is not yet a packaged consumer product, hosted service, or installer-based desktop app. Planning budget is ~30–50 builder-days.

The first loop is:

1. Type a messy solo sequence prompt.
2. Parse it deterministically into move chips.
3. Correct chips as needed.
4. Play a behind-the-mestre stick-figure pose strip to Sao Bento Grande de Regional timing.
5. Save to a local library with notes.
6. Reopen later.
7. Export a silent WebM clip.

## Target User

Primary user: the builder, as a practicing capoeirista capturing class sequences before memory fades.

Secondary early users: technically comfortable practitioners from the same or compatible school context who can run a local developer tool and provide movement/UX feedback.

## Product Boundaries

First ship includes `ginga` as substrate/base vocabulary plus two rendered movements: mandatory `bencao` and one selected circular kick, authored on both left and right sides. The circular kick defaults to `queixada`, with `meia_lua_de_frente` as the alternate if it is clearer from the behind-the-mestre view. Rendered moves ship as side-specific Move JSON artifacts, not runtime-mirrored animations.

Other recognizable raw-note moves may appear as glossary/parser placeholders with no animation. Missing animation must be visible, not silently substituted. At least one seed sequence may intentionally show these placeholders so the honest partial-coverage behavior is clear.

The internal `tools/movement-studio` app is core builder infrastructure for glossary construction, source clip provenance, MediaPipe pose traces, manual canonical panel correction, and movement connection authoring. User-facing video sequence import is not part of first ship.

## Success Signal

The product is working when the builder can capture a real class sequence, correct the parse, trust the timing and movement enough to review it later, and export a clip without losing local data.

## Not First Ship

- General consumer packaging
- Hosted accounts or cloud sync
- User-facing video import
- Multi-angle or jogo mode
- Full bateria audio and audio-bearing export
- MP4/GIF export (MP4 before GIF)
- General-purpose user-facing authoring UI
- Phase 2 parser eval harness
