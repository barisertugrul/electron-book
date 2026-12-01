import type { MemoryUsage, SystemInfo } from '../shared/types.js';

const api = window.systemInfo;

// Record<keyof SystemInfo, string>: every field in SystemInfo needs a label.
// If a new field is added and this is forgotten, the compiler reports an error.
const LABELS: Record<keyof SystemInfo, string> = {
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

// querySelector returns null when nothing matches; this helper checks that once.
function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} is not on the page`);
  return found;
}

const infoList = element<HTMLDListElement>('#info-list');
const memoryText = element('#memory-text');
const memoryBar = element('#memory-bar');
const status = element('#status');

let lastInfo: SystemInfo | null = null;

function showInfo(info: SystemInfo): void {
  infoList.replaceChildren();
  for (const [key, label] of Object.entries(LABELS) as [keyof SystemInfo, string][]) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = String(info[key]);
    infoList.append(dt, dd);
  }
}

function showMemory({ usedPercent, used, total }: MemoryUsage): void {
  memoryText.textContent = `${used} / ${total} (%${usedPercent})`;
  memoryBar.style.width = `${usedPercent}%`;
}

element('#btn-copy').addEventListener('click', () => {
  if (!lastInfo) return;
  const info = lastInfo;
  const lines = Object.entries(LABELS).map(([key, label]) => `${label}: ${info[key as keyof SystemInfo]}`);
  api.copyText(lines.join('\n'));
  status.textContent = 'Information copied to the clipboard.';
});

api.onMemoryUpdate(showMemory);

async function start(): Promise<void> {
  lastInfo = await api.getInfo();
  showInfo(lastInfo);
  showMemory(await api.getMemory());
}

start();
