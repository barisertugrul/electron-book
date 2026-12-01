// updater.js — Otomatik güncelleme (Bölüm 14.8).
//
// Electron'un autoUpdater modülü Windows'ta Squirrel'ı, macOS'ta
// Squirrel.Mac'i kullanır. Ona yalnızca yeni sürümü nereden soracağını
// söyleriz. update.electronjs.org, GitHub'da açık kaynak duran uygulamalar
// için Electron ekibinin ücretsiz hizmetidir: Depodaki yayınlanmış
// sürümlere bakar ve bizden yeni bir sürüm varsa onun adresini verir.
// Linux'ta autoUpdater yoktur; .deb kullanıcıları yeni paketi kurar.

import { app, autoUpdater } from 'electron';

import { GITHUB_REPO } from '../shared/release.js';

const FIRST_CHECK = 10 * 1000; // Açılıştan 10 saniye sonra
const CHECK_EVERY = 4 * 60 * 60 * 1000; // Sonra 4 saatte bir

// Durumlar (state):
//   unsupported — geliştirme sırasında ya da Linux'ta
//   idle        — henüz denetlenmedi
//   checking    — soruluyor
//   none        — en yeni sürüm kullanılıyor
//   downloading — yeni sürüm iniyor
//   ready       — indi; yeniden başlatınca kurulacak
//   error       — denetlenemedi (örneğin internet yok)
export class Updater {
  #status = { state: 'idle' };
  #onChange;

  // onChange(status): durum her değiştiğinde çağrılır (pencerelere haber vermek için)
  constructor(onChange) {
    this.#onChange = onChange;
  }

  get status() {
    return this.#status;
  }

  #set(status) {
    this.#status = status;
    this.#onChange(status);
  }

  start() {
    const supported = process.platform === 'win32' || process.platform === 'darwin';
    // Paketlenmemiş uygulamanın (npm start) güncellenecek bir kurulumu yok.
    if (!app.isPackaged || !supported) {
      this.#status = { state: 'unsupported' };
      return;
    }

    const { owner, name } = GITHUB_REPO;
    const feed = `https://update.electronjs.org/${owner}/${name}/${process.platform}-${process.arch}/${app.getVersion()}`;
    autoUpdater.setFeedURL({ url: feed });

    autoUpdater.on('checking-for-update', () => this.#set({ state: 'checking' }));
    autoUpdater.on('update-available', () => this.#set({ state: 'downloading' }));
    autoUpdater.on('update-not-available', () => this.#set({ state: 'none', checkedAt: Date.now() }));
    autoUpdater.on('update-downloaded', (event, releaseNotes, releaseName) => {
      console.info('Yeni sürüm indi:', releaseName);
      this.#set({ state: 'ready', version: releaseName });
    });
    autoUpdater.on('error', (error) => {
      console.warn('Güncelleme denetlenemedi:', error.message);
      this.#set({ state: 'error', message: error.message });
    });

    // Windows'ta kurulumdan hemen sonraki ilk açılışta Squirrel dosyaları
    // bir süre kilitli tutar; o açılışta denetlemeyi atlıyoruz.
    if (!process.argv.includes('--squirrel-firstrun')) setTimeout(() => this.check(), FIRST_CHECK);
    setInterval(() => this.check(), CHECK_EVERY);
  }

  // Ayarlar sayfasındaki "Güncellemeleri denetle" düğmesi de bunu çağırır.
  check() {
    const busy = ['unsupported', 'checking', 'downloading', 'ready'];
    if (!busy.includes(this.#status.state)) autoUpdater.checkForUpdates();
    return this.#status;
  }

  // Pencereleri kapatır, uygulamadan çıkar, yeni sürümü kurup yeniden açar.
  install() {
    if (this.#status.state === 'ready') autoUpdater.quitAndInstall();
  }
}
