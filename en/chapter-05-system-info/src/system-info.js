// Helpers that collect information about the computer. They do not depend on
// Electron; they only use Node.js's os module. So they run in the main
// process and can be tested with plain Node.js.
import os from 'node:os';

const GB = 1024 ** 3;

// Turns a byte count into readable text such as "7.8 GB".
export function formatGigabytes(bytes) {
  return `${(bytes / GB).toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`;
}

// Turns seconds into the form "3 d 4 h 12 min".
export function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts = [];
  if (days > 0) parts.push(`${days} d`);
  if (hours > 0) parts.push(`${hours} h`);
  parts.push(`${minutes} min`);
  return parts.join(' ');
}

// Information asked for once that rarely changes. The returned object holds
// only strings, numbers and arrays: it passes through IPC easily (see 5.6).
export function getSystemInfo() {
  const cpus = os.cpus();
  return {
    hostname: os.hostname(),
    user: os.userInfo().username,
    platform: os.platform(), // win32, darwin, linux
    release: os.release(),
    arch: os.arch(), // x64, arm64...
    cpuModel: cpus[0]?.model.trim() ?? 'Unknown',
    cpuCount: cpus.length,
    totalMemory: formatGigabytes(os.totalmem()),
    uptime: formatUptime(os.uptime()),
  };
}

// Frequently changing memory usage: a percentage and readable text.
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
