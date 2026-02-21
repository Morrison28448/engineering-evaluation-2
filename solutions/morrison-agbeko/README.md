# Workflow Status Playground

A small full-stack app that demonstrates a workflow state system with **todo** → **in_progress** → **done** and a minimal UI to attempt transitions and see clear valid/invalid feedback.

## Approach

- **Workflow logic** lives in `workflow.js`: valid statuses, allowed transitions map, and a single `transition(from, to)` function that returns either success + new status or an error code and message. Error codes match the suggested artifact: `INVALID_STATUS`, `SELF_TRANSITION`, `INVALID_TRANSITION`.
- **Backend** (`server.js`): Express server with in-memory item store. Endpoints:
  - `GET /api/items` — list items (each includes `allowedNextStatuses` for the UI).
  - `POST /api/items` — create item (default status `todo`).
  - `PATCH /api/items/:id` — body `{ status }`; runs workflow validation and updates only if the transition is allowed; otherwise returns 400 with `errorCode` and `message`.
- **Frontend** (`public/`): Plain HTML/CSS/JS. Lists items with current status; only allowed next statuses are shown as buttons. On transition, the UI calls the API and shows success or the server error message (with distinct styling). Add-item form creates new todo items.

So: **transition rules are enforced in code** on the server; the UI only offers valid next steps and surfaces server-side validation errors for invalid requests (e.g. from devtools).

## Key tradeoffs

- **In-memory store**: Simple and no setup; data is lost on restart. Acceptable for a playground; in a real app this would be a DB.
- **No framework on frontend**: Keeps the solution small and easy to read; a real app would likely use a framework and possibly TypeScript.
- **Single transition per request**: PATCH only accepts one target status. Keeps the API and workflow API simple; history or multi-step flows would extend this.

## How to run

1. From this directory: `npm install` then `npm start`.
2. Open `http://localhost:3000` in a browser.
3. Add items, use the transition buttons (e.g. "→ in progress", "→ done"). Try invalid transitions via API (e.g. `PATCH` with `{ "status": "done" }` on a todo item) to see error feedback in the response and, if you hook it in the UI, in the message area.

**Optional validation** (using `test_cases.json`):

```bash
node validate.js
```

This runs the sample transition cases against `workflow.js` and prints pass/fail.

## What I'd improve with more time

- **Persistence**: Store items in a DB (e.g. SQLite or Postgres) and add a proper data layer.
- **Transition history**: Record each transition (from, to, timestamp) per item and expose it in the API and UI.
- **Configurable rules**: Load allowed statuses and transitions from config or DB so new statuses (e.g. `blocked`, `cancelled`) can be added without code changes.
- **UX**: Clearer labels, keyboard support, and maybe a simple diagram of allowed transitions on the page.
- **Tests**: Unit tests for `workflow.js` and integration tests for the API using the same error codes and cases.
