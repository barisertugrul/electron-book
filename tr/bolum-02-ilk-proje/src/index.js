// Ana süreç: uygulamanın giriş noktası. Forge'un ürettiği CommonJS dosyayı
// ES modülüne çevirdik (bkz. 2.6).
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';

// Windows'ta kurulum ve kaldırma sırasında masaüstü kısayollarını
// oluşturup siler. Bu iş bitince uygulamanın açılmasına gerek yoktur.
if (started) {
  app.quit();
}

const createWindow = () => {
  // Tarayıcı penceresini oluştur.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(import.meta.dirname, 'preload.cjs'),
    },
  });

  // Uygulamanın index.html sayfasını yükle.
  mainWindow.loadFile(path.join(import.meta.dirname, 'index.html'));

  // Geliştirici Araçları'nı açmak isterseniz bu satırın başındaki // işaretini silin.
  // mainWindow.webContents.openDevTools();
};

// Electron hazır olduğunda bu fonksiyon çağrılır. Bazı API'ler ancak bu
// andan sonra kullanılabilir; pencere oluşturmak da bunlardan biridir.
app.whenReady().then(() => {
  createWindow();

  // macOS'ta Dock simgesine tıklandığında ve açık pencere yoksa
  // yeni bir pencere açmak gelenektir.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Tüm pencereler kapanınca uygulamadan çık. macOS'ta ise uygulamalar
// kullanıcı Cmd + Q ile çıkana kadar açık kalır.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
