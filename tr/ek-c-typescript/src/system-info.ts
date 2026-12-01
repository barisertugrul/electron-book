// Bilgisayarın bilgilerini toplayan yardımcılar (Bölüm 5'teki dosyanın
// TypeScript hâli). Parametre ve dönüş türleri yazıldı; gövde aynı.
import os from 'node:os';

import type { MemoryUsage, SystemInfo } from './shared/types.js';

const GB = 1024 ** 3;

// Bayt sayısını "7,8 GB" gibi okunabilir bir metne çevirir.
export function formatGigabytes(bytes: number): string {
  return `${(bytes / GB).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} GB`;
}

// Saniyeyi "3 gün 4 sa 12 dk" biçimine çevirir.
export function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} gün`);
  if (hours > 0) parts.push(`${hours} sa`);
  parts.push(`${minutes} dk`);
  return parts.join(' ');
}

export function getSystemInfo(): SystemInfo {
  const cpus = os.cpus();
  return {
    hostname: os.hostname(),
    user: os.userInfo().username,
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    // cpus[0] undefined olabilir (noUncheckedIndexedAccess); ?. ve ?? bunu karşılar.
    cpuModel: cpus[0]?.model.trim() ?? 'Bilinmiyor',
    cpuCount: cpus.length,
    totalMemory: formatGigabytes(os.totalmem()),
    uptime: formatUptime(os.uptime()),
  };
}

export function getMemoryUsage(): MemoryUsage {
  const total = os.totalmem();
  const used = total - os.freemem();
  return {
    usedPercent: Math.round((used / total) * 100),
    used: formatGigabytes(used),
    total: formatGigabytes(total),
  };
}
