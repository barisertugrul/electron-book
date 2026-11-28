import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

export default {
  packagerConfig: {
    asar: true,
  },
  makers: [{ name: '@electron-forge/maker-zip' }],
  plugins: [
    // Sigortalar (fuses) paketlenmiş uygulamada kalıcıdır; kod ne derse desin
    // değiştirilemez. Ayrıntılı açıklama Bölüm 14'te.
    new FusesPlugin({
      version: FuseVersion.V1,
      // Uygulama "node" gibi çalıştırılıp keyfi betik koşturulamasın.
      [FuseV1Options.RunAsNode]: false,
      // NODE_OPTIONS ortam değişkeni ve --inspect gibi bayraklar yok sayılsın.
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      // Uygulama kodu yalnızca imzalı app.asar arşivinden yüklensin.
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      [FuseV1Options.EnableCookieEncryption]: true,
    }),
  ],
};
