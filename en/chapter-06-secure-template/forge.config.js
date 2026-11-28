import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

export default {
  packagerConfig: {
    asar: true,
  },
  makers: [{ name: '@electron-forge/maker-zip' }],
  plugins: [
    // Fuses are permanent in the packaged app; no code can change them.
    // Detailed explanation in Chapter 14.
    new FusesPlugin({
      version: FuseVersion.V1,
      // The app cannot be run like "node" to execute arbitrary scripts.
      [FuseV1Options.RunAsNode]: false,
      // Ignore the NODE_OPTIONS environment variable and flags such as --inspect.
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      // Load app code only from the signed app.asar archive.
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      [FuseV1Options.EnableCookieEncryption]: true,
    }),
  ],
};
