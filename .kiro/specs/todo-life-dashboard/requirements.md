# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side, single-page web application that helps users organize their day at a glance. It combines a live clock with greeting, a Pomodoro-style focus timer, a to-do list, quick-access website links, and a customizable background — all persisted in the browser's Local Storage with no backend required. The application is built with plain HTML, CSS, and Vanilla JavaScript, and works as a standalone web page or browser extension in all modern browsers.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Widget**: The UI section that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The countdown timer widget that supports Pomodoro-style work sessions.
- **Todo_List**: The widget that manages the user's task items.
- **Task**: A single item in the Todo_List, consisting of a text description and a completion state.
- **Quick_Links**: The widget that displays user-defined shortcut buttons, each opening a website URL.
- **Link**: A single entry in the Quick_Links widget, consisting of a label and a URL.
- **Background_Manager**: The component responsible for applying and persisting the dashboard background.
- **Local_Storage**: The browser's `window.localStorage` API used as the sole persistence layer.
- **Custom_Duration**: A user-specified timer length in whole minutes, replacing the default 25-minute value.
- **Session**: A single uninterrupted countdown from the Focus_Timer's current duration to zero.

---

## Requirements

### Requirement 1: Live Greeting Display

**User Story:** As a user, I want to see the current time, date, and a greeting based on the time of day, so that I always have a quick sense of when I am.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current local time in HH:MM:SS format, updated every second.
2. THE Greeting_Widget SHALL display the current local date in a human-readable format (e.g., "Monday, December 4, 2026").
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Pagi, Boss!!".
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon, Babe.<3".
5. WHEN the local hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the local hour is between 21:00 and 04:59, THE Greeting_Widget SHALL display the greeting "Tidur woyy!!".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a countdown timer I can start, stop, reset, and customize, so that I can manage focused work sessions without leaving the dashboard.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a default duration of 25 minutes (1500 seconds) on first load.
2. THE Focus_Timer SHALL display the remaining time in MM:SS format at all times.
3. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down one second per real second.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL restore the remaining time to the most recently set duration.
6. WHEN the user activates the Customize control and submits a valid whole-number duration between 1 and 999 minutes, THE Focus_Timer SHALL update the current and default duration to the submitted value and reset the display.
7. IF the user submits a duration outside the range of 1 to 999 minutes, THEN THE Focus_Timer SHALL display an inline validation message and retain the previous duration.
8. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and notify the user with a browser alert or audible cue.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks, so that I can track what I need to accomplish during the day.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task description, THE Todo_List SHALL add a new Task with that description and a default completion state of false.
2. IF the user submits an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the input and display an inline validation message.
3. WHEN the user activates the Edit control on a Task, THE Todo_List SHALL allow the user to modify the Task's description in place.
4. WHEN the user confirms an in-place edit with a non-empty description, THE Todo_List SHALL save the updated description to the Task.
5. IF the user confirms an in-place edit with an empty or whitespace-only description, THEN THE Todo_List SHALL reject the change, restore the original description, and display an inline validation message.
6. WHEN the user activates the Complete control on a Task, THE Todo_List SHALL toggle the Task's completion state and apply a visual distinction (e.g., strikethrough) to completed Tasks.
7. WHEN the user activates the Delete control on a Task, THE Todo_List SHALL permanently remove that Task from the list.
8. THE Todo_List SHALL persist all Tasks (descriptions and completion states) to Local_Storage after every add, edit, complete, or delete operation.
9. WHEN the Dashboard loads, THE Todo_List SHALL restore all Tasks previously saved in Local_Storage.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and access my favorite websites as one-click buttons, so that I can navigate to them without typing URLs.

#### Acceptance Criteria

1. WHEN the user submits a valid label and a valid URL for a new Link, THE Quick_Links widget SHALL add a button for that Link.
2. IF the user submits an empty label or an empty URL when adding a Link, THEN THE Quick_Links widget SHALL reject the input and display an inline validation message.
3. IF the user submits a URL that does not begin with "http://" or "https://", THEN THE Quick_Links widget SHALL reject the input and display an inline validation message.
4. WHEN the user activates a Link button, THE Dashboard SHALL open the Link's URL in a new browser tab.
5. WHEN the user activates the Delete control on a Link, THE Quick_Links widget SHALL permanently remove that Link.
6. THE Quick_Links widget SHALL persist all Links (labels and URLs) to Local_Storage after every add or delete operation.
7. WHEN the Dashboard loads, THE Quick_Links widget SHALL restore all Links previously saved in Local_Storage.

---

### Requirement 5: Background Customization

**User Story:** As a user, I want to personalize the dashboard background with a color, image, or GIF, so that the dashboard feels like my own space.

#### Acceptance Criteria

1. WHEN the user selects a color using the color picker control, THE Background_Manager SHALL apply that color as the full-page background immediately.
2. WHEN the user uploads an image file (JPEG, PNG, or WebP), THE Background_Manager SHALL apply that image as the full-page background, scaled to cover the viewport.
3. WHEN the user uploads a GIF file, THE Background_Manager SHALL apply that GIF as the full-page background, scaled to cover the viewport.
4. IF the user uploads a file whose MIME type is not "image/jpeg", "image/png", "image/webp", or "image/gif", THEN THE Background_Manager SHALL reject the file and display an inline validation message.
5. THE Background_Manager SHALL persist the background choice to Local_Storage after every change, storing the hex color value for color selections or the Base64-encoded data URL for image and GIF uploads.
6. WHEN the Dashboard loads, THE Background_Manager SHALL restore the most recently saved background from Local_Storage.
7. WHERE no background has been saved, THE Background_Manager SHALL apply a default background color of #2b2b59.

---

### Requirement 6: Technical and Non-Functional Constraints

**User Story:** As a developer and user, I want the dashboard to be fast, clean, and self-contained, so that it loads instantly and works without any server or build toolchain.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using only HTML, CSS, and Vanilla JavaScript — no external frameworks or libraries.
2. THE Dashboard SHALL use exactly one CSS file located at css/style.css and exactly one JavaScript file located at js/app.js.
3. THE Dashboard SHALL function correctly in the latest stable releases of Chrome, Firefox, Edge, and Safari.
4. THE Dashboard SHALL operate entirely client-side, with no network requests to any backend server.
5. THE Dashboard SHALL use the browser Local_Storage API as the sole persistence mechanism.
6. WHEN the Dashboard is opened, THE Dashboard SHALL complete initial render within 2 seconds on a modern device with no network dependency.
7. THE Dashboard SHALL apply a responsive layout so that all widgets remain usable on viewport widths from 320px to 2560px.
8. THE Dashboard SHALL use a readable font size of at least 14px for all body text and labels.
