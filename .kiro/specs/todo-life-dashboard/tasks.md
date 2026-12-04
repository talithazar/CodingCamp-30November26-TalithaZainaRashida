# Implementation Plan: To-Do Life Dashboard

## Overview

Build a self-contained single-page dashboard in three files (`index.html`, `css/style.css`, `js/app.js`) with no external dependencies. Each widget is implemented incrementally, wired together at the end, and validated against `localStorage` persistence throughout.

## Tasks

- [x] 1. Scaffold project files and HTML skeleton
  - Create `index.html` with the full HTML structure from the design: `#greeting-widget`, `#focus-timer`, `#todo-list`, `#quick-links`, `#background-manager`, and all child elements with their stable `id` attributes
  - Create `css/style.css` as an empty file linked from `<head>`
  - Create `js/app.js` loaded with `defer` at the bottom of `<body>`, structured as a single top-level script block with five `init*` stubs called on `DOMContentLoaded`
  - _Requirements: 6.1, 6.2_

- [x] 2. Implement the Greeting Widget
  - [x] 2.1 Implement `getGreetingForHour`, `formatTime`, `formatDate`, `updateGreeting`, and `initGreeting` in `js/app.js`
    - `getGreetingForHour(hour)` returns the correct string for all 24 hour values per the four bands defined in the design
    - `formatTime` returns zero-padded HH:MM:SS; `formatDate` uses `toLocaleDateString` with the long weekday format
    - `initGreeting` calls `updateGreeting()` immediately then every 1 000 ms via `setInterval`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 2.2 Write property test for `getGreetingForHour` (Property 1)
    - **Property 1: Greeting reflects the current hour**
    - Use `fc.integer({ min: 0, max: 23 })` — every integer maps to exactly one greeting, no hour is unmapped
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**

  - [ ]* 2.3 Write unit tests for `formatTime`, `formatDate`, and `updateGreeting`
    - Cover midnight, noon, single-digit minutes/seconds, and each greeting boundary hour (0, 4, 5, 11, 12, 17, 18, 20, 21, 23)
    - _Requirements: 1.1, 1.2_

