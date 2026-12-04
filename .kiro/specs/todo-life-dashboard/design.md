# Design Document

## Overview

The To-Do Life Dashboard is a single-page web application delivered as three files: `index.html`, `css/style.css`, and `js/app.js`. It has no build step, no server, and no external dependencies. All five widgets — Greeting, Focus Timer, To-Do List, Quick Links, and Background Customization — are rendered into a single HTML page and driven by one JavaScript module. Persistence is handled exclusively through the browser's `localStorage` API.

The design goal is a self-contained dashboard that loads in under two seconds on any modern device, works offline, and adapts to viewports from 320 px to 2 560 px.

---

## Architecture

### File Layout

```
project-root/
├── index.html          # Markup for all five widgets
├── css/
│   └── style.css       # All styles, including responsive breakpoints
└── js/
    └── app.js          # All behaviour: state, DOM manipulation, timers, persistence
```

No other CSS or JavaScript files are permitted (Requirement 6.2).

### Execution Model

`app.js` is loaded at the bottom of `<body>` (or with `defer`) so the DOM is ready before any script executes. There is no module bundler; the entire application is one IIFE or top-level script block.

### Component Boundaries

Each widget is an independent logical unit that owns:
- its DOM subtree (identified by a stable `id` attribute),
- its slice of `localStorage` (a dedicated key), and
- its controller functions in `app.js`.

Widgets do not share mutable state with each other. The only cross-widget interaction is the Background Manager responding to load, which is independent of other widgets.

```mermaid
graph TD
    HTML[index.html] --> GW[Greeting Widget]
    HTML --> FT[Focus Timer]
    HTML --> TDL[To-Do List]
    HTML --> QL[Quick Links]
    HTML --> BG[Background Manager]

    GW -->|setInterval 1 s| Clock[System Clock]
    FT -->|setInterval 1 s| Countdown[Countdown Engine]
    TDL -->|read/write| LS_Tasks[localStorage: dashboard_tasks]
    QL -->|read/write| LS_Links[localStorage: dashboard_links]
    BG -->|read/write| LS_BG[localStorage: dashboard_background]
    FT -->|read/write| LS_FT[localStorage: dashboard_timer_duration]
```

---

## Components and Interfaces

### 1. Greeting Widget

**DOM target:** `#greeting-widget`

**Responsibilities:**
- Display the current time in `HH:MM:SS` (24-hour, zero-padded).
- Display the current date in long weekday format (e.g., "Monday, December 4, 2026").
- Display a greeting string based on the current hour.

**Key functions:**

```js
function initGreeting()
// Calls updateGreeting() immediately, then schedules it every 1 000 ms via setInterval.

function updateGreeting()
// Reads new Date(), updates the time, date, and greeting DOM elements.

function getGreetingForHour(hour: number): string
// Pure function. Returns one of:
//   "Pagi, Boss!!"   for  5 ≤ hour ≤ 11
//   "Good Afternoon, Babe.<3" for 12 ≤ hour ≤ 17
//   "Good Evening"   for 18 ≤ hour ≤ 20
//   "Tidur woyy!!"     for 21 ≤ hour ≤ 23 | 0 ≤ hour ≤ 4

function formatTime(date: Date): string
// Returns zero-padded HH:MM:SS string.

function formatDate(date: Date): string
// Returns locale-formatted date string using
// date.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
```

---

### 2. Focus Timer

**DOM target:** `#focus-timer`

**Responsibilities:**
- Maintain a countdown in whole seconds.
- Expose Start, Stop, Reset, and Customize controls.
- Validate custom duration input (1–999 minutes).
- Notify the user when the countdown hits 00:00.
- Persist the custom duration across page reloads.

**Internal state (module-scoped variables):**

```js
let timerInterval = null;      // setInterval handle, or null when paused
let remainingSeconds = 1500;   // Current countdown value
let currentDuration = 1500;    // Most recently set duration (seconds)
```

**Key functions:**

