const api = window.todo;

// Sayfadaki öğeleri bir kez bulup saklıyoruz (Köşe Taşı 7).
const form = document.querySelector('#new-task-form');
const input = document.querySelector('#new-task-input');
const list = document.querySelector('#task-list');
const emptyMessage = document.querySelector('#empty-message');
const remaining = document.querySelector('#remaining');
const menuButton = document.querySelector('#btn-menu');

// Başlık çubuğu yerleşimi için platformu <body>'ye yaz: CSS bunu okur.
document.body.dataset.platform = api.platform;

// Tek bir görev için <li> öğesi oluşturur.
function createTaskItem(task) {
  const item = document.createElement('li');
  item.className = 'task';
  item.dataset.id = task.id; // Hangi göreve ait olduğunu sonra bulmak için
  item.classList.toggle('done', task.done);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.done;

  const title = document.createElement('span');
  title.className = 'task-title';
  title.textContent = task.title; // innerHTML değil! (Köşe Taşı 6)

  item.append(checkbox, title);
  return item;
}

// Listenin tamamını yeniden çizer.
function render(tasks) {
  list.replaceChildren(...tasks.map(createTaskItem));
  emptyMessage.hidden = tasks.length > 0;
  const count = tasks.filter((task) => !task.done).length;
  remaining.textContent = `${count} görev kaldı`;
}

// --- Olaylar -----------------------------------------------------------------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (input.value.trim() === '') return;
  api.addTask(input.value);
  input.value = '';
});

// Olay devri (event delegation): 50 göreve ayrı ayrı dinleyici eklemek
// yerine, listenin kendisini dinliyoruz.
list.addEventListener('change', (event) => {
  const item = event.target.closest('.task');
  if (item) api.toggleTask(item.dataset.id);
});

list.addEventListener('contextmenu', (event) => {
  const item = event.target.closest('.task');
  if (!item) return;
  event.preventDefault(); // Tarayıcının kendi menüsü açılmasın.
  api.showTaskMenu(item.dataset.id);
});

document.querySelector('#btn-clear').addEventListener('click', () => {
  api.clearCompleted();
});

// ☰ düğmesi: uygulama menüsünü düğmenin hemen altında açtır.
menuButton.addEventListener('click', () => {
  const box = menuButton.getBoundingClientRect();
  api.showAppMenu({ x: box.left, y: box.bottom });
});

// --- Ana süreçten gelenler -----------------------------------------------------

api.onTasksChanged(render);
api.onFocusNewTask(() => input.focus());

render(await api.listTasks());
input.focus();
