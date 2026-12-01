// Ana süreç, preload ve sayfa aynı veriyi konuşur. Verinin biçimini tek bir
// yerde tanımlarsak üç taraf da aynı tanımı kullanır; biri değişirse
// TypeScript diğer ikisindeki uyumsuzluğu derleme sırasında gösterir.

// getSystemInfo()'nun döndürdüğü, pek değişmeyen bilgiler.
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

// Her iki saniyede bir gelen bellek kullanımı.
export interface MemoryUsage {
  usedPercent: number;
  used: string;
  total: string;
}

// Preload'un sayfaya açtığı API: window.systemInfo.
export interface SystemInfoApi {
  getInfo(): Promise<SystemInfo>;
  getMemory(): Promise<MemoryUsage>;
  copyText(text: string): void;
  onMemoryUpdate(callback: (usage: MemoryUsage) => void): () => void;
}

// İstek-yanıt kanalları ve her birinin döndürdüğü veri. Kanal adı yanlış
// yazılırsa ya da işleyici yanlış türde veri döndürürse derleme hata verir.
export interface InvokeChannels {
  'system:get-info': SystemInfo;
  'memory:get': MemoryUsage;
}
