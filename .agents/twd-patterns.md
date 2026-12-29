# TWD Project Patterns

## Project Configuration

- **Framework**: React 19 + React Router v7 (data mode, `createBrowserRouter`)
- **Vite base path**: /
- **Dev server port**: 5173
- **App URL**: http://localhost:5173
- **Dev command**: npm run dev
- **Default branch**: main
- **Entry point**: src/main.tsx (TWD is loaded by the `twd()` plugin in `vite.config.ts`)
- **Public folder**: public/ (no `mock-sw.js`: the plugin serves it)
- **Type-check command**: npx tsc -b
- **Test lint**: npm run lint:twd
- **Closing run**: full suite

### Runner Commands

twd-cli drives its own headless browser and starts the app with `npm run dev -- --strictPort` (`webServer` in `twd.config.json`). A dev server that is already up is used and left running. json-server is not needed: every request is mocked.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should display the todo list"
npx twd-cli run --test "should create" --test "should delete"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should display the todo list"

# Lint TWD tests, applying the safe fixes (no dev server needed)
npx twd-lint --fix
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

With `CI` set, coverage also needs `VITE_COVERAGE=true` (see `requireEnv` in `vite.config.ts`).

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
```

Tests live in `src/twd-tests/*.twd.test.{ts,tsx}`, with JSON mocks in `src/twd-tests/mocks/`.

## Visit Paths

```typescript
await twd.visit("/");
await twd.visit("/todos");
await twd.visit("/planner");
await twd.visit("/qr-scanner");
```

## Standard beforeEach

```typescript
beforeEach(() => {
  twd.clearRequestMockRules();
  twd.clearComponentMocks();
});
```

There is no store or query cache. The loader runs on every visit.

## Loaders and Actions

They run in the browser, so `twd.mockRequest` answers their requests. Mock before `twd.visit`.

- After a successful action the loader runs again: mock the `GET` with the new data before the click that submits.
- An action that answers with a 4xx or 5xx status does not run the loader again. The page shows the message in a `role="alert"`.
- A loader that fails shows `src/components/LoadError.tsx`.

## Component Mocks

`/qr-scanner` wraps the camera in `<MockedComponent name="qrScanner">`. Replace it before the visit with `twd.mockComponent("qrScanner", FakeScanner)`. The fake gets the props of the real component.

## API Service Types

Service/API types are located in: `src/api/`

Read files in this folder to understand endpoint URLs and response shapes when writing mock data.

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run.

## CSS / Component Library

- **Library**: shadcn/ui (Radix UI + Tailwind)
- **Docs**: https://ui.shadcn.com/docs

When writing tests, refer to library docs for correct ARIA roles and component structure.

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered in portals (modals, dropdowns, tooltips):

```typescript
import { screenDomGlobal } from "twd-js";
const modal = screenDomGlobal.getByRole("dialog");
```