- [x] 3. Implement the Focus Timer
  - [x] 3.1 Implement timer state variables and `initTimer`, `startTimer`, `stopTimer`, `resetTimer`, `tickTimer`, and `formatTimerDisplay` in `js/app.js`
    - Module-scoped `timerInterval`, `remainingSeconds`, and `currentDuration` as specified in the design
    - `initTimer` loads persisted duration via `loadTimerDuration`, sets state, renders display, attaches listeners to `#btn-start`, `#btn-stop`, `#btn-reset`, `#btn-customize`
    - `tickTimer` stops and calls `notifyTimerComplete` when `remainingSeconds` reaches 0
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.8_

  - [x] 3.2 Implement `setCustomDuration`, `persistTimerDuration`, `loadTimerDuration`, and `notifyTimerComplete`
    - `setCustomDuration` validates 1 ≤ minutes ≤ 999 (whole number), persists on success, shows inline error on `#timer-error` on failure
    - `notifyTimerComplete` plays a 440 Hz Web Audio beep if `AudioContext` is available, otherwise falls back to `window.alert`
    - All `localStorage.setItem` calls wrapped in `try/catch` with user-visible notice on `QuotaExceededError`
    - _Requirements: 2.6, 2.7, 2.8_

  - [ ]* 3.3 Write property test for `formatTimerDisplay` (Property 2)
    - **Property 2: Timer display round-trip**
    - Use `fc.integer({ min: 0, max: 59940 })` — output is `MM:SS`, parseable back to original seconds
    - **Validates: Requirements 2.2**

  - [ ]* 3.4 Write property test for `setCustomDuration` (Property 3)
    - **Property 3: Custom duration validation is a pure predicate**
    - Use `fc.integer({ min: -1000, max: 2000 })` — accepts if and only if 1 ≤ m ≤ 999, leaves `currentDuration` unchanged on rejection
    - **Validates: Requirements 2.6, 2.7**

  - [ ]* 3.5 Write unit tests for Focus Timer
    - Boundary cases for `setCustomDuration`: 0, 1, 999, 1000, non-integer
    - Verify `resetTimer` restores `currentDuration`, not 1500, after a custom duration is set
    - Verify `stopTimer` retains `remainingSeconds`
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 4. Checkpoint — Greeting and Timer
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement the To-Do List
  - [x] 5.1 Implement `loadTasks`, `saveTasks`, `addTask`, `deleteTask`, `toggleComplete`, `renderTask`, `renderAllTasks`, and `initTodo` in `js/app.js`
    - `addTask` trims input, rejects empty/whitespace with inline error on `#task-error`, creates task with `crypto.randomUUID()`
    - `renderTask` returns a `<li>` with `data-id`, Edit/Complete/Delete controls, and applies `completed` CSS class when `task.completed` is true
    - `saveTasks` and `loadTasks` wrap `JSON.stringify`/`JSON.parse` in `try/catch`; `loadTasks` returns `[]` on failure
    - Every mutating operation calls `saveTasks` immediately
    - _Requirements: 3.1, 3.2, 3.6, 3.7, 3.8, 3.9_

  - [x] 5.2 Implement `beginEdit`, `confirmEdit`, and `cancelEdit`
    - `beginEdit` replaces the task text node with an `<input>` pre-filled with current text
    - `confirmEdit` trims new text; if empty calls `cancelEdit` and shows inline error; otherwise updates task, saves, re-renders row
    - `cancelEdit` restores original text node without writing to storage
    - _Requirements: 3.3, 3.4, 3.5_

  - [ ]* 5.3 Write property test for `addTask` — list growth (Property 4)
    - **Property 4: Task addition grows the list**
    - Use `fc.string({ minLength: 1 })` trimmed non-empty + arbitrary task array — list length increases by exactly 1, new task has correct text and `completed: false`
    - **Validates: Requirements 3.1**

  - [ ]* 5.4 Write property test for whitespace rejection (Property 5)
    - **Property 5: Whitespace-only task descriptions are rejected**
    - Use `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` — list remains unchanged after `addTask` call
    - **Validates: Requirements 3.2**

  - [ ]* 5.5 Write property test for task persistence round-trip (Property 6)
    - **Property 6: Task persistence round-trip**
    - Use `fc.array(fc.record({ id: fc.uuid(), text: fc.string(), completed: fc.boolean() }))` — `saveTasks` then `loadTasks` returns structurally equal array
    - **Validates: Requirements 3.8, 3.9**

  - [ ]* 5.6 Write property test for toggle involution (Property 7)
    - **Property 7: Toggle completion is an involution**
    - Arbitrary task array + arbitrary valid id — two consecutive `toggleComplete` calls restore original `completed` value; first call negates it
    - **Validates: Requirements 3.6**

  - [ ]* 5.7 Write unit tests for To-Do List
    - Empty string, whitespace-only string, and normal string inputs to `addTask` and `confirmEdit`
    - Verify `deleteTask` removes correct item by id and leaves others intact
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7_

- [x] 6. Implement Quick Links
  - [x] 6.1 Implement `loadLinks`, `saveLinks`, `addLink`, `deleteLink`, `renderLink`, `renderAllLinks`, and `initLinks` in `js/app.js`
    - `addLink` trims both inputs; shows inline error on `#link-error` for empty label, empty URL, or URL not starting with `http://` or `https://`
    - `renderLink` returns an `<a>` with `target="_blank"` and `rel="noopener noreferrer"` plus a sibling Delete button
    - `saveLinks` and `loadLinks` wrap JSON operations in `try/catch`; `loadLinks` returns `[]` on failure
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 6.2 Write property test for link URL validation (Property 8)
    - **Property 8: Link URL validation accepts only http/https**
    - Use `fc.string()` × `fc.string()` — link is added if and only if label non-empty and URL starts with `http://` or `https://`; every other combination leaves links array unchanged
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [ ]* 6.3 Write property test for link persistence round-trip (Property 9)
    - **Property 9: Link persistence round-trip**
    - Use `fc.array(fc.record({ id: fc.uuid(), label: fc.string(), url: fc.webUrl() }))` — `saveLinks` then `loadLinks` returns structurally equal array
    - **Validates: Requirements 4.6, 4.7**

  - [ ]* 6.4 Write unit tests for Quick Links
    - All combinations of empty/valid label × empty/no-protocol/valid URL
    - Verify `deleteLink` removes the correct link by id
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [x] 7. Checkpoint — To-Do List and Quick Links
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Background Manager
  - [x] 8.1 Implement `loadBackground`, `saveBackground`, `applyBackground`, `onColorChange`, `onFileUpload`, and `initBackground` in `js/app.js`
    - `applyBackground` sets `document.body.style.backgroundColor` for color type and `backgroundImage` / `backgroundSize` / `backgroundPosition` for image type
    - `onFileUpload` validates `file.type` against `['image/jpeg', 'image/png', 'image/webp', 'image/gif']`; shows inline error on `#bg-error` for invalid types; reads valid files with `FileReader.readAsDataURL`
    - `loadBackground` falls back to `{ type: 'color', value: '#1a1a2e' }` when key is absent or JSON is corrupt
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [ ]* 8.2 Write property test for background persistence round-trip (Property 10)
    - **Property 10: Background persistence round-trip**
    - Use `fc.oneof` with color-state generator (`fc.hexaString`) and image-state generator (`fc.string`) — `saveBackground` then `loadBackground` returns deeply equal object
    - **Validates: Requirements 5.5, 5.6**

  - [ ]* 8.3 Write property test for MIME validation (Property 11)
    - **Property 11: File MIME validation accepts only allowed types**
    - Use `fc.constantFrom` for allowed and disallowed MIME types — `onFileUpload` calls `applyBackground` only for the four allowed types; all others leave background state unchanged
    - **Validates: Requirements 5.4**

  - [ ]* 8.4 Write unit tests for Background Manager
    - Each allowed MIME type triggers `applyBackground`; two invalid types (e.g. `application/pdf`, `image/tiff`) trigger inline error
    - Verify default fallback when `localStorage` key is absent
    - _Requirements: 5.1, 5.4, 5.6, 5.7_

