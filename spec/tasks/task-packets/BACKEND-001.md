# BACKEND-001: FastAPI Backend Shell And Health Endpoint

## Slice

Runtime skeleton.

## Linked Requirements

- Requirement 6: Parser
- Requirement 11: Sequence library
- Requirement 13: Storage backend
- Requirement 28: Local-first operation

## Goal

Create the Python backend skeleton with a health endpoint and configuration loading from environment variables.

## Allowed Paths

- `pyproject.toml`
- `services/backend/**`
- `.env.example`
- `justfile`

## Inputs

- `.env.example`
- Backend design docs.

## Outputs

- FastAPI app.
- `GET /health`.
- Config module loading env with sane defaults.
- Test for health endpoint.

## Tests Required

- backend unit tests.
- lint/format if configured.

## Artifact Requirements

- Health endpoint response copied into PR.

## Reviewer Routing

- Local checks.

## Invariants

- No parser LLM call in this task.
- Do not require network for health endpoint.
- Do not commit local `.env`.
