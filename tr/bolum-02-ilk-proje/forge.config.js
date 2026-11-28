// Electron Forge ayarları: uygulamanın nasıl paketleneceğini ve hangi
// kurulum dosyalarının üretileceğini anlatır. Ayrıntılar Bölüm 14'te.
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

export default {
  packagerConfig: {
    // Uygulama dosyalarını tek bir arşivde (app.asar) toplar.
    asar: true,
  },
  rebuildConfig: {},
  // "Maker"lar, her işletim sistemi için kurulum dosyası üretir.
  makers: [
    {
      name: '@electron-forge/maker-squirrel', // Windows: Setup.exe
      config: {},
    },
    {
      name: '@electron-forge/maker-zip', // macOS: .zip
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-deb', // Debian/Ubuntu: .deb
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm', // Fedora/Red Hat: .rpm
      config: {},
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
    // Fuses (sigortalar), paketleme sırasında Electron'un bazı özelliklerini
    // kalıcı olarak açıp kapatır. Bölüm 6'da ilk kez, Bölüm 14'te ayrıntılı.
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
