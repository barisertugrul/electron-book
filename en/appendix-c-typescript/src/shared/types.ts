// The main process, the preload and the page all talk about the same data. If we
// define its shape in one place, all three use the same definition; when one
// changes, TypeScript shows the mismatch in the other two at compile time.

// The rarely changing information returned by getSystemInfo().
export interface SystemInfo {
  hostname: string;
  user: string;
  platform: NodeJS.Platform; // 'win32' | 'darwin' | 'linux' | ...
  release: string;
  arch: string;
  cpuModel: string;
  cpuCount: number;
  totalMemory: string;
  uptime: string;
}

// Memory usage, arriving every two seconds.
export interface MemoryUsage {
  usedPercent: number;
  used: string;
  total: string;
}

// The API the preload exposes to the page: window.systemInfo.
export interface SystemInfoApi {
  getInfo(): Promise<SystemInfo>;
  getMemory(): Promise<MemoryUsage>;
  copyText(text: string): void;
  onMemoryUpdate(callback: (usage: MemoryUsage) => void): () => void;
}

// Request-response channels and the data each one returns. A misspelled channel
// name or a handler returning the wrong type is a compile error.
export interface InvokeChannels {
  'system:get-info': SystemInfo;
  'memory:get': MemoryUsage;
}
