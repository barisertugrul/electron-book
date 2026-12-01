// forge.config.mjs — Electron Forge ayarları (Bölüm 12'dekiyle aynı düzen).
//
// Vite eklentisi ana süreci, preload'u ve React arayüzünü ayrı ayrı derler.
// Uygulamanın bütün pencereleri (kasa, ürün düzenleme, müşteri ekranı, fiş)
// aynı arayüz paketini kullanır; hangisinin çizileceğini adresin # kısmı söyler.

import { MakerZIP } from '@electron-forge/maker-zip';
import { VitePlugin } from '@electron-forge/plugin-vite';

export default {
  packagerConfig: {
    asar: true,
    icon: 'assets/icon',
    extraResource: ['assets/icon.png'],
  },
  makers: [new MakerZIP({})],
  plugins: [
    new VitePlugin({
      build: [
        { entry: 'src/main/main.js', config: 'vite.main.config.mjs', target: 'main' },
        { entry: 'src/preload.js', config: 'vite.preload.config.mjs', target: 'preload' },
      ],
      renderer: [{ name: 'main_window', config: 'vite.renderer.config.mjs' }],
    }),
  ],
};
