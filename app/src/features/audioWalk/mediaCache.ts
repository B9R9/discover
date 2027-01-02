import * as FileSystem from 'expo-file-system/legacy';

export type AudioLang = 'fr' | 'en' | 'fi';

export interface MediaAssetEntry {
  id: string;
  url: string;
  fileName: string;
}

const ROOT = `${FileSystem.documentDirectory ?? ''}detour-media/`;

export function cityMediaDir(cityId: string, lang?: AudioLang): string {
  const safeCity = cityId.replace(/[^a-z0-9_-]/gi, '');
  return lang ? `${ROOT}${safeCity}/${lang}/` : `${ROOT}${safeCity}/`;
}

export function localMediaPath(cityId: string, lang: AudioLang, fileName: string): string {
  const safeFile = fileName.replace(/[^a-z0-9._-]/gi, '');
  return `${cityMediaDir(cityId, lang)}${safeFile}`;
}

export async function getOrDownloadMedia(
  cityId: string,
  lang: AudioLang,
  fileName: string,
  remoteUrl: string,
): Promise<string | null> {
  if (!FileSystem.documentDirectory) return null;
  const target = localMediaPath(cityId, lang, fileName);
  try {
    const info = await FileSystem.getInfoAsync(target);
    if (info.exists) return target;
    await FileSystem.makeDirectoryAsync(cityMediaDir(cityId, lang), { intermediates: true });
    const result = await FileSystem.downloadAsync(remoteUrl, target);
    return result.status >= 200 && result.status < 300 ? result.uri : null;
  } catch {
    return null;
  }
}

export async function downloadCityAudioPack(
  cityId: string,
  lang: AudioLang,
  entries: readonly MediaAssetEntry[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ downloaded: number; failed: number }> {
  let downloaded = 0;
  let failed = 0;
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!;
    const uri = await getOrDownloadMedia(cityId, lang, entry.fileName, entry.url);
    if (uri) downloaded++;
    else failed++;
    onProgress?.(i + 1, entries.length);
  }
  return { downloaded, failed };
}

async function folderBytes(dir: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists || !info.isDirectory) return 0;
  const names = await FileSystem.readDirectoryAsync(dir);
  let total = 0;
  for (const name of names) {
    const childPath = `${dir}${name}`;
    const child = await FileSystem.getInfoAsync(childPath);
    if (!child.exists) continue;
    if (child.isDirectory) total += await folderBytes(`${childPath}/`);
    else total += child.size ?? 0;
  }
  return total;
}

export async function getCityStorageBytes(cityId: string): Promise<number> {
  if (!FileSystem.documentDirectory) return 0;
  try {
    return await folderBytes(cityMediaDir(cityId));
  } catch {
    return 0;
  }
}

export async function deleteCityMedia(cityId: string): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  try {
    await FileSystem.deleteAsync(cityMediaDir(cityId), { idempotent: true });
  } catch {
    // Already removed or unavailable.
  }
}

export function formatMegabytes(bytes: number): string {
  if (bytes <= 0) return '0 Mo';
  const mb = bytes / (1024 * 1024);
  return mb < 0.1 ? '< 0,1 Mo' : `${mb.toFixed(1).replace('.', ',')} Mo`;
}
