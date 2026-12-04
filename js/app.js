// To-Do Life Dashboard — app.js
// Single top-level script block; no IIFE or ES modules.
// All widget controllers are defined as plain functions and called
// from the DOMContentLoaded listener at the bottom of this file.

// ---------------------------------------------------------------------------
// Greeting Widget
// ---------------------------------------------------------------------------

/**
 * Pure function. Maps a 0–23 hour value to one of the four greeting strings.
 * @param {number} hour - Integer in the range 0–23.
 * @returns {string}
 */
function getGreetingForHour(hour) {
  if (hour >= 5 && hour <= 11) return 'Pagi, Boss!!';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon, Babe.<3';
  if (hour >= 18 && hour <= 20) return 'Good Evening';
  return 'Tidur woyy!!'; // 21–23 and 0–4
}

/**
 * Returns a zero-padded HH:MM:SS string (24-hour) for the given Date.
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
  var hh = String(date.getHours()).padStart(2, '0');
  var mm = String(date.getMinutes()).padStart(2, '0');
  var ss = String(date.getSeconds()).padStart(2, '0');
  return hh + ':' + mm + ':' + ss;
}

/**
 * Returns a locale-formatted long date string, e.g. "Monday, December 4, 2026".
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Reads the current time, updates #greeting-text, #time-display, and #date-display.
 */
function updateGreeting() {
  var now = new Date();
  document.getElementById('greeting-text').textContent = getGreetingForHour(now.getHours());
  document.getElementById('time-display').textContent = formatTime(now);
  document.getElementById('date-display').textContent = formatDate(now);
}

/**
 * Calls updateGreeting() immediately, then every 1 000 ms.
 */
function initGreeting() {
  updateGreeting();
  setInterval(updateGreeting, 1000);
}

// ---------------------------------------------------------------------------
// Focus Timer
// ---------------------------------------------------------------------------

var timerInterval = null;    // setInterval handle, or null when paused
var remainingSeconds = 1500; // Current countdown value
var currentDuration = 1500;  // Most recently set duration (seconds)

/**
 * Reads persisted timer duration from localStorage.
 * @returns {number} Duration in seconds, defaults to 1500 (25 minutes).
 */
function loadTimerDuration() {
  return parseInt(localStorage.getItem('dashboard_timer_duration'), 10) || 1500;
}

/**
 * Persists currentDuration to localStorage.
 * Shows a notice in #timer-error if storage quota is exceeded.
 */
function persistTimerDuration() {
  try {
    localStorage.setItem('dashboard_timer_duration', currentDuration.toString());
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      document.getElementById('timer-error').textContent = 'Storage full — duration could not be saved.';
    }
  }
}

/**
 * Validates and applies a custom timer duration.
 * @param {number} minutes - Desired duration in whole minutes.
 * @returns {boolean} true on success, false if validation fails.
 */
function setCustomDuration(minutes) {
  var errorEl = document.getElementById('timer-error');
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 999) {
    errorEl.textContent = 'Please enter a whole number between 1 and 999.';
    return false;
  }
  currentDuration = minutes * 60;
  errorEl.textContent = '';
  persistTimerDuration();
  resetTimer();
  return true;
}

/**
 * Returns a zero-padded MM:SS string for the given number of seconds.
 * @param {number} seconds - Non-negative integer.
 * @returns {string}
 */
function formatTimerDisplay(seconds) {
  var mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  var ss = String(seconds % 60).padStart(2, '0');
  return mm + ':' + ss;
}

/**
 * Notifies the user that the focus session is complete.
 * Plays a Web Audio beep if the API is available, otherwise falls back to alert.
 */
function notifyTimerComplete() {
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (AudioCtx) {
    var ctx = new AudioCtx();
    var oscillator = ctx.createOscillator();
    var gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.frequency.value = 440;
    gainNode.gain.value = 0.1;
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.3);
  } else {
    window.alert('Focus session complete! Take a break.');
  }
}

/**
 * Starts the countdown. No-op if already running.
 */
function startTimer() {
  if (timerInterval !== null) return;
  timerInterval = setInterval(tickTimer, 1000);
}

/**
 * Pauses the countdown. Retains remainingSeconds.
 */
function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

/**
 * Stops the countdown and resets remainingSeconds to currentDuration.
 */
function resetTimer() {
  stopTimer();
  remainingSeconds = currentDuration;
  document.getElementById('timer-display').textContent = formatTimerDisplay(remainingSeconds);
}

/**
 * Decrements remainingSeconds by 1 each tick.
 * Stops and notifies when it reaches 0.
 */
