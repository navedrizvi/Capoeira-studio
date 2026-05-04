# Movement Glossary

Phase 2 uses this glossary as the movement planning surface. Status values:

- `Done`: rendered and validated in the current CLI pipeline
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

Current Phase 2 buildout:

1. Rework `queixada`: insert/reference `step_fienta` between CP1 and the low evasion; keep the low evasion named `esquiva_de_lado`.
2. Add/support `au_de_uma_mao`, the one-hand Au/cartwheel.
3. Add/support `au_sem_mao`, the no-hand Au/aerial cartwheel.
4. Add/support `esquiva_de_lado`.
5. Add/support `step_fienta`.
6. Add `martelo`.
7. Add `armada`.
8. Add `chapa`.
9. Add `meia_lua_de_compasso`.

Phase 3 browser work, animation, ML, parser, and capture pipelines remain later work.

## Glossary Table

Keep movement-family rows adjacent when possible. The Au family is ordered from regular two-hand cartwheel, to one-hand cartwheel, to no-hand/aerial cartwheel.

| Movement Name | Portuguese | Category | Entry -> Exit Stance | Notes | Status |
| --- | --- | --- | --- | --- | --- |
| Au | Au | acrobatics | same after update | Regular two-hand cartwheel. Existing rendered move; Phase 2 update is additive: right-leg-back ginga entry + existing five core Au CPs + right-leg-back ginga exit, seven CPs total | Done |
| Au de uma mão | Au de uma mão | acrobatics | same | One-hand cartwheel; JSON id `au_de_uma_mao`; reuses regular Au except the peak CP keeps only one hand grounded | Done |
| Au sem mão | Au sem mão | acrobatics | same | No-hand cartwheel / aerial; JSON id `au_sem_mao`; CP3, CP4, and CP5 keep both hands airborne | Done |
| Ginga | Ginga | transition | opposite / cyclic | Base oscillation; right leg back -> Cocorinha -> left leg back | Done |
| Meia Lua de Frente | Meia Lua de Frente | kick | same | Owner alias: `mia lua frent`; starts and ends right-leg-back in the current pattern | Done |
| Queixada | Queixada | kick | opposite | Owner aliases: `quesada`, `Quesada`; now inserts `Step Fienta` between CP1 and `Esquiva de Lado`, with Step Fienta still placeholder quality | WIP |
| Cocorinha | Cocorinha | evasion | contextual | Supporting movement; Ginga CP2 / middle step | Done |
| Esquiva de Lado | Esquiva de Lado | evasion | contextual | Phase 2 support movement for Queixada low evasion; use only this term/id | Done |
| Step Fienta | Step Fienta | feint | contextual | Placeholder support movement now inserted into Queixada; owner will compose/refine the concrete step fienta CP next | WIP |
| Esquiva Lateral | Esquiva Lateral | evasion | contextual | Side evasion family | Planned |
| Esquiva Baixa | Esquiva Baixa | evasion | contextual | Low evasion family | Planned |
| Negativa | Negativa | ground | contextual | Grounded defensive connector | Planned |
| Role | Rolê | transition | opposite | Ground-to-ginga turning transition | Planned |
| Meia Lua de Compasso | Meia Lua de Compasso | kick | opposite | Owner shorthand: `mia lua compasso`; Phase 2 target | WIP |
| Armada | Armada | kick | opposite | Spinning standing kick; Phase 2 target | WIP |
| Bencao | Benção | kick | same | Straight pushing kick | Planned |
| Martelo | Martelo | kick | contextual | Round kick family; Phase 2 target | WIP |
| Chapa | Chapa | kick | same | Side/pushing kick family; Phase 2 target | WIP |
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