```js
function initTimer()
// Loads persisted duration from localStorage, sets remainingSeconds and currentDuration,
// renders the display, attaches event listeners to all four controls.

function startTimer()
// No-op if timerInterval is already set.
// Sets timerInterval = setInterval(tickTimer, 1000).

function stopTimer()
// Clears timerInterval, sets it to null. Retains remainingSeconds.

function resetTimer()
// Calls stopTimer(), sets remainingSeconds = currentDuration, renders display.

function tickTimer()
// Decrements remainingSeconds by 1.
// If remainingSeconds <= 0: calls stopTimer(), sets remainingSeconds = 0,
//   renders "00:00", then calls notifyTimerComplete().
// Otherwise: renders the updated display.

function setCustomDuration(minutes: number): boolean
// Validates that minutes is a whole number and 1 ≤ minutes ≤ 999.
// Returns false and shows an inline error if invalid.
// On success: currentDuration = minutes * 60, persists to localStorage,
//   calls resetTimer(), returns true.

function formatTimerDisplay(seconds: number): string
// Returns zero-padded MM:SS string.
// mm = Math.floor(seconds / 60), ss = seconds % 60.

function notifyTimerComplete()
// Calls alert("Focus session complete!") or plays an AudioContext beep
// (simple 440 Hz oscillator, 0.3 s) if Web Audio API is available.

function persistTimerDuration()
// localStorage.setItem('dashboard_timer_duration', currentDuration.toString())

function loadTimerDuration(): number
// Returns parseInt(localStorage.getItem('dashboard_timer_duration'), 10) || 1500
```

---

### 3. To-Do List

**DOM target:** `#todo-list`

**Responsibilities:**
- Add tasks (non-empty text only).
- Render each task with Edit, Complete, and Delete controls.
- Support in-place editing with the same whitespace validation.
- Toggle completion with visual strikethrough.
- Persist all changes to `localStorage` immediately.

**Key functions:**

```js
function initTodo()
// Loads tasks from localStorage, renders all tasks, attaches add-task listener.

function loadTasks(): Task[]
// Parses JSON from localStorage key 'dashboard_tasks'.
// Returns [] if key is absent or JSON is invalid.

function saveTasks(tasks: Task[])
// localStorage.setItem('dashboard_tasks', JSON.stringify(tasks))

function addTask(description: string)
// Trims description. If empty: shows inline error, returns.
// Creates Task { id: crypto.randomUUID(), text: trimmed, completed: false }.
// Appends to tasks array, calls saveTasks(), calls renderTask().

function deleteTask(id: string)
// Removes task with matching id from array, calls saveTasks(), removes DOM node.

function toggleComplete(id: string)
// Flips task.completed, calls saveTasks(), toggles CSS class on DOM node.

function beginEdit(id: string)
// Replaces task text node with an <input> containing current text.
// Binds confirmEdit and cancelEdit.

function confirmEdit(id: string, newText: string)
// Trims newText. If empty: calls cancelEdit(), shows inline error.
// Otherwise: updates task.text, calls saveTasks(), re-renders the task row.

function cancelEdit(id: string)
// Restores original task text node without saving.

function renderTask(task: Task): HTMLElement
// Builds and returns a <li> element for one task.
// Sets data-id attribute. Applies 'completed' CSS class if task.completed is true.

function renderAllTasks(tasks: Task[])
// Clears #todo-list <ul>, iterates tasks, appends renderTask() output for each.
```

---

### 4. Quick Links

**DOM target:** `#quick-links`

**Responsibilities:**
- Accept label + URL pairs.
- Validate label non-empty, URL non-empty, URL begins with `http://` or `https://`.
- Render each link as a `<button>` (or `<a>`) that opens in a new tab.
- Support deletion.
- Persist to `localStorage`.

**Key functions:**