function tickTimer() {
  remainingSeconds -= 1;
  if (remainingSeconds <= 0) {
    stopTimer();
    remainingSeconds = 0;
    document.getElementById('timer-display').textContent = '00:00';
    notifyTimerComplete();
  } else {
    document.getElementById('timer-display').textContent = formatTimerDisplay(remainingSeconds);
  }
}

/**
 * Initialises the Focus Timer: loads persisted duration, renders display,
 * and wires up Start / Stop / Reset / Customize controls.
 */
function initTimer() {
  var saved = loadTimerDuration();
  remainingSeconds = saved;
  currentDuration = saved;
  document.getElementById('timer-display').textContent = formatTimerDisplay(remainingSeconds);

  document.getElementById('btn-start').addEventListener('click', startTimer);
  document.getElementById('btn-stop').addEventListener('click', stopTimer);
  document.getElementById('btn-reset').addEventListener('click', resetTimer);
  document.getElementById('btn-customize').addEventListener('click', function () {
    var form = document.getElementById('timer-custom-form');
    form.classList.toggle('visible');
  });
  document.getElementById('btn-set-duration').addEventListener('click', function () {
    var raw = document.getElementById('custom-duration-input').value;
    var parsed = Number(raw);
    setCustomDuration(Number.isFinite(parsed) ? parsed : NaN);
  });
}

// ---------------------------------------------------------------------------
// To-Do List
// ---------------------------------------------------------------------------

var tasks = [];

/**
 * Reads and parses the tasks array from localStorage.
 * @returns {Array} Parsed Task[], or [] on failure or absent key.
 */
function loadTasks() {
  try {
    var raw = localStorage.getItem('dashboard_tasks');
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

/**
 * Serialises the tasks array to localStorage.
 * Shows a notice in #task-error if storage quota is exceeded.
 * @param {Array} tasksToSave
 */
function saveTasks(tasksToSave) {
  try {
    localStorage.setItem('dashboard_tasks', JSON.stringify(tasksToSave));
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      document.getElementById('task-error').textContent = 'Storage full — tasks could not be saved.';
    }
  }
}

/**
 * Adds a new task. Rejects empty/whitespace descriptions with an inline error.
 * @param {string} description
 */
function addTask(description) {
  var trimmed = description.trim();
  var errorEl = document.getElementById('task-error');
  if (!trimmed) {
    errorEl.textContent = 'Task description cannot be empty.';
    return;
  }
  errorEl.textContent = '';
  var task = {
    id: crypto.randomUUID(),
    text: trimmed,
    completed: false
  };
  tasks.push(task);
  saveTasks(tasks);
  renderAllTasks();
}

/**
 * Permanently removes a task by id.
 * @param {string} id
 */
function deleteTask(id) {
  tasks = tasks.filter(function (t) { return t.id !== id; });
  saveTasks(tasks);
  renderAllTasks();
}

/**
 * Flips the completed boolean on a task by id.
 * @param {string} id
 */
function toggleComplete(id) {
  tasks = tasks.map(function (t) {
    if (t.id === id) {
      return { id: t.id, text: t.text, completed: !t.completed };
    }
    return t;
  });
  saveTasks(tasks);
  renderAllTasks();
}

/**
 * Puts a task row into in-place edit mode.
 * Replaces the text <span> with an <input> pre-filled with the current text.
 * Confirm on Enter or blur; cancel on Escape.
 * @param {string} id
 */
function beginEdit(id) {
  var li = document.querySelector('#task-list [data-id="' + id + '"]');
  if (!li) return;

  // Already editing?
  if (li.querySelector('input.edit-input')) return;

  var textSpan = li.querySelector('span');
  var originalText = textSpan.textContent;

  var input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.value = originalText;

  li.replaceChild(input, textSpan);
  input.focus();
  input.select();

  var committed = false;

  function commit() {
    if (committed) return;
    committed = true;
    confirmEdit(id, input.value);
  }

  function cancel() {
    if (committed) return;
    committed = true;
    cancelEdit(id);
  }

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { cancel(); }
  });
  input.addEventListener('blur', commit);
}

/**
 * Saves an in-place edit. Rejects empty/whitespace text.
 * @param {string} id
 * @param {string} newText
 */
function confirmEdit(id, newText) {
  var trimmed = (newText || '').trim();
  if (!trimmed) {
    cancelEdit(id);
    document.getElementById('task-error').textContent = 'Task description cannot be empty.';
    return;
  }

  document.getElementById('task-error').textContent = '';

  tasks = tasks.map(function (t) {
    return t.id === id ? { id: t.id, text: trimmed, completed: t.completed } : t;
  });
  saveTasks(tasks);

  // Re-render only this row
  var ul = document.getElementById('task-list');
  var li = ul.querySelector('[data-id="' + id + '"]');
  var updatedTask = tasks.find(function (t) { return t.id === id; });
  if (li && updatedTask) {
    ul.replaceChild(renderTask(updatedTask), li);
  }
}

