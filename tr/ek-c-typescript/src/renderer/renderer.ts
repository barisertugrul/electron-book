import type { MemoryUsage, SystemInfo } from '../shared/types.js';

const api = window.systemInfo;

// Record<keyof SystemInfo, string>: SystemInfo'daki her alanın bir etiketi olmalı.
// Yeni bir alan eklenip burası unutulursa derleme hata verir.
const LABELS: Record<keyof SystemInfo, string> = {
  hostname: 'Bilgisayar adı',
  user: 'Kullanıcı',
  platform: 'İşletim sistemi',
  release: 'Sürüm',
  arch: 'Mimari',
  cpuModel: 'İşlemci',
  cpuCount: 'Çekirdek sayısı',
  totalMemory: 'Toplam bellek',
  uptime: 'Açık kalma süresi',
};

// querySelector bulamazsa null döndürür; bu yardımcı o durumu bir kez denetler.
function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Sayfada ${selector} yok`);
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
  status.textContent = 'Bilgiler panoya kopyalandı.';
});

api.onMemoryUpdate(showMemory);

async function start(): Promise<void> {
  lastInfo = await api.getInfo();
  showInfo(lastInfo);
  showMemory(await api.getMemory());
}

start();
