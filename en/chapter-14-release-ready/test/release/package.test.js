// package.test.js — Release test: are the fuses right in the packaged app,
// what went into the package, does the app start? (Chapter 14.5)
//
// These tests check not our code but the app that "electron-forge package"
// produced. If someone switches a fuse on by mistake in forge.config.mjs, or
// source code leaks into the package, we catch it here before the users do.
//
// To run: npm run test:release

import { listPackage } from '@electron/asar';
import { FuseState, FuseV1Options, getCurrentFuseWire } from '@electron/fuses';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, test } from 'vitest';

// The package folder, like out/Stationery Shop-win32-x64 or out/Stationery Shop-darwin-arm64
const outDir = path.resolve('out');
const appDir = readdirSync(outDir)
  .map((name) => path.join(outDir, name))
  .find((dir) => dir.endsWith(`-${process.platform}-${process.arch}`));

// Where the fuses are written and where app.asar lives depend on the operating system.
// binary: where to read the fuses, executable: the file to run
function locate() {
  if (process.platform === 'darwin') {
    const bundle = path.join(appDir, readdirSync(appDir).find((name) => name.endsWith('.app')));
    const macos = path.join(bundle, 'Contents', 'MacOS');
    return {
      binary: bundle,
      executable: path.join(macos, readdirSync(macos)[0]),
      resources: path.join(bundle, 'Contents', 'Resources'),
    };
  }
  const exe = path.join(appDir, process.platform === 'win32' ? 'stationery-shop.exe' : 'stationery-shop');
  return { binary: exe, executable: exe, resources: path.join(appDir, 'resources') };
}

const { binary, executable, resources } = locate();

describe('fuses', () => {
  // We write the expected values here once more, by hand; the test does
  // not read forge.config.mjs. If the setting changes, the test turns red
  // and makes us ask: "Was this change intended?"
  const expected = {
    RunAsNode: FuseState.DISABLE,
    EnableCookieEncryption: FuseState.ENABLE,
    EnableNodeOptionsEnvironmentVariable: FuseState.DISABLE,
    EnableNodeCliInspectArguments: FuseState.DISABLE,
    EnableEmbeddedAsarIntegrityValidation: FuseState.ENABLE,
    OnlyLoadAppFromAsar: FuseState.ENABLE,
    GrantFileProtocolExtraPrivileges: FuseState.ENABLE,
  };

  test.each(Object.entries(expected))('%s', async (name, state) => {
    const wire = await getCurrentFuseWire(binary);
    expect(wire[FuseV1Options[name]]).toBe(state);
  });
});

describe('app.asar', () => {
  // The files in the archive, with / even on Windows: ['/package.json', '/.vite/build/main.cjs', ...]
  const files = listPackage(path.join(resources, 'app.asar'), { isPack: false }).map((file) =>
    file.split(path.sep).join('/'),
  );
  const contains = (folder) => files.some((file) => file === folder || file.startsWith(`${folder}/`));

  test('the built main process and UI are inside', () => {
    expect(files).toContain('/.vite/build/main.cjs');
    expect(files).toContain('/.vite/build/preload.cjs');
    expect(files).toContain('/.vite/renderer/main_window/index.html');
  });

  test('no source code, tests or development tools in the package', () => {
    for (const folder of ['/src', '/test', '/out', '/node_modules/vitest', '/node_modules/electron']) {
      expect(contains(folder), folder).toBe(false);
    }
  });

  test('the app loads only from the archive', () => {
    // With OnlyLoadAppFromAsar on, a resources/app folder would be ignored
    // anyway; still, the package should not have one.
    expect(existsSync(path.join(resources, 'app'))).toBe(false);
  });

  test('the window icon sits next to the archive', () => {
    // The Vite plugin does not put assets/ into the archive; extraResource carries the icon.
    expect(existsSync(path.join(resources, 'icon.png'))).toBe(true);
  });
});

describe('packaged app', () => {
  // Fuses can break the app: with GrantFileProtocolExtraPrivileges off, for
  // example, the window opens blank. Our end-to-end test (test/e2e) runs the
  // unpackaged app, so it cannot see this. Here we start the real package
  // and read its log file (Playwright cannot connect to the packaged app:
  // the EnableNodeCliInspectArguments fuse closes its door).
  test('starts without errors', async () => {
    const dataDir = mkdtempSync(path.join(os.tmpdir(), 'stationery-shop-package-'));
    const logFile = path.join(dataDir, 'logs', 'main.log');
    const child = spawn(executable, process.getuid?.() === 0 ? ['--no-sandbox'] : [], {
      env: { ...process.env, SHOP_USER_DATA: dataDir },
    });
    // The app's own output: if it cannot start, the reason is usually here.
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    try {
      // Wait at most 30 seconds: did the main window open, or was an error written?
      let log = '';
      for (let i = 0; i < 60 && !/Main window opened|\[error\]/.test(log); i++) {
        await sleep(500);
        log = existsSync(logFile) ? readFileSync(logFile, 'utf8') : '';
      }
      expect(log, output).toContain('Main window opened.');
      expect(log).not.toContain('[error]');
    } finally {
      child.kill();
      await sleep(1000); // Let Windows release the files
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 40_000);
});
