// forge.config.mjs — Electron Forge ayarları: paketleme, yükleyiciler,
// sigortalar (Fuses), imzalama ve GitHub'a yayın (Bölüm 14).
//
// "npm run package" yalnızca çalışan bir uygulama klasörü üretir (out/).
// "npm run make" bundan yükleyiciler yapar (out/make/), "npm run publish"
// yükleyicileri GitHub'da taslak bir sürüme yükler.

import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { PublisherGitHub } from '@electron-forge/publisher-github';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

import { GITHUB_REPO } from './src/shared/release.js';

const env = process.env;

// İmza ayarları yalnızca gizli bilgiler tanımlıysa devreye girer (14.6).
// Bilgisayarınızda imzasız paket üretilir; GitHub Actions'ta bu değişkenler
// depo sırlarından (secrets) gelir.
const windowsSign = env.WINDOWS_CERTIFICATE_FILE
  ? { certificateFile: env.WINDOWS_CERTIFICATE_FILE, certificatePassword: env.WINDOWS_CERTIFICATE_PASSWORD }
  : undefined;
const macSign = env.APPLE_TEAM_ID
  ? {
      osxSign: {},
      osxNotarize: { appleId: env.APPLE_ID, appleIdPassword: env.APPLE_PASSWORD, teamId: env.APPLE_TEAM_ID },
    }
  : {};

export default {
  packagerConfig: {
    asar: true, // Uygulama dosyaları tek bir app.asar arşivinde (14.3)
    icon: 'assets/icon', // Uzantıyı Forge seçer: .ico (Windows), .icns (macOS)
    extraResource: ['assets/icon.png'], // Pencere simgesi app.asar'ın yanına, resources/ klasörüne
    executableName: 'kirtasiye', // Türkçe harfsiz dosya adı: kirtasiye.exe
    appBundleId: 'com.ornek.kirtasiye',
    appCopyright: '© 2026 ERT Yazılım',
    windowsSign,
    ...macSign,
  },
  makers: [
    // Windows: tek tıkla kurulan Setup.exe ve otomatik güncelleme dosyaları
    new MakerSquirrel({
      name: 'kirtasiye',
      setupExe: 'Kirtasiye-Kurulum.exe',
      setupIcon: 'assets/icon.ico',
      windowsSign,
    }),
    // macOS: sürükle-bırak .dmg ve güncelleyicinin kullandığı .zip
    new MakerDMG({ icon: 'assets/icon.icns' }),
    new MakerZIP({}, ['darwin']),
    // Linux (Debian, Ubuntu, Pardus): .deb paketi
    new MakerDeb({
      options: {
        name: 'kirtasiye',
        productName: 'Kırtasiye',
        icon: 'assets/icon.png',
        categories: ['Office'],
      },
    }),
  ],
  publishers: [
    // GITHUB_TOKEN ortam değişkeniyle çalışır. Sürüm önce taslak (draft)
    // olarak açılır; dosyaları kontrol edip GitHub'dan siz yayınlarsınız.
    new PublisherGitHub({ repository: GITHUB_REPO, draft: true }),
  ],
  plugins: [
    new VitePlugin({
      build: [
        { entry: 'src/main/main.js', config: 'vite.main.config.mjs', target: 'main' },
        { entry: 'src/preload.js', config: 'vite.preload.config.mjs', target: 'preload' },
      ],
      renderer: [{ name: 'main_window', config: 'vite.renderer.config.mjs' }],
    }),
    // Sigortalar: Electron'un paketlenmiş uygulamada gerekmeyen kapılarını
    // derleme sırasında kalıcı olarak kapatır (14.5).
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      // Sayfalarımızı file:// adresinden yüklüyoruz. Bu sigortayı kapatırsak
      // uygulama boş pencereyle açılır (ERR_FILE_NOT_FOUND); bkz. 14.5.
      [FuseV1Options.GrantFileProtocolExtraPrivileges]: true,
    }),
  ],
};
