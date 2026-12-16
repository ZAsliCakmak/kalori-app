import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Cihaza özel küçük ayarlar (Firebase'e gitmez): titreşim, animasyonları azalt, hatırlatma sesi.
 * "Animasyonları azalt" ilk açılışta iPhone'un "Hareketi Azalt" ayarına göre gelir.
 */
export type Settings = { haptics: boolean; reduceMotion: boolean; reminderSound: boolean };

const KEY = "settings";
let current: Settings = { haptics: true, reduceMotion: false, reminderSound: true };
let loaded = false;
const listeners = new Set<(s: Settings) => void>();

export const getSettings = () => current;

export async function loadSettings(): Promise<Settings> {
  if (loaded) return current;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) current = { ...current, ...JSON.parse(raw) };
    else current = { ...current, reduceMotion: await AccessibilityInfo.isReduceMotionEnabled().catch(() => false) };
  } catch {}
  loaded = true;
  listeners.forEach((l) => l(current));
  return current;
}

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
  listeners.forEach((l) => l(current));
}

export function useSettings(): Settings {
  const [s, setS] = useState(current);
  useEffect(() => {
    listeners.add(setS);
    loadSettings();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}
