// Bilgisayarın bilgilerini toplayan yardımcılar. Electron'a bağlı değiller;
// yalnızca Node.js'in os modülünü kullanırlar. Bu yüzden ana süreçte
// çalışırlar ve düz Node.js ile test edilebilirler.
import os from 'node:os';

const GB = 1024 ** 3;

// Bayt sayısını "7,8 GB" gibi okunabilir bir metne çevirir.
export function formatGigabytes(bytes) {
  return `${(bytes / GB).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} GB`;
}

// Saniyeyi "3 gün 4 sa 12 dk" biçimine çevirir.
export function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts = [];
  if (days > 0) parts.push(`${days} gün`);
  if (hours > 0) parts.push(`${hours} sa`);
  parts.push(`${minutes} dk`);
  return parts.join(' ');
}

// Bir kez sorulan, pek değişmeyen bilgiler. Dönen nesnede yalnızca metin,
// sayı ve dizi var: IPC'den rahatça geçer (bkz. 5.6).
export function getSystemInfo() {
  const cpus = os.cpus();
  return {
    hostname: os.hostname(),
    user: os.userInfo().username,
    platform: os.platform(), // win32, darwin, linux
    release: os.release(),
    arch: os.arch(), // x64, arm64...
    cpuModel: cpus[0]?.model.trim() ?? 'Bilinmiyor',
    cpuCount: cpus.length,
    totalMemory: formatGigabytes(os.totalmem()),
    uptime: formatUptime(os.uptime()),
  };
}

// Sık değişen bellek kullanımı: yüzde ve okunabilir metinler.
export function getMemoryUsage() {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;
  return {
    usedPercent: Math.round((used / total) * 100),
    used: formatGigabytes(used),
    total: formatGigabytes(total),
  };
}