```js
function initLinks()
// Loads links from localStorage, renders all, attaches add-link listener.

function loadLinks(): Link[]
// Parses JSON from localStorage key 'dashboard_links'. Returns [] on failure.

function saveLinks(links: Link[])
// localStorage.setItem('dashboard_links', JSON.stringify(links))

function addLink(label: string, url: string)
// Trims both inputs.
// If label is empty: shows inline error.
// If url is empty: shows inline error.
// If url does not start with 'http://' or 'https://': shows inline error.
// All validations pass: creates Link { id: crypto.randomUUID(), label, url },
//   appends to links array, calls saveLinks(), calls renderLink().

function deleteLink(id: string)
// Removes link with matching id, calls saveLinks(), removes DOM node.

function renderLink(link: Link): HTMLElement
// Returns an <a> element with href=link.url, target="_blank", rel="noopener noreferrer",
// text content = link.label, and a sibling Delete <button>.

function renderAllLinks(links: Link[])
// Clears link container, renders each link.
```

---

### 5. Background Manager

**DOM target:** `document.body` (applies CSS to `<body>`)

**Responsibilities:**
- Apply a full-cover background from a hex color or a Base64 data URL.
- Validate MIME type for uploaded files.
- Persist the choice to `localStorage`.
- Restore on load; fall back to `#1a1a2e`.

**Key functions:**

```js
function initBackground()
// Calls loadBackground() and applies the result.

function loadBackground(): BackgroundState
// Reads localStorage key 'dashboard_background'.
// Returns parsed JSON or { type: 'color', value: '#1a1a2e' } as default.

function saveBackground(state: BackgroundState)
// localStorage.setItem('dashboard_background', JSON.stringify(state))

function applyBackground(state: BackgroundState)
// If state.type === 'color':
//   document.body.style.backgroundColor = state.value;
//   document.body.style.backgroundImage = 'none';
// If state.type === 'image':
//   document.body.style.backgroundImage = `url("${state.value}")`;
//   document.body.style.backgroundSize = 'cover';
//   document.body.style.backgroundPosition = 'center';

function onColorChange(hexValue: string)
// Builds BackgroundState { type: 'color', value: hexValue }.
// Calls applyBackground() and saveBackground().

function onFileUpload(file: File)
// Validates file.type against allowed set:
//   ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].
// If invalid: shows inline error message, returns.
// Reads file with FileReader.readAsDataURL().
// On load: builds BackgroundState { type: 'image', value: reader.result },
//   calls applyBackground() and saveBackground().
```

---

## Data Models

### Task

```js
{
  id:        string,   // crypto.randomUUID()
  text:      string,   // Non-empty, trimmed description
  completed: boolean   // false by default
}
```

### Link

```js
{
  id:    string,  // crypto.randomUUID()
  label: string,  // Non-empty display text
  url:   string   // Must start with http:// or https://
}
```

### BackgroundState

```js
{
  type:  'color' | 'image',
  value: string   // hex string (e.g. '#1a1a2e') or Base64 data URL
}
```

### LocalStorage Schema

| Key                       | Value type         | Content                                      |
|---------------------------|--------------------|----------------------------------------------|
| `dashboard_tasks`         | JSON string        | Serialized `Task[]`                          |
| `dashboard_links`         | JSON string        | Serialized `Link[]`                          |
| `dashboard_background`    | JSON string        | Serialized `BackgroundState`                 |
| `dashboard_timer_duration`| Numeric string     | Custom duration in seconds (e.g. `"1500"`)   |

### HTML Structure Skeleton

