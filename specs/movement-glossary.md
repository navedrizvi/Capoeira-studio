# Movement Glossary

Phase 2 uses this glossary as the movement planning surface. Status values:

- `Done`: rendered and validated in the current CLI pipeline
- `Quality fix`: rendered, but flagged by `docs/capoeira_feedback_5_3.md` before the README glossary should be considered shareable
- `WIP`: active Phase 2 target
- `Planned`: expected future glossary/rendering work
- `Out of school`: known term, not part of the active school/scope unless the owner promotes it

## Execution Order

Completed earlier Phase 2 foundation:

1. Update `au` additively so it starts and ends in right-leg-back ginga.
2. Add `ginga` as a `cyclic_oscillation`.
3. Add supporting `cocorinha`.
4. Add `meia_lua_de_frente`.
5. Add supporting `esquiva_de_lado`.
6. Add `queixada`.
7. Simplify pose/movement authoring so modular pose JSON plus TypeScript movement recipes generate the runtime universe JSON.

Current Phase 2 pending work:

1. Complete every blank movement row in the root `README.md` glossary with real movement content, generated CLI artifacts, and updated tests. Remaining rows should be authored as TypeScript movement recipes over modular pose JSON, then compiled into the runtime universe JSON.
2. Keep the README variant rows, not generic placeholders:
   - `Martelo - front leg - land sideways`
   - `Martelo - front leg - land back`
   - `Martelo - back leg - land sideways`
   - `Martelo - back leg - land back`
   - `Chapa`
   - `Armada`
   - `Meia Lua de Compasso - two hands`
   - `Meia Lua de Compasso - one hand`
3. Address the content-quality issues from `docs/capoeira_feedback_5_3.md` that make rendered rows pedagogically misleading before calling Phase 2 complete.

Phase 3 Sequencia Notebook work, animation, ML, parser, and capture pipelines remain later than this glossary completion. The Phase 3 MVP includes a deterministic mechanical clip, but no CondMDI/MDM or broad parser work.

## Phase 2 Quality Gates

These are not Phase 3 features. They are truthfulness gates for the rendered glossary:

- Future Ginga content should pass through an upright `PARALELA` / `GINGA_BASE`, not Cocorinha.
- `GINGA_RLB` / `GINGA_LLB` should keep both feet grounded and read as athletic stances, not narrow walking poses.
- Meia Lua de Frente and Queixada pose order should follow load -> arc/lift -> impact/peak -> recovery, and validators should catch role-order regressions.
- Queixada should not double-load through both an Esquiva de Lado atom and a cross-step unless the owner explicitly chooses that pedagogy.
- Bênção needs a recognizable knee chamber before impact, but the current five-CP rendered row must not silently inherit `MLF_CP3`; chamber work needs a deliberate Bênção content revision.
- Cocorinha hands should be deliberately in ground support or guarda, not floating in the middle.
- User-facing text should prefer `Step Finta` and `Bênção`; ASCII slugs may remain if needed for filesystem stability.

Compatibility rule: architecture/refactor work must preserve current rendered CP order, pose geometry, and README-visible figures. Current Ginga renders with Cocorinha middle beats, and current Bênção renders as five CPs; those rows stay stable until an explicit owner-approved content-quality task changes them.

## Glossary Table

Keep movement-family rows adjacent when possible. The Au family is ordered from regular two-hand cartwheel, to one-hand cartwheel, to no-hand/aerial cartwheel.

