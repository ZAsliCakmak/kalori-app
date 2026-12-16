import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Ana ekran widget'ına bugünün özetini bırakır (App Group üzerinden).
 * Expo Go'da, Android'de ve web'de hiçbir şey yapmaz; sadece Mac'ten kurulan iOS sürümünde çalışır.
 */
export const APP_GROUP = "group.com.kalori.dersprojesi";

export type WidgetData = {
  left: number;
  eaten: number;
  goal: number;
  protein: number;
  carbs: number;
  fat: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  waterMl: number;
  waterGoalMl: number;
};

let storage: any | null | undefined;
function get() {
  if (storage !== undefined) return storage;
  storage = null;
  if (Platform.OS !== "ios" || Constants.executionEnvironment === "storeClient") return storage;
  try {
    const { ExtensionStorage } = require("@bacons/apple-targets");
    storage = { s: new ExtensionStorage(APP_GROUP), reload: () => ExtensionStorage.reloadWidget() };
  } catch {
    storage = null;
  }
  return storage;
}

export function syncWidget(d: WidgetData) {
  const st = get();
  if (!st) return;
  try {
    st.s.set("today", { ...d, updated: Date.now() } as any);
    st.reload();
  } catch {}
}
