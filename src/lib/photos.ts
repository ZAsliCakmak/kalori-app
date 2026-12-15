import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { todayKey } from "./calc";

/**
 * İlerleme fotoğrafları: sadece bu telefonda, uygulamanın kendi klasöründe saklanır.
 * Firebase'e ya da başka bir yere yüklenmez.
 */
export type ProgressPhoto = { uri: string; date: string };
const KEY = "progress-photos";

export async function loadPhotos(): Promise<ProgressPhoto[]> {
  try {
    const list: ProgressPhoto[] = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");
    return list.filter((p) => new File(p.uri).exists).sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

async function save(list: ProgressPhoto[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => {});
}

/** Galeriden ya da kameradan fotoğraf alır, uygulama klasörüne kopyalar ve listeye ekler. */
export async function addPhoto(source: "camera" | "library"): Promise<ProgressPhoto[] | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, allowsEditing: true, aspect: [3, 4] };
  if (source === "camera") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const res = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  const asset = res.canceled ? null : res.assets?.[0];
  if (!asset) return null;
  const dir = new Directory(Paths.document, "progress");
  if (!dir.exists) dir.create({ idempotent: true });
  const dest = new File(dir, `${Date.now()}.jpg`);
  new File(asset.uri).copySync(dest);
  const list = [...(await loadPhotos()), { uri: dest.uri, date: todayKey() }];
  await save(list);
  return list;
}

export async function removePhoto(uri: string): Promise<ProgressPhoto[]> {
  try {
    new File(uri).delete();
  } catch {}
  const list = (await loadPhotos()).filter((p) => p.uri !== uri);
  await save(list);
  return list;
}

export async function setPhotoDate(uri: string, date: string): Promise<ProgressPhoto[]> {
  const list = (await loadPhotos()).map((p) => (p.uri === uri ? { ...p, date } : p)).sort((a, b) => a.date.localeCompare(b.date));
  await save(list);
  return list;
}

/** "2026-12-15" → "15.12.2026" */
export const toDots = (key: string) => key.split("-").reverse().join(".");

/** "15.12.2026" (ya da 15/12/2026) → "2026-12-15"; geçersizse ya da ileri tarihse null. */
export function fromDots(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m.map(Number) as unknown as number[];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  if (dt.getTime() > Date.now()) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
