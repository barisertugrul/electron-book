const api = window.systemInfo;

// Fields to show on screen and their labels.
const LABELS = {
  hostname: 'Computer name',
  user: 'User',
  platform: 'Operating system',
  release: 'Release',
  arch: 'Architecture',
  cpuModel: 'Processor',
  cpuCount: 'Cores',
  totalMemory: 'Total memory',
  uptime: 'Uptime',
};

const infoList = document.querySelector('#info-list');
const memoryText = document.querySelector('#memory-text');
const memoryBar = document.querySelector('#memory-bar');
const status = document.querySelector('#status');

let lastInfo = null;

function showInfo(info) {
  infoList.replaceChildren();
  for (const [key, label] of Object.entries(LABELS)) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = info[key];
    infoList.append(dt, dd);
  }
}

function showMemory({ usedPercent, used, total }) {
  memoryText.textContent = `${used} / ${total} (${usedPercent}%)`;
  memoryBar.style.width = `${usedPercent}%`;
}

// Copy the information to the clipboard as text (one-way message).
document.querySelector('#btn-copy').addEventListener('click', () => {
  if (!lastInfo) return;
  const lines = Object.entries(LABELS).map(([key, label]) => `${label}: ${lastInfo[key]}`);
  api.copyText(lines.join('\n'));
  status.textContent = 'Information copied to the clipboard.';
});

// The experiment from 5.6: inspect the results in the Console tab.
document.querySelector('#btn-clone').addEventListener('click', async () => {
  const result = await api.cloneTest();
  console.log('Object received over IPC:', result);
  console.log('Is date a Date?', result.date instanceof Date);
  console.log('Is map a Map?', result.map instanceof Map);
  console.log('Does point.length exist?', typeof result.point.length);
  status.textContent = 'Results are in the Console tab (Ctrl+Shift+I).';
});

// Memory information that arrives from the main process every two seconds.
api.onMemoryUpdate(showMemory);

// Ask for the initial information when the page opens.
async function start() {
  lastInfo = await api.getInfo();
  showInfo(lastInfo);
  showMemory(await api.getMemory());
}

start();
