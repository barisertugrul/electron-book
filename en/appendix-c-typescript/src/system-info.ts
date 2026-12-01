// Helpers that collect the computer's information (the TypeScript version of
// the Chapter 5 file). Parameter and return types are added; the bodies are the same.
import os from 'node:os';

import type { MemoryUsage, SystemInfo } from './shared/types.js';

const GB = 1024 ** 3;

// Turns a byte count into readable text such as "7.8 GB".
export function formatGigabytes(bytes: number): string {
  return `${(bytes / GB).toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`;
}

// Turns seconds into the form "3 d 4 h 12 min".
export function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} d`);
  if (hours > 0) parts.push(`${hours} h`);
  parts.push(`${minutes} min`);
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
    // cpus[0] may be undefined (noUncheckedIndexedAccess); ?. and ?? handle that.
    cpuModel: cpus[0]?.model.trim() ?? 'Unknown',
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
