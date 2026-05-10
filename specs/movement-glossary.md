# Movement Glossary

The source of truth for what movements exist and their status. Recipes live in `src/authoring/movements/`. The root `README.md` glossary shows rendered strips for Done movements.

> **Cultural/translation glossary obligation.** Every row rendered in the
> root `README.md` glossary (Done **or** WIP/TODO) must have a
> `MOVEMENT_META` entry in `scripts/render-readme.mjs` containing a
> `translation` (short abstract/philosophical English phrase) and a
> `note` (1–3 sentence capoeira-cultural/historical blurb). The renderer
> asserts completeness at build time, so adding a movement here without
> also adding its meta will fail `npm test`. When adding or renaming a
> movement in this file, update the glossary meta in the same change.
> See `specs/agents/authoring-new-movement.md` Done Checklist step 3.

## Status Key

- **Done** — rendered and in README
- **Quality fix** — rendered but has known truthfulness issues (see `docs/capoeira_feedback_5_3.md`)
- **WIP** — next to be authored
- **Planned** — future work, not active

## Rendered Movements

Naming note: `step_fienta` and `step_fienta_step_forward` still render with the legacy "Step Fienta" spelling. The target user-facing spelling is "Step Finta" and remains tracked as a quality fix.

| ID | Name | Parity | Status |
| --- | --- | --- | --- |
| `ginga` | Ginga (Paralela) | cyclic | Done |
| `ginga_cocorinha` | Ginga (Cocorinha) | cyclic | Quality fix — legacy; target is Paralela |
| `au` | Au | same | Done |
| `au_de_uma_mao` | Au de uma mão | same | Done |
| `au_sem_mao` | Au sem mão | same | Done |
| `beija_flor` | Beija-flor | same | Done — impact CP3 added via VPI.6a (first captured-provenance atom, `BEIJA_FLOR_IMPACT`) |
| `meia_lua_de_frente` | Meia Lua de Frente | same | Quality fix — pose order |
| `esquiva_de_lado` | Esquiva de Lado | contextual | Done |
| `step_fienta` | Step Finta | contextual | Quality fix — naming |
| `step_fienta_step_forward` | Step Finta - Step Forward | contextual | Quality fix — naming |
| `queixada` | Queixada | opposite | Quality fix — pose order |
| `queixada_left` | Queixada (left) | opposite | Done (mirror) |
| `cocorinha` | Cocorinha | contextual | Quality fix — hand position |
| `bencao` | Bênção | same | Quality fix — needs chamber revision |

## Pending README Rows (WIP)

All rows below are authored via the **Visual Pose Ingest (VPI)** pipeline —
see `tasks.md` §Phase 2 → Visual Pose Ingest Pipeline. `Chapa` is the VPI.7
proof-of-concept; the rest roll out under VPI.8. Do not hand-author these
via prose-to-LLM coordinate placement; that path is deprecated for new
kicks.

| Name | Parity | Notes |
| --- | --- | --- |
| Martelo - front leg - land sideways | contextual | Round kick family |
| Martelo - front leg - land back | contextual | |
| Martelo - back leg - land sideways | contextual | |
| Martelo - back leg - land back | contextual | |
| Chapa | same | Side/push kick — VPI proof of concept |
| Armada | opposite | Spinning kick |
| Meia Lua de Compasso - two hands | opposite | |
| Meia Lua de Compasso - one hand | opposite | |

## Future (Planned, not active)

Esquiva Lateral, Esquiva Baixa, Negativa, Rolê, Ponteira, Rabo de Arraia, Gancho, Pisão, Rasteira, Banda, Tesoura, Vingativa, Macaco, Bananeira, Queda de Rins, Au Batido.

Out of school: Cabeçada, Godeme, Galopante, Parafuso, Folha Seca, Mortal.