/**
 * Cancels an in-place edit, restoring the original text without saving.
 * @param {string} id
 */
function cancelEdit(id) {
  var li = document.querySelector('#task-list [data-id="' + id + '"]');
  if (!li) return;

  var input = li.querySelector('input.edit-input');
  if (!input) return;

  var task = tasks.find(function (t) { return t.id === id; });
  if (!task) return;

  var textSpan = document.createElement('span');
  textSpan.textContent = task.text;
  li.replaceChild(textSpan, input);
}

/**
 * Builds and returns a <li> element for one task.
 * @param {Object} task - { id, text, completed }
 * @returns {HTMLElement}
 */
function renderTask(task) {
  var li = document.createElement('li');
  li.setAttribute('data-id', task.id);
  if (task.completed) {
    li.classList.add('completed');
  }

  var textSpan = document.createElement('span');
  textSpan.textContent = task.text;
  li.appendChild(textSpan);

  var btnEdit = document.createElement('button');
  btnEdit.textContent = 'Edit';
  (function (taskId) {
    btnEdit.addEventListener('click', function () { beginEdit(taskId); });
  }(task.id));
  li.appendChild(btnEdit);

  var btnComplete = document.createElement('button');
  btnComplete.textContent = 'Complete';
  (function (taskId) {
    btnComplete.addEventListener('click', function () { toggleComplete(taskId); });
  }(task.id));
  li.appendChild(btnComplete);

  var btnDelete = document.createElement('button');
  btnDelete.textContent = 'Delete';
  (function (taskId) {
    btnDelete.addEventListener('click', function () { deleteTask(taskId); });
  }(task.id));
  li.appendChild(btnDelete);

  return li;
}

/**
 * Clears #task-list and re-renders every task in the in-memory array.
 */
function renderAllTasks() {
  var ul = document.getElementById('task-list');
  ul.innerHTML = '';
  tasks.forEach(function (task) {
    ul.appendChild(renderTask(task));
  });
}

/**
 * Initialises the To-Do List: loads persisted tasks, renders them, and
 * wires up the add-task form.
 */
function initTodo() {
  tasks = loadTasks();
  renderAllTasks();

  var form = document.getElementById('add-task-form');
  var input = document.getElementById('task-input');
  var errorEl = document.getElementById('task-error');

  input.addEventListener('input', function () {
    errorEl.textContent = '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = input.value;
    addTask(value);
    if (errorEl.textContent === '') {
      input.value = '';
    }
  });
}

// ---------------------------------------------------------------------------
// Quick Links
// ---------------------------------------------------------------------------

var links = [];

/**
 * Reads and parses the links array from localStorage.
 * @returns {Array} Parsed Link[], or [] on failure or absent key.
 */
function loadLinks() {
  try {
    var raw = localStorage.getItem('dashboard_links');
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

/**
 * Serialises the links array to localStorage.
 * Shows a notice in #link-error if storage quota is exceeded.
 * @param {Array} linksToSave
 */
function saveLinks(linksToSave) {
  try {
    localStorage.setItem('dashboard_links', JSON.stringify(linksToSave));
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      document.getElementById('link-error').textContent = 'Storage full — links could not be saved.';
    }
  }
}

/**
 * Adds a new link. Validates label and URL with inline errors.
 * @param {string} label
 * @param {string} url
 */
function addLink(label, url) {
  var trimmedLabel = label.trim();
  var trimmedUrl = url.trim();
  var errorEl = document.getElementById('link-error');

  if (!trimmedLabel) {
    errorEl.textContent = 'Link label cannot be empty.';
    return;
  }
  if (!trimmedUrl) {
    errorEl.textContent = 'URL cannot be empty.';
    return;
  }
  if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
    errorEl.textContent = 'URL must start with http:// or https://';
    return;
  }

  errorEl.textContent = '';
  var link = {
    id: crypto.randomUUID(),
    label: trimmedLabel,
    url: trimmedUrl
  };
  links.push(link);
  saveLinks(links);

  var container = document.getElementById('links-container');
  container.appendChild(renderLink(link));
}

/**
 * Permanently removes a link by id.
 * @param {string} id
 */
function deleteLink(id) {
  links = links.filter(function (l) { return l.id !== id; });
  saveLinks(links);

  var node = document.querySelector('#links-container [data-id="' + id + '"]');
  if (node) node.parentNode.removeChild(node);
}

