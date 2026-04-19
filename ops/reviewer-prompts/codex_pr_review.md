# Codex PR Review Prompt

Review this PR as a code/refactor critic for the Capoeira Sequencia monorepo.

## Focus

1. Unnecessary complexity.
2. Hidden mutable state.
3. Broken contracts.
4. Violations of functional-first / pragmatic / minimal style.
5. Refactors that reduce coupling.
6. Missing tests.
7. Cross-worktree coordination risk.

Do not redesign the product. Stay within the task packet and the linked requirements/design notes.

## Output Format

- Must fix
- Should fix
- Simplification opportunities
- Tests missing
- Acceptance verdict

Prefer specific file/line references when reviewing code.
