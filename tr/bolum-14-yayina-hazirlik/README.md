# Bölüm 14 — Yayına Hazırlık

Bölüm 13'teki Kırtasiye uygulamasının dağıtılabilir hali: Windows, macOS ve Linux yükleyicileri, Electron sigortaları (Fuses), isteğe bağlı kod imzalama, GitHub Releases'a yayın, otomatik güncelleme, hata kayıtları ve paketi denetleyen yayın testleri.

![Kırtasiye: yeni sürüm indi bildirimi](ekran.png)

## Çalıştırma

```bash
npm install
npm start
```

Testler:

```bash
npm test               # Birim testleri (Vitest)
npm run test:e2e       # Uçtan uca testler (Playwright, paketlenmemiş uygulama)
npm run test:release   # Paketle; sigortaları, app.asar'ı ve açılışı denetle
```

Yükleyici yapmak ve yayınlamak:

```bash
npm run make           # Bu işletim sistemi için: out/make/
npm run publish        # GitHub'da taslak sürüm (GITHUB_TOKEN gerekir)
```

Kendi deponuzda kullanmak için `src/shared/release.js`'teki depo adını değiştirin. Otomatik güncelleme ([update.electronjs.org](https://update.electronjs.org)) herkese açık bir GitHub deposu ve yayınlanmış (taslak olmayan) sürümler ister; macOS'ta uygulamanın imzalı olması gerekir.

## Bölüm 13'e göre neler değişti?

| Dosya | Değişiklik |
| --- | --- |
| `forge.config.mjs` | Squirrel (Windows), DMG ve ZIP (macOS), DEB (Linux) yükleyicileri; sigortalar; imza ayarları ortam değişkenlerinden; GitHub yayınlayıcısı |
| `src/shared/release.js` | Uygulamanın GitHub deposu (yayın ve güncelleme için) |
| `src/main/main.js` | Squirrel kurulum komutları (`electron-squirrel-startup`), başlangıç kodu `start()` içinde, kayıtlar ve güncelleyici |
| `src/main/updater.js` | `autoUpdater` ile otomatik güncelleme |
| `src/main/logger.js` | `electron-log` ile hata kayıtları, `crashReporter` |
| `src/main/ipc.js`, `menu.js`, `src/preload.js` | Sürüm, güncelleme ve kayıt klasörü kanalları; Yardım menüsünde iki yeni öğe |
| `src/renderer/pages/Settings.jsx`, `App.jsx` | Ayarlar'da "Uygulama" kartı; "yeni sürüm indi" bildirimi |
| `test/release/package.test.js` | Yayın testleri: sigortalar, `app.asar` içeriği, paketlenmiş uygulamanın açılması |
| `.github/workflows/release.yml` | `v*` etiketiyle Windows, macOS ve Linux'ta derleme, test ve yayın |
| `assets/icon.ico`, `assets/icon.icns` | Windows ve macOS simgeleri |

## Kod imzalama

İmza bilgileri koda yazılmaz; tanımlı değillerse uygulama imzasız paketlenir.

- Windows: `WINDOWS_CERTIFICATE_FILE`, `WINDOWS_CERTIFICATE_PASSWORD`
- macOS: `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`

GitHub Actions'ta bunları deponun **Settings → Secrets and variables → Actions** sayfasından ekleyin.

## Kullanılan npm paketleri

- [`electron-squirrel-startup`](https://github.com/mongodb-js/electron-squirrel-startup): Windows kurulumu sırasında kısayollar
- [`electron-log`](https://github.com/megahertz/electron-log): hata kayıtları
- [`@electron-forge/maker-squirrel`](https://www.electronforge.io/config/makers/squirrel.windows), [`maker-dmg`](https://www.electronforge.io/config/makers/dmg), [`maker-zip`](https://www.electronforge.io/config/makers/zip), [`maker-deb`](https://www.electronforge.io/config/makers/deb): yükleyiciler
- [`@electron-forge/plugin-fuses`](https://www.electronforge.io/config/plugins/fuses), [`@electron/fuses`](https://github.com/electron/fuses): sigortalar
- [`@electron-forge/publisher-github`](https://www.electronforge.io/config/publishers/github): GitHub'a yayın
- [`@electron/asar`](https://github.com/electron/asar): yayın testinde arşivi okumak
- Bölüm 13'tekiler: `react`, `vite`, `vitest`, `@playwright/test`
