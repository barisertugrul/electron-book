// Electron Forge settings: describe how the app is packaged and which
// installers are produced. Details in Chapter 14.
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

export default {
  packagerConfig: {
    // Bundles the app files into a single archive (app.asar).
    asar: true,
  },
  rebuildConfig: {},
  // "Makers" produce an installer for each operating system.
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
    // Fuses permanently turn some Electron features on or off at packaging
    // time. First seen in Chapter 6, covered in detail in Chapter 14.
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