- [x] 9. Implement responsive CSS layout and visual styling
  - [x] 9.1 Write `css/style.css` with a responsive grid/flexbox layout for all five widgets
    - Minimum font size 14px for all body text and labels
    - Responsive breakpoints covering 320 px, 768 px, 1024 px, and 1920 px viewport widths
    - Apply `completed` class with strikethrough style for done tasks
    - Style `.error-msg` elements (hidden by default, visible and styled when non-empty)
    - Default background color `#1a1a2e` on `body`
    - _Requirements: 6.7, 6.8, 3.6_

  - [x] 9.2 Apply visual polish and cross-browser compatibility
    - Ensure all five widgets render correctly in Chrome, Firefox, Edge, and Safari (use standard CSS properties, no vendor-prefixed-only rules)
    - Verify timer display, task list, and link container are usable at 320 px width
    - _Requirements: 6.3, 6.7_

- [x] 10. Wire all widgets together and final integration
  - [x] 10.1 Add the `DOMContentLoaded` entry point in `js/app.js` that calls `initGreeting()`, `initTimer()`, `initTodo()`, `initLinks()`, and `initBackground()` in order
    - Confirm no widget shares mutable state with another
    - Confirm each widget reads from and writes to its own dedicated `localStorage` key
    - _Requirements: 6.1, 6.2, 6.4, 6.5_

  - [ ]* 10.2 Write integration smoke tests
    - Simulate a full page load: verify all five `init*` functions run without throwing, all widgets render, and `localStorage` restore works for tasks, links, timer duration, and background
    - _Requirements: 3.9, 4.7, 5.6, 2.1_

- [ ] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints (tasks 4, 7, 11) ensure incremental validation at logical breaks
- Property tests use **fast-check** as specified in the design's Testing Strategy section
- Each property test must be tagged: `Feature: todo-life-dashboard, Property N: <property_text>`
- Minimum 100 iterations per property-based test
- Unit tests can be run with Vitest or Jest + jsdom
- All `localStorage.setItem` calls must be wrapped in `try/catch` to handle `QuotaExceededError`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3", "3.4", "3.5"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5.1"] },
    { "id": 8, "tasks": ["5.2"] },
    { "id": 9, "tasks": ["5.3", "5.4", "5.5", "5.6", "5.7"] },
    { "id": 10, "tasks": ["6.1"] },
    { "id": 11, "tasks": ["6.2", "6.3", "6.4"] },
    { "id": 12, "tasks": ["7"] },
    { "id": 13, "tasks": ["8.1"] },
    { "id": 14, "tasks": ["8.2", "8.3", "8.4"] },
    { "id": 15, "tasks": ["9.1"] },
    { "id": 16, "tasks": ["9.2", "10.1"] },
    { "id": 17, "tasks": ["10.2"] },
    { "id": 18, "tasks": ["11"] }
  ]
}
```
