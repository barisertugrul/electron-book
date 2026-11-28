// Stores the app settings in a JSON file in the user data folder (userData).
import { app } from 'electron';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'system', 'light' or 'dark'
  lastFile: null, // The most recently opened or saved list
  bounds: { width: 520, height: 640 }, // The window's last size and position
};

// For example on Windows: C:\Users\Alice\AppData\Roaming\To-Do\settings.json
export function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

// Reads the settings. If the file is missing or corrupt, continues with the
// defaults: the app must never refuse to start because of a settings file.
export async function loadSettings() {
  try {
    const text = await readFile(getSettingsPath(), 'utf8');
    return { ...DEFAULT_SETTINGS, ...JSON.parse(text) };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Could not read settings, using defaults:', error.message);
    }
    return { ...DEFAULT_SETTINGS };
  }
}

// Writes the settings to a temporary file first, then renames it. If writing
// stops halfway (power cut, disk full), the old file is not damaged.
export async function saveSettings(settings) {
  const filePath = getSettingsPath();
  const tempPath = `${filePath}.tmp`;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(tempPath, JSON.stringify(settings, null, 2), 'utf8');
  await rename(tempPath, filePath);
}
