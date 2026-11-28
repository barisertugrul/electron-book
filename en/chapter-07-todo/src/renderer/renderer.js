const api = window.todo;

// We find the page elements once and keep them (Cornerstone 7).
const form = document.querySelector('#new-task-form');
const input = document.querySelector('#new-task-input');
const list = document.querySelector('#task-list');
const emptyMessage = document.querySelector('#empty-message');
const remaining = document.querySelector('#remaining');
const menuButton = document.querySelector('#btn-menu');

// Write the platform onto <body> for the title bar layout: CSS reads it.
document.body.dataset.platform = api.platform;

// Creates an <li> element for a single task.
function createTaskItem(task) {
  const item = document.createElement('li');
  item.className = 'task';
  item.dataset.id = task.id; // So we can later find which task it belongs to
  item.classList.toggle('done', task.done);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.done;

  const title = document.createElement('span');
  title.className = 'task-title';
  title.textContent = task.title; // Not innerHTML! (Cornerstone 6)

  item.append(checkbox, title);
  return item;
}

// Redraws the whole list.
function render(tasks) {
  list.replaceChildren(...tasks.map(createTaskItem));
  emptyMessage.hidden = tasks.length > 0;
  const count = tasks.filter((task) => !task.done).length;
  remaining.textContent = `Tasks left: ${count}`;
}

// --- Events ------------------------------------------------------------------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (input.value.trim() === '') return;
  api.addTask(input.value);
  input.value = '';
});

// Event delegation: instead of adding a listener to each of 50 tasks,
// we listen to the list itself.
list.addEventListener('change', (event) => {
  const item = event.target.closest('.task');
  if (item) api.toggleTask(item.dataset.id);
});

list.addEventListener('contextmenu', (event) => {
  const item = event.target.closest('.task');
  if (!item) return;
  event.preventDefault(); // Do not open the browser's own menu.
  api.showTaskMenu(item.dataset.id);
});

document.querySelector('#btn-clear').addEventListener('click', () => {
  api.clearCompleted();
});

// The ☰ button: open the app menu right below the button.
menuButton.addEventListener('click', () => {
  const box = menuButton.getBoundingClientRect();
  api.showAppMenu({ x: box.left, y: box.bottom });
});

// --- Messages from the main process -------------------------------------------

api.onTasksChanged(render);
api.onFocusNewTask(() => input.focus());

render(await api.listTasks());
input.focus();
