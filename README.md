# Call Calendar

[![hexlet-check](https://github.com/AndreyRyab/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/AndreyRyab/ai-for-developers-project-386/actions)

Build a calendar booking service with AI as part of Hexlet's [AI for Developers course](https://ru.hexlet.io/programs/ai-for-developers). See the [demo of the expected behavior](https://files.hexlet.app/a/2ipc5m).

## About the service

This is a minimal online booking service. For reference, see [Cal.com](https://cal.com/).

The calendar has one owner. The current version has no user roles, profiles, or integrations with external calendars. Booking data stays in process memory, so no database is required.

### Meeting types

Two meeting types are available by default:

- Short session — 15 minutes
- Long session — 30 minutes

Every meeting type requires a title, description, and duration.

### Calendar owner

The owner sets their availability by choosing a time zone and one or more working periods. They can also add meeting types and view all scheduled meetings.

### Booking a meeting

For each available date in the next 14 days, users can see available start times in 15-minute increments. To book a meeting, choose a start time, enter a title and description, and confirm the booking.

Meetings cannot start in the past or overlap another meeting. If one meeting ends at 10:30, the next can start at 10:30.

## Technology stack

- Fastify and TypeScript for the API
- Svelte, TypeScript, and Vite for the web app, with shadcn-svelte components and Tailwind CSS
- TypeSpec for the HTTP contract, OpenAPI 3.1 for the generated specification, and Hey API for the TypeScript SDK
- Vitest for the startup smoke test

## Installation

Install [mise](https://mise.jdx.dev/getting-started.html) to use the project's pinned versions of Node.js, hk, and Pitchfork.

```bash
git clone https://github.com/AndreyRyab/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install
mise run setup
```

`mise run setup` installs npm dependencies and enables the repository's hk hooks. Before commit, hk lints staged JavaScript, TypeScript, and Svelte files and scans staged content for secrets. Before push, it runs `mise run check`.

## Commit messages

Use Conventional Commits for new commits. Write `type: description` or add a scope, as in `feat(api): add a health endpoint` and `fix(web): show the API connection status`. Use `!` before the colon or a `BREAKING CHANGE:` footer for a breaking change. [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)

Use `feat` for features and `fix` for bug fixes. Other accepted types are `build`, `chore`, `ci`, `docs`, `perf`, `refactor`, `revert`, `style`, and `test`. The hk commit-message hook checks the message locally. The full quality gate checks non-merge commits whose tree contains the hook.

## Usage

Run `mise run dev` to start Fastify and Vite as background daemons. Open the local URL printed by Vite. Mise assigns ports per checkout so multiple worktrees can run at once. The main page displays the API connection status and introduces Call Calendar. Choose **Go as a calendar owner** or **Go as a visitor** to open the corresponding placeholder page.

| Command | Purpose |
| --- | --- |
| `mise daemons status` | Show the API and frontend status and ports. |
| `mise daemons logs web` | Read Vite's output. Use `api` for Fastify's output. |
| `mise daemons stop` | Stop both development servers. |
| `mise run generate` | Compile `spec/main.tsp` to `spec/generated/openapi.yaml` and regenerate the client in `web/src/sdk/`. Run after editing the contract. |
| `mise run test` | Start the API on a temporary port, check its health response, and close it. |
| `mise run check` | Run ESLint, type checks, the startup smoke test, generation checks, OpenAPI and workflow linting, a Git history secret scan, and a dependency vulnerability scan. |
| `mise run build` | Type-check both apps and build the web app into `web/dist/`. |
| `mise exec -- npx shadcn-svelte add <component>` | Add a UI component to `web/src/lib/components/ui/` from the repository root. |

The Quality gates workflow runs the same command on pull requests, pushes to `main`, and every Monday. The OSV scan requires network access and includes development dependencies from `package-lock.json`. The generation check uses a temporary directory and compares both generated outputs with the working tree.

## Planned booking scenarios

### Scenario 1 — The owner creates a meeting type

1. From the main page, choose **Go as a calendar owner**, then click **Create a new meeting type**. A dialog opens.
2. Enter the title, description, and duration, then click **Create**.
3. The new meeting type appears in the list of meeting types.

### Scenario 2 — A visitor books a slot

1. From the main page, choose **Go as a visitor** to see the available slots grouped by date.
2. Click the card for the desired slot. A booking dialog opens.
3. Enter the meeting title and description, then submit the form.
4. A success message confirms the booking. The selected slot now appears as occupied.

<!-- Add examples of how to run the service and an asciinema recording for prospective employers to review. -->

---

<details>
<summary>Hexlet automated tests</summary>

The tests run on each commit through `.github/workflows/hexlet-check.yml`. Keep the workflow file and preserve both its name and the repository name.

</details>

## About Hexlet

[Hexlet](https://ru.hexlet.io/) is a programming school that offers courses with hands-on practice, mentor support, and real projects that students can include on their résumés. This repository is one of those projects.
