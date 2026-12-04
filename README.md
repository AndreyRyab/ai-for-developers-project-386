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

- Miscellaneous

## Installation

<!-- Describe how to clone the repository, install dependencies, and set environment variables. -->

```bash
git clone https://github.com/AndreyRyab/ai-for-developers-project-386.git
cd ai-for-developers-project-386
```

## Usage

### Scenario 1 — The owner creates a meeting type

1. Open the main page and click **Create a new meeting type**. A dialog opens.
2. Enter the title, description, and duration, then click **Create**.
3. The new meeting type appears in the list of meeting types.

### Scenario 2 — A user books a slot

1. Open the application to see the available slots grouped by date.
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
