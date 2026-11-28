// RENDERER PROCESS. An ordinary web page: no Node.js.

// This line goes to the window's Console tab.
console.log('[renderer] typeof require =', typeof require);

const info = window.processInfo;

// 1) Does the page have Node.js? require and process should be undefined.
const hasNode = typeof require !== 'undefined' || typeof process !== 'undefined';
document.querySelector('#node-check').textContent = hasNode ? 'Yes (!)' : 'No';

// 2) Has the bridge exposed by the preload arrived?
document.querySelector('#bridge-check').textContent = info ? 'Yes' : 'No';

// 3) Show the plain data on the bridge.
const { electron, chrome, node } = info.versions;
document.querySelector('#versions').textContent =
  `Electron ${electron} · Chromium ${chrome} · Node.js ${node} · ${info.platform}`;

// 4) Ask the main process for the process list and write it to the table.
const rows = document.querySelector('#process-rows');
const summary = document.querySelector('#summary');

async function refresh() {
  // listProcesses() returns a Promise; we wait for the answer with await.
  const processes = await info.listProcesses();

  rows.replaceChildren(); // Remove the old rows
  for (const p of processes) {
    const tr = document.createElement('tr');
    for (const value of [p.pid, p.type, p.name, p.cpu.toFixed(1), p.memoryMB]) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    }
    tr.children[3].className = 'num';
    tr.children[4].className = 'num';
    rows.append(tr);
  }

  const tabs = processes.filter((p) => p.type === 'Tab').length;
  summary.textContent = `${processes.length} processes, ${tabs} of them renderers (Tab).`;
}

document.querySelector('#btn-refresh').addEventListener('click', refresh);

document.querySelector('#btn-new-window').addEventListener('click', async () => {
  await info.openWindow();
  // Wait briefly for the new renderer process to start, then refresh.
  setTimeout(refresh, 800);
});

refresh();