| Movement Name | Portuguese | Category | Entry -> Exit Stance | Notes | Status |
| --- | --- | --- | --- | --- | --- |
| Au | Au | acrobatics | same after update | Regular two-hand cartwheel. Existing rendered move; Phase 2 update is additive: right-leg-back ginga entry + existing five core Au CPs + right-leg-back ginga exit, seven CPs total | Done |
| Au de uma mão | Au de uma mão | acrobatics | same | One-hand cartwheel; JSON id `au_de_uma_mao`; reuses regular Au except the peak CP keeps only one hand grounded | Done |
| Au sem mão | Au sem mão | acrobatics | same | No-hand cartwheel / aerial; JSON id `au_sem_mao`; CP3, CP4, and CP5 keep both hands airborne | Done |
| Ginga | Ginga | transition | opposite / cyclic | Current rendered row intentionally preserves the legacy Cocorinha middle beats; future content-quality work should correct it to right leg back -> Paralela/Ginga Base -> left leg back | Quality fix |
| Meia Lua de Frente | Meia Lua de Frente | kick | same | Owner alias: `mia lua frent`; starts and ends right-leg-back in the current pattern; keep pose order mechanically truthful | Quality fix |
| Queixada | Queixada | kick | opposite | Owner aliases: `quesada`, `Quesada`; rendered with runtime mirror support, but should avoid double-loading and align arc/impact ordering with Meia Lua de Frente arc semantics | Quality fix |
| Cocorinha | Cocorinha | evasion | contextual | Separate squat evasion; hands need deliberate support/guarda positioning | Quality fix |
| Esquiva de Lado | Esquiva de Lado | evasion | contextual | Phase 2 support movement for Queixada low evasion; use only this term/id | Done |
| Step Finta | Step Finta | feint | contextual | User-facing spelling should be Step Finta; legacy JSON slug may remain `step_fienta` until a dedicated migration | Quality fix |
| Esquiva Lateral | Esquiva Lateral | evasion | contextual | Side evasion family | Planned |
| Esquiva Baixa | Esquiva Baixa | evasion | contextual | Low evasion family | Planned |
| Negativa | Negativa | ground | contextual | Grounded defensive connector | Planned |
| Role | Rolê | transition | opposite | Ground-to-ginga turning transition | Planned |
| Martelo - front leg - land sideways | Martelo | kick | contextual | README glossary variant; front-leg round kick landing sideways | WIP |
| Martelo - front leg - land back | Martelo | kick | contextual | README glossary variant; front-leg round kick returning back | WIP |
| Martelo - back leg - land sideways | Martelo | kick | contextual | README glossary variant; back-leg round kick landing sideways | WIP |
| Martelo - back leg - land back | Martelo | kick | contextual | README glossary variant; back-leg round kick returning back | WIP |
| Chapa | Chapa | kick | same | Side/pushing kick family; pending README glossary row | WIP |
| Armada | Armada | kick | opposite | Spinning standing kick; pending README glossary row | WIP |
| Meia Lua de Compasso - two hands | Meia Lua de Compasso | kick | opposite | Owner shorthand: `mia lua compasso`; pending README glossary variant | WIP |
| Meia Lua de Compasso - one hand | Meia Lua de Compasso | kick | opposite | One-hand compasso variant; pending README glossary variant | WIP |
| Bênção | Bênção | kick | same | Current rendered straight pushing kick has five CPs; a future shareable version needs a deliberate chamber content revision, not a hidden `MLF_CP3` insertion | Quality fix |
| Ponteira | Ponteira | kick | same | Front snap kick family | Planned |
| Rabo de Arraia | Rabo de Arraia | kick | opposite | Spinning tail-of-stingray family | Planned |
| Gancho | Gancho | kick | contextual | Hook kick family | Planned |
| Pisao | Pisão | kick | same | Stomp/push kick family | Planned |
| Rasteira | Rasteira | takedown | contextual | Sweep | Planned |
| Banda | Banda | takedown | contextual | Standing sweep/takedown | Planned |
| Tesoura | Tesoura | takedown | contextual | Scissor takedown | Planned |
| Vingativa | Vingativa | takedown | contextual | Counter/takedown family | Planned |
| Cabeçada | Cabeçada | takedown | contextual | Head/body attack; not active until owner confirms school fit | Out of school |
| Godeme | Godeme | transition | contextual | Hand strike; not active until owner confirms school fit | Out of school |
| Galopante | Galopante | transition | contextual | Hand strike; not active until owner confirms school fit | Out of school |
| Macaco | Macaco | acrobatics | opposite | Backward acrobatic transition | Planned |
| Bananeira | Bananeira | acrobatics | contextual | Handstand family | Planned |
| Queda de Rins | Queda de Rins | ground | contextual | Grounded kidney drop / freeze family | Planned |
| Au Batido | Au Batido | acrobatics | contextual | Au variation with kick/strike emphasis | Planned |
| Parafuso | Parafuso | acrobatics | contextual | Spinning aerial kick; outside current school scope | Out of school |
| Folha Seca | Folha Seca | acrobatics | contextual | Aerial flourish; outside current school scope | Out of school |
| Mortal | Mortal | acrobatics | contextual | Flip family; outside current school scope | Out of school |