```html
<body id="dashboard-body">
  <div id="greeting-widget">
    <span id="greeting-text"></span>
    <span id="time-display"></span>
    <span id="date-display"></span>
  </div>

  <div id="focus-timer">
    <span id="timer-display"></span>
    <div id="timer-controls">
      <button id="btn-start">Start</button>
      <button id="btn-stop">Stop</button>
      <button id="btn-reset">Reset</button>
      <button id="btn-customize">Customize</button>
    </div>
    <div id="timer-custom-form">
      <input id="custom-duration-input" type="number" min="1" max="999" />
      <button id="btn-set-duration">Set</button>
      <span id="timer-error" class="error-msg"></span>
    </div>
  </div>

  <div id="todo-list">
    <form id="add-task-form">
      <input id="task-input" type="text" />
      <button type="submit">Add</button>
      <span id="task-error" class="error-msg"></span>
    </form>
    <ul id="task-list"></ul>
  </div>

  <div id="quick-links">
    <form id="add-link-form">
      <input id="link-label-input" type="text" placeholder="Label" />
      <input id="link-url-input" type="text" placeholder="https://..." />
      <button type="submit">Add Link</button>
      <span id="link-error" class="error-msg"></span>
    </form>
    <div id="links-container"></div>
  </div>

  <div id="background-manager">
    <input id="bg-color-picker" type="color" value="#1a1a2e" />
    <input id="bg-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
    <span id="bg-error" class="error-msg"></span>
  </div>
</body>
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting reflects the current hour

*For any* hour value in the range 0–23, the string returned by `getGreetingForHour(hour)` must be one of the four defined greetings, and the mapping must be exhaustive and non-overlapping: every integer hour maps to exactly one greeting.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Timer display round-trip

*For any* whole number of seconds `s` where `0 ≤ s ≤ 59940` (999 minutes × 60), `formatTimerDisplay(s)` must produce a string in the form `MM:SS` where `MM = Math.floor(s / 60)` and `SS = s % 60`, both zero-padded to two digits, and the string must be parseable back to the original `s`.

**Validates: Requirements 2.2**

---

### Property 3: Custom duration validation is a pure predicate

*For any* integer input `m`, `setCustomDuration(m)` must accept the input and persist it if and only if `1 ≤ m ≤ 999`. For every value outside that range, it must reject the input and leave `currentDuration` unchanged.

**Validates: Requirements 2.6, 2.7**

---

### Property 4: Task addition grows the list

*For any* non-empty task description string (after trimming), calling `addTask(description)` on a task list of length `n` must produce a task list of length `n + 1`, with the new task appearing in the list with the submitted text and `completed: false`.

**Validates: Requirements 3.1**

---

### Property 5: Whitespace-only task descriptions are rejected

*For any* string composed entirely of whitespace characters, calling `addTask(description)` must leave the task list unchanged (same length and same contents).

**Validates: Requirements 3.2**

---

### Property 6: Task persistence round-trip

*For any* array of `Task` objects, calling `saveTasks(tasks)` followed immediately by `loadTasks()` must return an array structurally equal to `tasks` (same ids, texts, and completion states, in the same order).

**Validates: Requirements 3.8, 3.9**

---

### Property 7: Toggle completion is an involution

*For any* task, calling `toggleComplete(id)` twice in succession must leave the task's `completed` field equal to its original value. After the first call it must be the negation of the original.

**Validates: Requirements 3.6**

---

### Property 8: Link URL validation accepts only http/https

*For any* label and URL string pair, `addLink(label, url)` must add a link if and only if the label is non-empty (after trimming) and the URL is non-empty and begins with `http://` or `https://`. Every other combination must be rejected and leave the links array unchanged.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 9: Link persistence round-trip

*For any* array of `Link` objects, calling `saveLinks(links)` followed immediately by `loadLinks()` must return an array structurally equal to `links` (same ids, labels, and URLs, in the same order).

**Validates: Requirements 4.6, 4.7**

---

### Property 10: Background persistence round-trip

*For any* `BackgroundState` object (either `type: 'color'` with a hex string, or `type: 'image'` with a data URL), calling `saveBackground(state)` followed by `loadBackground()` must return an object deeply equal to `state`.

**Validates: Requirements 5.5, 5.6**

---

### Property 11: File MIME validation accepts only allowed types

*For any* file object, `onFileUpload(file)` must call `applyBackground` and persist the result if and only if `file.type` is one of `image/jpeg`, `image/png`, `image/webp`, or `image/gif`. For any other MIME type the background state must remain unchanged.

**Validates: Requirements 5.4**

---

## Error Handling

Each widget uses an inline `<span class="error-msg">` element adjacent to its form. Error messages are:
- set to a non-empty string to display, and
- cleared (set to `""`) when the user next interacts with the input or on a successful operation.

**Specific error conditions and messages:**

