# Call Calendar

[![hexlet-check](https://github.com/AndreyRyab/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/AndreyRyab/ai-for-developers-project-386/actions)

Build a calendar booking service with AI as part of Hexlet's [AI for Developers course](https://ru.hexlet.io/programs/ai-for-developers). See the [demo of the expected behavior](https://files.hexlet.app/a/2ipc5m).

**Live app: [call-calendar-sd42.onrender.com](https://call-calendar-sd42.onrender.com)**

The app runs on Render's free plan, which stops it after 15 minutes without traffic. The next visit starts it again and can take about a minute. [Each restart resets the data](#data-resets).

## About the service

This is a minimal online booking service. For reference, see [Cal.com](https://cal.com/).

The calendar has one owner. The current version has no user roles, profiles, or integrations with external calendars. Booking data stays in process memory, so no database is required.

### Data resets

**All data resets whenever the app restarts.** This includes every deploy and each time Render stops the idle app. Bookings and meeting types added by the owner are deleted, and the two default meeting types return. The calendar's time zone returns to `CALENDAR_TIME_ZONE`, if set.

### Meeting types

Two meeting types are available by default:

- Short session — 15 minutes
- Long session — 30 minutes

Every meeting type requires a title, description, and duration.

### Calendar owner

The owner is available Monday through Friday, 09:00–18:00. Set the `CALENDAR_TIME_ZONE` environment variable to an IANA time zone to fix the calendar’s time zone at startup. The Docker image sets it to `Europe/Belgrade`. Without it, the calendar adopts the owner’s device time zone on their first visit. Either way, it keeps that zone when they travel. Both the working hours and the calendar’s time zone are fixed for this release. The owner can add meeting types and view upcoming meetings for today and the following 13 days.

### Booking a meeting

Visitors can book a meeting for today or any of the following 13 dates in the calendar’s base time zone. Start times are spaced 15 minutes apart. The full meeting must fit within working hours and be free of bookings. If one meeting ends at 10:30, the next can start at 10:30.

## Technology stack

- Fastify and TypeScript for the API
- Svelte, TypeScript, and Vite for the web app, with shadcn-svelte components and Tailwind CSS
- TypeSpec for the HTTP contract, OpenAPI 3.1 for the generated specification, and Hey API for the TypeScript SDK
- Vitest for HTTP tests and Playwright Core for browser tests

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

The browser tests use an installed copy of Google Chrome. On a development machine without Chrome, run `mise exec -- npx playwright-core install chrome`.

## Commit messages

Use Conventional Commits for new commits. Write `type: description` or add a scope, as in `feat(api): add a health endpoint` and `fix(web): show the API connection status`. Use `!` before the colon or a `BREAKING CHANGE:` footer for a breaking change. [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)

Use `feat` for features and `fix` for bug fixes. Other accepted types are `build`, `chore`, `ci`, `docs`, `perf`, `refactor`, `revert`, `style`, and `test`. The hk commit-message hook checks the message locally. The full quality gate checks non-merge commits whose tree contains the hook.

## Releases

Before enabling Release Please on `main`, add the Actions repository secret `RELEASE_PLEASE_TOKEN` under **Settings → Secrets and variables → Actions**. Use a fine-grained personal access token restricted to this repository, with read and write access to **Contents** (release branch, tags and releases), **Pull requests** (release PR), and **Issues** (labels). The token lets release PR creation and updates trigger the existing Quality gates workflow automatically. Only the release job receives it.

On each push to `main`, Release Please uses Conventional Commits to open or update one release PR for the root Node package. The starting version is `0.1.0`. Review the proposed version in `package.json`, `package-lock.json`, and `.release-please-manifest.json`, and read the release notes in `CHANGELOG.md`.

The repository allows only rebase merges, so each Conventional Commit reaches `main` once. A merge commit would carry the PR title in its body, and Release Please would list a Conventional PR title as a second changelog entry.

Before merging, verify that Quality gates succeeded for the latest release PR commit. From the checkout, set `pr` to the release PR number and run:

```sh
head_sha=$(gh pr view "$pr" --json headRefOid --jq .headRefOid)
gh run list --workflow quality.yml --event pull_request --commit "$head_sha" --limit 1 \
  --json headSha,status,conclusion,url
```

Merge when the returned SHA matches the current PR head and the run shows `completed` and `success`. An empty list means a matching run has yet to appear. Merging the release PR triggers Release Please to tag the reviewed version (for example, `v0.1.1`) and publish its changelog entry as a GitHub Release. The npm package stays private.

## Usage

Run `mise run dev` to start Fastify and Vite as background daemons. Open the local URL printed by Vite. Mise assigns ports per checkout so multiple worktrees can run at once. The main page displays the API connection status and introduces Call Calendar. Choose **Go as a calendar owner** to see the meeting types and durations, or **Go as a visitor** to open the booking page.

| Command | Purpose |
| --- | --- |
| `mise daemons status` | Show the API and frontend status and ports. |
| `mise daemons logs web` | Read Vite's output. Use `api` for Fastify's output. |
| `mise daemons stop` | Stop both development servers. |
| `mise run generate` | Compile `spec/main.tsp` to `spec/generated/openapi.yaml` and regenerate the client in `web/src/sdk/`. Run after editing the contract. |
| `mise run test` | Run the HTTP and browser tests against local servers on temporary ports. |
| `mise run check` | Run ESLint, type checks, the HTTP and browser tests, generation checks, OpenAPI and workflow linting, a Git history secret scan, and a dependency vulnerability scan. |
| `mise run build` | Type-check both apps and build the web app into `web/dist/`. |
| `mise exec -- npx shadcn-svelte add <component>` | Add a UI component to `web/src/lib/components/ui/` from the repository root. |

The Quality gates workflow runs the same command on pull requests, pushes to `main`, and every Monday. The OSV scan requires network access and includes development dependencies from `package-lock.json`. The generation check uses a temporary directory and compares both generated outputs with the working tree.

## Run with Docker

The image contains the API and the built web app, and it needs no database or other services. From the repository root, run:

```bash
docker build -t call-calendar .
docker run --rm -e PORT=8080 -p 8080:8080 call-calendar
```

Open <http://localhost:8080>.

| Variable | Default in the image | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | The port the app listens on. |
| `CALENDAR_TIME_ZONE` | `Europe/Belgrade` | The calendar's IANA time zone. |
| `HOST` | `0.0.0.0` | The address the app listens on. |

## Deployment

Render builds the `Dockerfile` using the settings in `render.yaml`. It deploys each push to `main` after the CI checks pass. To deploy your own copy, choose **New → Blueprint** in the [Render Dashboard](https://dashboard.render.com) and select your fork.

### Render MCP server

`.mcp.json` connects Claude Code to [Render's MCP server](https://render.com/docs/mcp-server), so you can ask about deploys and logs. Sign-in uses OAuth, and the file contains no key.

1. Run `claude` in the repository and approve the `render` server.
2. Enter `/mcp`, select `render`, and sign in to Render in your browser.

The server can change environment variables and trigger deploys, so review each action before approving it. Keep API keys and tokens out of `.mcp.json`.

## Planned booking scenarios

### Scenario 1 — The owner creates a meeting type

1. From the main page, choose **Go as a calendar owner**, then click **Create a new meeting type**. A dialog opens.
2. Enter the title, description, and duration, then click **Create**.
3. The new meeting type appears in the list of meeting types.

### Scenario 2 — A visitor books a slot

1. Choose **Go as a visitor**. Once the calendar has a time zone, the page shows slots for **Short session**, grouped by date. Choose another meeting type to see the times that fit its duration.
2. Choose a slot. The dialog shows the meeting type, date, start and end times, and calendar time zone.
3. Enter a title and description, then confirm. If the start time has passed or another visitor booked an overlapping interval, choose a new slot. The form keeps your text.
4. After confirmation, the page stays on the selected date and meeting type. The confirmation shows the booked date, time range, and time zone. Other visitors see the interval as **Occupied**. Your title and description stay private.

See the [visitor workflow specification](https://github.com/AndreyRyab/ai-for-developers-project-386/issues/16) for the full booking and availability rules.

<!-- Add examples of how to run the service and an asciinema recording for prospective employers to review. -->

---

<details>
<summary>Hexlet automated tests</summary>

The tests run on each commit through `.github/workflows/hexlet-check.yml`. Keep the workflow file and preserve both its name and the repository name.

</details>

## About Hexlet

[Hexlet](https://ru.hexlet.io/) is a programming school that offers courses with hands-on practice, mentor support, and real projects that students can include on their résumés. This repository is one of those projects.