/**
 * Builds and returns a container element for one link.
 * Contains an <a> element and a Delete <button>.
 * @param {Object} link - { id, label, url }
 * @returns {HTMLElement}
 */
function renderLink(link) {
  var wrapper = document.createElement('div');
  wrapper.setAttribute('data-id', link.id);
  wrapper.className = 'link-item';

  var anchor = document.createElement('a');
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = link.label;
  wrapper.appendChild(anchor);

  var btnDelete = document.createElement('button');
  btnDelete.textContent = 'Delete';
  (function (linkId) {
    btnDelete.addEventListener('click', function () { deleteLink(linkId); });
  }(link.id));
  wrapper.appendChild(btnDelete);

  return wrapper;
}

/**
 * Clears #links-container and re-renders every link in the in-memory array.
 * @param {Array} linksArray
 */
function renderAllLinks(linksArray) {
  var container = document.getElementById('links-container');
  container.innerHTML = '';
  linksArray.forEach(function (link) {
    container.appendChild(renderLink(link));
  });
}

/**
 * Initialises the Quick Links widget: loads persisted links, renders them,
 * and wires up the add-link form.
 */
function initLinks() {
  links = loadLinks();
  renderAllLinks(links);

  var form = document.getElementById('add-link-form');
  var labelInput = document.getElementById('link-label-input');
  var urlInput = document.getElementById('link-url-input');
  var errorEl = document.getElementById('link-error');

  labelInput.addEventListener('input', function () { errorEl.textContent = ''; });
  urlInput.addEventListener('input', function () { errorEl.textContent = ''; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var prevError = errorEl.textContent;
    addLink(labelInput.value, urlInput.value);
    // Clear inputs only when no error was set (i.e., add succeeded)
    if (errorEl.textContent === '' || errorEl.textContent !== prevError) {
      if (errorEl.textContent === '') {
        labelInput.value = '';
        urlInput.value = '';
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Background Manager
// ---------------------------------------------------------------------------

/**
 * Reads and parses the background state from localStorage.
 * @returns {{ type: string, value: string }} BackgroundState, defaults to
 *   { type: 'color', value: '#1a1a2e' } when key is absent or JSON is corrupt.
 */
function loadBackground() {
  try {
    var raw = localStorage.getItem('dashboard_background');
    if (!raw) return { type: 'color', value: '#1a1a2e' };
    return JSON.parse(raw);
  } catch (e) {
    return { type: 'color', value: '#1a1a2e' };
  }
}

/**
 * Serialises the background state to localStorage.
 * Shows a notice in #bg-error if storage quota is exceeded.
 * @param {{ type: string, value: string }} state
 */
function saveBackground(state) {
  try {
    localStorage.setItem('dashboard_background', JSON.stringify(state));
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      document.getElementById('bg-error').textContent = 'Storage full — background could not be saved.';
    }
  }
}

/**
 * Applies a BackgroundState to document.body.
 * @param {{ type: string, value: string }} state
 */
function applyBackground(state) {
  if (state.type === 'color') {
    document.body.style.backgroundColor = state.value;
    document.body.style.backgroundImage = 'none';
  } else if (state.type === 'image') {
    document.body.style.backgroundImage = 'url("' + state.value + '")';
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
  }
}

/**
 * Handles a color picker change.
 * @param {string} hexValue
 */
function onColorChange(hexValue) {
  var state = { type: 'color', value: hexValue };
  applyBackground(state);
  saveBackground(state);
}

/**
 * Handles a file upload for the background.
 * Validates MIME type, reads file as a data URL, then applies and persists.
 * @param {File} file
 */
function onFileUpload(file) {
  var allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  var errorEl = document.getElementById('bg-error');

  if (!file || allowedTypes.indexOf(file.type) === -1) {
    errorEl.textContent = 'Only JPEG, PNG, WebP, and GIF files are supported.';
    return;
  }

  var reader = new FileReader();
  reader.addEventListener('load', function () {
    errorEl.textContent = '';
    var state = { type: 'image', value: reader.result };
    applyBackground(state);
    saveBackground(state);
  });
  reader.readAsDataURL(file);
}

/**
 * Initialises the Background Manager: restores the saved background,
 * and wires up the color picker and file input.
 */
function initBackground() {
  var state = loadBackground();
  applyBackground(state);

  document.getElementById('bg-color-picker').addEventListener('input', function (e) {
    onColorChange(e.target.value);
  });

  document.getElementById('bg-file-input').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (file) {
      onFileUpload(file);
    }
  });
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', function () {
  initGreeting();
  initTimer();
  initTodo();
  initLinks();
  initBackground();
});
