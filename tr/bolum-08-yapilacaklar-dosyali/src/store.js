// Uygulama ayarlarını kullanıcı veri klasöründe (userData) bir JSON
// dosyasında saklar.
import { app } from 'electron';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'system', 'light' ya da 'dark'
  lastFile: null, // En son açılan ya da kaydedilen liste
  bounds: { width: 520, height: 640 }, // Pencerenin son boyutu ve yeri
};

// Örneğin Windows'ta: C:\Users\Ayse\AppData\Roaming\Yapılacaklar\settings.json
export function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

// Ayarları okur. Dosya yoksa ya da bozuksa varsayılanlarla devam eder:
// ayar dosyası yüzünden uygulama açılmamazlık etmemeli.
export async function loadSettings() {
  try {
    const text = await readFile(getSettingsPath(), 'utf8');
    return { ...DEFAULT_SETTINGS, ...JSON.parse(text) };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Ayarlar okunamadı, varsayılanlar kullanılıyor:', error.message);
    }
    return { ...DEFAULT_SETTINGS };
  }
}

// Ayarları önce geçici bir dosyaya yazar, sonra adını değiştirir. Yazma
// yarıda kalırsa (elektrik kesildi, disk doldu) eski dosya bozulmaz.
export async function saveSettings(settings) {
  const filePath = getSettingsPath();
  const tempPath = `${filePath}.tmp`;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(tempPath, JSON.stringify(settings, null, 2), 'utf8');
  await rename(tempPath, filePath);
}
