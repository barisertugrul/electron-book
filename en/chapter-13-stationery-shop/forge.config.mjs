// forge.config.mjs — Electron Forge settings (same layout as Chapter 12).
//
// The Vite plugin builds the main process, the preload and the React UI separately.
// All of the app's windows (checkout, product editor, customer display, receipt)
// use the same UI bundle; the # part of the address says which one to draw.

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
