# Docs Map

Use this file to decide which docs are live, which are reference, and which are historical.

## Live Implementation Docs

- `../README.md` - quickstart, commands, authoring loop, rendered glossary.
- `../specs/README.md` - active read order, scope, and repo rules.
- `../specs/system-design.md` - current compiler and render pipeline.
- `../specs/movement-glossary.md` - movement inventory and status.
- `../specs/tasks.md` - active Phase 2 tasks plus planned future phases.

## Current Reference Docs

- `capoeira_feedback_5_5.md` - rationale for planned 3D domain formalization and kinesthetic authoring. Not active until owner greenlight.
- `capoeira_corpus_strategy_updated.md` and `deep-research-report.md` - corpus/research context. They enrich product thinking but do not override specs.
- `raw-notes-input.md` - unstructured owner notes for future parser/glossary work.

Note: older `capoeira_feedback_5_3.md` truthfulness feedback is quarantined
with deprecated docs and is not default agent context. Use
`../specs/movement-glossary.md` plus `../specs/tasks.md` for the current
Phase 2 quality-fix list unless a task explicitly restores a live copy.

## Historical Planning Docs

These files preserve older product, MVP, hosting, ops, and tech-stack thinking. They are useful context, but they are not implementation source of truth for the current Capoeira Studio CLI/compiler:

- `capoeira_spec.md`
- `product_pr.md`
- `capoeira_sequencia_ops_design.md`
- `capoeira_sequencia_tech_stack_vision.md`
- `execution-plan-tracker.md`
- `mvp_tech.md`
- `post_mvp_hosting.md`
- `old-deprecated-*`

When a historical doc conflicts with `../README.md` or `../specs/`, trust the live implementation docs.

## Quarantined / Archived Docs

The `old-deprecated-v1/v1.5/v2/v3-LLM_DO_NOT_TOUCH` folders have been moved to `../.archive/docs/` for auditing; they are excluded from agent context.
