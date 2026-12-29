# TWD + React Router in data mode: a mini tutorial

A small app built with React 19 and [React Router](https://reactrouter.com/) v7 in [data mode](https://reactrouter.com/start/modes), and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see what TWD gives you, one step at a time.

![TWD sidebar at work on a React Router data mode app: a test plans a weekly todo, its next dates appear in a preview table, and then every test runs](docs/twd-sidebar.gif)

Those are real tests, clicking through the real pages in the browser. No backend is running: TWD mocks every request.

> [!NOTE]
> The [TWD tutorial](https://twd.dev/tutorial/) uses another repository, [twd-tutorial](https://github.com/BRIKEV/twd-tutorial), with 12 lessons. Start there to learn TWD step by step. The tags of the old tutorial still work here.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, visit a route, check the result |
| [3. Test loaders and actions](#3-test-loaders-and-actions) | What is particular to React Router in data mode |
| [4. Mock a component](#4-mock-a-component) | A QR scanner tested without a camera |
| [5. Run them headlessly](#5-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [6. Contract testing](#6-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [7. Code coverage](#7-code-coverage) | Which lines your tests never reach |
| [8. Video of a test](#8-video-of-a-test) | A clip for whoever reviews your pull request |
| [9. All of it in CI](#9-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

You don't need an API to run the tests. To use the app by hand, run `npm run serve:dev` instead: it also starts a JSON Server on port 3001.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/todoList.twd.test.ts`](src/twd-tests/todoList.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server. There is nothing to add to `main.tsx`, and no service worker to copy to `public/`:

```ts
twd({
  testFilePattern: '/**/*.twd.test.{ts,tsx}',
  search: true, // filter box
  pace: true, // speed selector
}),
```

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todoList.twd.test.ts`:

```ts
it("should delete a todo", async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response: todoListMock,
    status: 200,
  });
  await twd.mockRequest("deleteTodo", {
    method: "DELETE",
    url: "/api/todos/1",
    response: {},
    status: 200,
  });

  // 2. Use the page as a person would
  await twd.visit("/todos");
  const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });
  await userEvent.click(deleteButtons[0]);

  // 3. Check what happened
  await twd.waitForRequest("deleteTodo");
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Test loaders and actions

In data mode, loaders and actions run in the browser. TWD mocks the requests they make, so a test visits the real route and needs no stub or wrapper. Routes, forms and errors all take part.

Four details to know:

- **After an action, the loader runs again.** To see the new list, mock the `GET` with the new data before you submit:

  ```ts
  // The list is empty when the page loads
  await mockTodoList([]);
  await twd.visit("/todos");
  await fillForm();

  // The loader will ask again after the action
  await mockTodoList([{ id: "3", ...newTodo }]);
  await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));
  twd.should(await screenDom.findByText("Test Todo"), "be.visible");
  ```

- **After a failed action, it does not.** The action in [`src/pages/TodoList/action.ts`](src/pages/TodoList/action.ts) returns `data(..., { status: 500 })` when the API fails. The page stays, the form keeps its values, and `twd.getRequestCount("getTodoList")` is still 1.
- **Every visit starts fresh.** `twd.visit` to the same path unmounts the page first, so the state is new and the loader runs again. There is no cache to reset between tests.
- **A retry after a failed loader is a navigation.** The **Try again** button in [`LoadError.tsx`](src/components/LoadError.tsx) calls `navigate(".", { replace: true })`. With `useRevalidator`, the error sometimes stayed on the page when the answer was very fast. Repeating the tests with a slow CPU, as in [step 5](#5-run-them-headlessly), is what showed it.

The planner, at `/planner`, puts all of this in one form. Its fields depend on the frequency, a table previews the next dates, and a plan that could not be saved stays in the form:

![Recurring todo form in a React Router app during a TWD test: three weekdays and a start date are chosen, six dates appear and the plan is saved](docs/planner.gif)

Its test checks the dates without mocking the clock, because the preview starts from the date typed in the form:

```ts
await fillGymPlan(); // Monday, Wednesday and Friday, from 5 January 2027

// 5 January is a Tuesday, so the first date is the day after
expect(await previewFrom("6 Jan 2027")).to.deep.equal([
  "6 Jan 2027", "8 Jan 2027", "11 Jan 2027", "13 Jan 2027", "15 Jan 2027", "18 Jan 2027",
]);
```

See all of them in [`planner.twd.test.ts`](src/twd-tests/planner.twd.test.ts).

If your app uses framework mode, loaders run on the server and the tests are different. See [twd-react-router](https://github.com/BRIKEV/twd-react-router).

## 4. Mock a component

The page at `/qr-scanner` needs a camera, which a test does not have. The scanner is wrapped in `MockedComponent`, from `twd-js/ui`:

```tsx
<MockedComponent name="qrScanner">
  <Scanner
    onScan={handleScan}
    onError={(error: unknown) => handleError(error as Error)}
  />
</MockedComponent>
```

The test replaces it, before the visit, with a component that gets the same props. This is a shorter version of one in [`qrScanner.twd.test.tsx`](src/twd-tests/qrScanner.twd.test.tsx):

```tsx
beforeEach(() => {
  twd.clearComponentMocks(); // a mock stays until it is cleared
});

it("should show a scanned code", async () => {
  twd.mockComponent("qrScanner", ({ onScan }: ScannerProps) => (
    <button onClick={() => onScan([{ rawValue: "1234567890" }])}>Scan</button>
  ));
  await twd.visit("/qr-scanner");

  await userEvent.click(await screenDom.findByRole("button", { name: "Scan" }));
  twd.should(await screenDom.findByText("1 code(s) detected"), "be.visible");
});
```

Only the camera is fake. The list, the duplicates and the **Clear all** button are the real ones.

Two more kinds of test in this repo:

- [`testin-library.twd.test.tsx`](src/twd-tests/testin-library.twd.test.tsx) mounts one component with React Testing Library, without its page.
- [`landingLayout.twd.test.ts`](src/twd-tests/landingLayout.twd.test.ts) saves the layout of a page and compares it later. Two of its tests are skipped because they fail on purpose: remove a `.skip` to see how a layout change is reported.

More: [component mocking](https://twd.dev/component-mocking), [component testing](https://twd.dev/component-testing) and [layout snapshots](https://twd.dev/layout-snapshots).

## 5. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "create a todo"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

## 6. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`src/twd-tests/mocks/todoList.json`](src/twd-tests/mocks/todoList.json), add a field to the second todo that the API does not have:

```diff
  "id": "2",
+ "priority": "high",
  "title": "Build Todo App",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails:

```
MOCK ✗ GET /todos (200) — mock "getTodoList" — in "Todo List Page > should display the todo list"
    → response[1].priority: unexpected property "priority"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

`strict` is what makes an extra field an error. Missing fields and wrong types are always reported.

More: [contract testing](https://twd.dev/contract-testing).

## 7. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

When the `CI` variable is set, the code is only instrumented if `VITE_COVERAGE` is `true` too. The workflow sets it on the job.

Look at the uncovered lines rather than the total. In `src/pages/TodoList/action.ts` they show the answer to a failed delete, which has no test yet: a good first one to write yourself.

More: [coverage](https://twd.dev/coverage).

## 8. Video of a test

```sh
npx twd-cli run --record --test "create a todo"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#11](https://github.com/BRIKEV/twd-docs-tutorial/pull/11).

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 9. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints, builds and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
data/                    # JSON Server data
src/
├── api/                 # API client
├── components/          # Layout, load error and shadcn/ui components
├── lib/                 # Dates of a recurring todo, and a class name helper
├── pages/               # One folder per page, with its loader and action
├── AppRoutes.tsx        # Route table
├── index.css            # Styles
└── twd-tests/           # TWD tests and their mocks
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm test` | The same as `npm run test:ci` |
| `npm run build` | Type-checks and builds for production, without TWD or its service worker |
| `npm run preview` | Serves the production build |
| `npm run lint` | Runs ESLint, with the TWD rules included |
| `npm run serve` | Starts only the JSON Server |

## Learn more

- [TWD documentation](https://twd.dev/)
- [TWD tutorial](https://twd.dev/tutorial/), with its [repository of 12 lessons](https://github.com/BRIKEV/twd-tutorial)
- [React Router documentation](https://reactrouter.com/)
- The same idea with other tools: [React Router in framework mode](https://github.com/BRIKEV/twd-react-router), [Vue](https://github.com/BRIKEV/twd-vue-example), [Solid](https://github.com/BRIKEV/twd-solid-example) and [VanJS](https://github.com/BRIKEV/twd-vanjs-example)
