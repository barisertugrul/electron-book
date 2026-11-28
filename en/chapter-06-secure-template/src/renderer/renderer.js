const api = window.app;

// App information
const { name, version, electron } = await api.getInfo();
document.querySelector('#app-info').textContent =
  `${name} ${version} · Electron ${electron} · ${window.location.origin}`;

// --- Greeting: showing the user's text SAFELY ------------------------------
const form = document.querySelector('#greet-form');
const input = document.querySelector('#name-input');
const greeting = document.querySelector('#greeting');

form.addEventListener('submit', (event) => {
  event.preventDefault(); // Stop the form from reloading the page.
  const userName = input.value.trim() || 'guest';
  // textContent does NOT interpret the text as HTML; it shows it as is.
  greeting.textContent = `Hello, ${userName}!`;
  // The WRONG way: greeting.innerHTML = `Hello, ${userName}!`;
});

// --- Links: catch the click and leave the decision to the main process -----
const linkStatus = document.querySelector('#link-status');

document.querySelector('.links').addEventListener('click', async (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault(); // The window itself must not follow the link.
  const opened = await api.openExternal(link.href);
  linkStatus.textContent = opened
    ? `Opened in the browser: ${link.href}`
    : `Blocked: ${link.href}`;
});