| Widget | Condition | Message |
|---|---|---|
| Focus Timer | Duration outside 1–999 | "Please enter a whole number between 1 and 999." |
| To-Do List (add) | Empty/whitespace description | "Task description cannot be empty." |
| To-Do List (edit) | Empty/whitespace after edit | "Task description cannot be empty." |
| Quick Links (add) | Empty label | "Link label cannot be empty." |
| Quick Links (add) | Empty URL | "URL cannot be empty." |
| Quick Links (add) | URL missing protocol | "URL must start with http:// or https://" |
| Background | Unsupported MIME type | "Only JPEG, PNG, WebP, and GIF files are supported." |

**Timer completion:** a `window.alert("Focus session complete! Take a break.")` is used as a cross-browser fallback. If the Web Audio API (`AudioContext`) is available, a 440 Hz beep (duration 0.3 s, gain 0.1) is played and the alert is suppressed to avoid blocking the page.

**localStorage errors:** `setItem` can throw `QuotaExceededError` when storage is full (most likely when saving a large Base64 image). All `localStorage.setItem` calls are wrapped in a `try/catch`; on failure a brief notice is shown to the user and the in-memory state remains valid.

**JSON parse errors:** `loadTasks()`, `loadLinks()`, and `loadBackground()` wrap `JSON.parse` in a `try/catch`. On failure they return the safe default (`[]` or the default `BackgroundState`), preventing a corrupt key from breaking the page.

---

## Testing Strategy

### Unit Tests

Unit tests target pure functions and can be run with any test runner (e.g. Vitest or Jest with jsdom). Focus areas:

- **`getGreetingForHour`** — example inputs for each of the four time bands and all boundary hours (5, 12, 18, 21, 0, 4).
- **`formatTime` / `formatDate`** — edge cases: midnight, noon, single-digit minutes/seconds.
- **`formatTimerDisplay`** — values 0, 59, 60, 3599, 59940.
- **`setCustomDuration`** — boundary cases: 0, 1, 999, 1000, non-integer.
- **`addTask` / `confirmEdit`** — empty string, whitespace-only string, normal string.
- **`addLink`** — all combinations of empty/valid label × empty/no-protocol/valid URL.
- **`onFileUpload`** — each allowed MIME type, and two invalid types.

### Property-Based Tests

The correctness properties above are suitable for property-based testing. The recommended library is **fast-check** (framework-agnostic, works with Vitest or Jest).

Each property test must be tagged with:

> `Feature: todo-life-dashboard, Property N: <property_text>`

Minimum 100 iterations per property test.

| Property | Generator strategy |
|---|---|
| P1 – Greeting hour mapping | `fc.integer({ min: 0, max: 23 })` |
| P2 – Timer display round-trip | `fc.integer({ min: 0, max: 59940 })` |
| P3 – Duration validation predicate | `fc.integer({ min: -1000, max: 2000 })` |
| P4 – Task addition grows list | `fc.string({ minLength: 1 })` trimmed non-empty + arbitrary task array |
| P5 – Whitespace rejection | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| P6 – Task persistence round-trip | `fc.array(fc.record({ id: fc.uuid(), text: fc.string(), completed: fc.boolean() }))` |
| P7 – Toggle is involution | arbitrary task array + arbitrary valid id |
| P8 – Link URL validation | `fc.string()` × `fc.string()` for all branches |
| P9 – Link persistence round-trip | `fc.array(fc.record({ id: fc.uuid(), label: fc.string(), url: fc.webUrl() }))` |
| P10 – Background persistence round-trip | `fc.oneof(colorState generator, imageState generator)` |
| P11 – MIME validation | `fc.constantFrom(...)` for allowed and disallowed MIME types |

### Integration / Manual Tests

Because the application has no backend and renders entirely in the browser, end-to-end behavior is verified manually or with a browser automation tool (e.g. Playwright):

- Load the page; confirm all five widgets render within 2 seconds.
- Complete a full Pomodoro cycle (shortened to 1 minute for testing).
- Reload the page; confirm tasks, links, timer duration, and background are restored.
- Test on Chrome, Firefox, Edge, and Safari at 320 px, 768 px, and 1920 px viewport widths.
- Verify that uploading a 2 MB JPEG applies the background, and that uploading a `.pdf` shows the error message.
- Verify that setting and then reloading with a custom timer duration restores the custom value.
