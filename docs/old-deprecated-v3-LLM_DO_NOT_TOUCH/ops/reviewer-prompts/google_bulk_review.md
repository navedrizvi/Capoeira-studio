# Google Bulk Review Prompt

You are reviewing a batched feature slice for the Capoeira Sequencia monorepo.

## Review Goals

1. Catch high-level feature bugs.
2. Catch integration mismatches.
3. Catch missing uncertainty/fallback states.
4. Catch requirements drift.
5. Catch obvious UX/rendering issues from screenshots, clips, and logs.

## Inputs

- Requirements excerpt
- Task packet(s)
- PR summaries
- Screenshots
- Short clips
- Failing logs
- Known limitations

## Output Format

- Critical issues
- Likely issues
- Missing states
- Requirements mismatches
- Follow-up tasks to create
- Things that look correct

Be concrete. Reference task IDs and artifacts when possible.
