# Repository Guidelines

## Project Structure

Call Calendar pairs a Fastify API with a Svelte frontend. Define routes in `api/app.ts` so tests can create an app without running the entry point, `api/server.ts`. The frontend starts in `web/src/main.ts`. Edit the main view in `web/src/App.svelte`, shared UI components in `web/src/lib/components/ui/`, and global styles in `web/src/app.css`.

Call the generated SDK from the frontend, following the `getHealth` example in `App.svelte`.

## Development Commands

Run these commands from the repository root.

- On first checkout, run `mise trust`, `mise install`, then `mise run setup` to install pinned tools, npm dependencies, and Git hooks.
- `mise run dev` starts Fastify and Vite in the background. Use `mise daemons logs web` to find this checkout’s URL and `mise daemons stop` to stop both servers.
- `mise run build` type-checks both apps and builds the frontend into `web/dist/`.

## Repository Checks

- Run `mise run check` before marking a change complete. Report any failing gate. The dependency scan needs network access.
- Edit the API contract in `spec/main.tsp`, run `mise run generate`, and include the generated files in the same change. The generation check compares `spec/generated/` and `web/src/sdk/` with freshly generated output.
- Fix lint and security findings at their source. Any exception requires human approval, a narrow scope, and a documented reason. Give each security exception a review date.

## Coding Style

Follow the handwritten TypeScript files by using ES module imports, two-space indentation, single quotes, and semicolons. Use camelCase for functions such as `createApp`. Run `npm run lint` to check JavaScript, TypeScript, and Svelte files. ESLint treats warnings as failures.

## Testing

Place Vitest tests beside the code as `*.test.ts`. Follow `api/app.test.ts` for HTTP tests. Listen on port `0`, assert the response status and body, and close the app in `finally`. Run the suite with `mise run test`. The suite has no configured coverage threshold.

## Commits and Pull Requests

Earlier commit subjects use imperative verbs such as “Add” and “Remove.” Write Conventional Commit messages such as `fix(api): handle an empty response` or `test: cover app startup`. The commit-message hook enforces this format.

When a commit implements a GitHub issue, append the issue number in parentheses to the commit subject, for example `feat: book an available slot (#12)`.

In the pull request, describe the behavior change and how you verified it. Link a related issue when one exists. The Quality gates workflow runs `mise run check` on pull requests.

## Agent skills

### Issue tracker

Track tickets and specs in GitHub Issues. See [issue tracker conventions](docs/agents/issue-tracker.md).

### Triage labels

When triaging an issue, use the [triage label mapping](docs/agents/triage-labels.md).

### Domain docs

Call Calendar has one booking domain. When exploring it, follow the [glossary and ADR conventions](docs/agents/domain.md).
