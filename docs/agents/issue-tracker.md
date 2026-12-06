# GitHub Issues

Use `gh` to manage tickets and specs in `AndreyRyab/ai-for-developers-project-386`. Before filing the first issue in a session, verify the target with `gh repo view --json nameWithOwner`.

- Publish a ticket or spec with `gh issue create --title "..." --body-file <file>`.
- Fetch a ticket with `gh issue view <number> --json number,title,body,labels,comments`. Find open work with `gh issue list --state open` and filter with `--label`.
- Link child tickets with `gh issue create --parent <parent>`. Record dependencies with `gh issue edit <child> --add-blocked-by <blocker>`. A ticket is ready to start once all blockers are closed.
- Update labels with `gh issue edit --add-label` or `--remove-label`. Record a resolution with `gh issue comment <number> --body-file <file>` before running `gh issue close <number>`.

## Wayfinder

Use one issue labelled `wayfinder:map` to hold notes, decisions, and open questions. Link research, prototype, grilling, and task tickets as sub-issues and label each `wayfinder:<type>`. Claim the first open, unassigned child in map order whose blockers are closed. Assign it to yourself, then record the outcome on the ticket when you close it and link the result from the map.

**PRs as a request surface: no.**
