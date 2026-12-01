// package.test.js — Yayın testi: Paketlenmiş uygulamada sigortalar doğru mu,
// pakete ne girdi, uygulama açılıyor mu? (Bölüm 14.5)
//
// Bu testler kodumuzu değil, "electron-forge package"ın ürettiği uygulamayı
// denetler. Biri forge.config.mjs'te bir sigortayı yanlışlıkla açarsa ya da
// pakete kaynak kodu sızarsa, bunu kullanıcıdan önce burada yakalarız.
//
// Çalıştırmak için: npm run test:release

import { listPackage } from '@electron/asar';
import { FuseState, FuseV1Options, getCurrentFuseWire } from '@electron/fuses';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, test } from 'vitest';

// Paket klasörü: out/Kırtasiye-win32-x64, out/Kırtasiye-darwin-arm64 gibi
const outDir = path.resolve('out');
const appDir = readdirSync(outDir)
  .map((name) => path.join(outDir, name))
  .find((dir) => dir.endsWith(`-${process.platform}-${process.arch}`));

// Sigortaların yazılı olduğu dosya ve app.asar'ın yeri işletim sistemine göre değişir.
// binary: sigortaların okunacağı yer, executable: çalıştırılacak dosya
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
  const exe = path.join(appDir, process.platform === 'win32' ? 'kirtasiye.exe' : 'kirtasiye');
  return { binary: exe, executable: exe, resources: path.join(appDir, 'resources') };
}

const { binary, executable, resources } = locate();

describe('sigortalar', () => {
  // Beklenen değerleri burada bir kez daha, elle yazıyoruz; test
  // forge.config.mjs'i okumuyor. Ayar değişirse test kırmızıya döner ve
  // "Bu değişiklik bilinçli mi?" diye sormamızı sağlar.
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
  // Arşivdeki dosyalar, Windows'ta da / ile: ['/package.json', '/.vite/build/main.cjs', ...]
  const files = listPackage(path.join(resources, 'app.asar'), { isPack: false }).map((file) =>
    file.split(path.sep).join('/'),
  );
  const contains = (folder) => files.some((file) => file === folder || file.startsWith(`${folder}/`));

  test('derlenmiş ana süreç ve arayüz içeride', () => {
    expect(files).toContain('/.vite/build/main.cjs');
    expect(files).toContain('/.vite/build/preload.cjs');
    expect(files).toContain('/.vite/renderer/main_window/index.html');
  });

  test('kaynak kodu, testler ve geliştirme araçları pakete girmemiş', () => {
    for (const folder of ['/src', '/test', '/out', '/node_modules/vitest', '/node_modules/electron']) {
      expect(contains(folder), folder).toBe(false);
    }
  });

  test('uygulama yalnızca arşivden yüklenir', () => {
    // OnlyLoadAppFromAsar açıkken resources/app klasörü olsa bile yok sayılır;
    // yine de pakette böyle bir klasör olmamalı.
    expect(existsSync(path.join(resources, 'app'))).toBe(false);
  });

  test('pencere simgesi arşivin yanında', () => {
    // Vite eklentisi assets/ klasörünü arşive koymaz; simgeyi extraResource taşır.
    expect(existsSync(path.join(resources, 'icon.png'))).toBe(true);
  });
});

describe('paketlenmiş uygulama', () => {
  // Sigortalar uygulamayı bozabilir: Örneğin GrantFileProtocolExtraPrivileges
  // kapalıyken pencere boş açılır. Uçtan uca testimiz (test/e2e) paketlenmemiş
  // uygulamayla çalıştığı için bunu göremez. Burada gerçek paketi açıp
  // kayıt dosyasını okuyoruz (Playwright paketlenmiş uygulamaya bağlanamaz:
  // EnableNodeCliInspectArguments sigortası onun kapısını kapatıyor).
  test('hatasız açılır', async () => {
    const dataDir = mkdtempSync(path.join(os.tmpdir(), 'kirtasiye-paket-'));
    const logFile = path.join(dataDir, 'logs', 'main.log');
    const child = spawn(executable, process.getuid?.() === 0 ? ['--no-sandbox'] : [], {
      env: { ...process.env, SHOP_USER_DATA: dataDir },
    });
    // Uygulamanın kendi çıktısı: Açılamazsa nedeni çoğu zaman buradadır.
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    try {
      // En çok 30 saniye bekle: Ana pencere açıldı mı, bir hata mı yazıldı?
      let log = '';
      for (let i = 0; i < 60 && !/Ana pencere açıldı|\[error\]/.test(log); i++) {
        await sleep(500);
        log = existsSync(logFile) ? readFileSync(logFile, 'utf8') : '';
      }
      expect(log, output).toContain('Ana pencere açıldı.');
      expect(log).not.toContain('[error]');
    } finally {
      child.kill();
      await sleep(1000); // Windows dosyaları bıraksın
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 40_000);
});
