const api = window.systemInfo;

// Ekranda gösterilecek alanlar ve Türkçe etiketleri.
const LABELS = {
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
  memoryText.textContent = `${used} / ${total} (%${usedPercent})`;
  memoryBar.style.width = `${usedPercent}%`;
}

// Bilgileri metin olarak panoya kopyala (tek yönlü mesaj).
document.querySelector('#btn-copy').addEventListener('click', () => {
  if (!lastInfo) return;
  const lines = Object.entries(LABELS).map(([key, label]) => `${label}: ${lastInfo[key]}`);
  api.copyText(lines.join('\n'));
  status.textContent = 'Bilgiler panoya kopyalandı.';
});

// 5.6'daki deney: sonuçları Console sekmesinde inceleyin.
document.querySelector('#btn-clone').addEventListener('click', async () => {
  const result = await api.cloneTest();
  console.log('IPC üzerinden gelen nesne:', result);
  console.log('date bir Date mi?', result.date instanceof Date);
  console.log('map bir Map mi?', result.map instanceof Map);
  console.log('point.length var mı?', typeof result.point.length);
  status.textContent = 'Sonuçlar Console sekmesinde (Ctrl+Shift+I).';
});

// Ana süreçten her iki saniyede bir gelen bellek bilgisi.
api.onMemoryUpdate(showMemory);

// Sayfa açılınca ilk bilgileri iste.
async function start() {
  lastInfo = await api.getInfo();
  showInfo(lastInfo);
  showMemory(await api.getMemory());
}

start();
