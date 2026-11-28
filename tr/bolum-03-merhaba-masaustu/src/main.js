// Ana süreç: uygulamanın giriş noktası (package.json'daki "main" alanı).
import { app, BrowserWindow } from 'electron';
import path from 'node:path';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const ICON = path.join(import.meta.dirname, '..', 'assets', 'icon.png');

// Uçbirime saat bilgisiyle yazan küçük bir yardımcı. Olayların hangi
// sırayla geldiğini görmek için kullanacağız.
function log(message) {
  const time = new Date().toLocaleTimeString('tr-TR');
  console.log(`[${time}] ${message}`);
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 560,
    minWidth: 480, // Kullanıcı pencereyi bundan küçük yapamaz.
    minHeight: 360,
    title: 'Merhaba Masaüstü',
    icon: ICON, // Windows ve Linux'ta pencere ve görev çubuğu simgesi
    backgroundColor: '#1e2a3a', // Sayfa çizilene kadar görünen renk
    show: false, // Sayfa hazır olunca göstereceğiz (bkz. ready-to-show).
  });

  // Sayfaya hangi işletim sisteminde çalıştığımızı adresin sonuna
  // eklenen bir sorgu (?platform=win32) ile bildiriyoruz.
  mainWindow.loadFile(INDEX_HTML, {
    query: { platform: process.platform },
  });

  // Sayfa ilk kez çizilmeye hazır olduğunda pencereyi göster.
  mainWindow.once('ready-to-show', () => {
    log('ready-to-show: sayfa hazır, pencere gösteriliyor');
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    log('closed: pencere kapandı');
  });
}

// Yaşam döngüsü olayları, gelme sırasına göre:

app.on('ready', () => {
  log('ready: Electron hazır');
});

// whenReady, "ready" olayının Promise döndüren hâlidir (Köşe Taşı 4).
app.whenReady().then(() => {
  log(`whenReady: pencere açılıyor (${process.platform})`);
  createWindow();

  // macOS: Dock simgesine tıklandığında açık pencere yoksa yenisini aç.
  app.on('activate', () => {
    log('activate');
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Son pencere kapandığında. macOS'ta uygulama Dock'ta açık kalmaya devam
// eder; Windows ve Linux'ta ise uygulamadan çıkarız.
app.on('window-all-closed', () => {
  log('window-all-closed: tüm pencereler kapandı');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  log('before-quit: çıkış başlıyor');
});

app.on('will-quit', () => {
  log('will-quit: son temizlik zamanı');
});

app.on('quit', (_event, exitCode) => {
  log(`quit: uygulama kapandı (çıkış kodu ${exitCode})`);
});
