import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Apple Sağlık (HealthKit): bugünkü adım ve aktif enerji.
 * Expo Go'da çalışmaz (yerel modül gerektirir); Mac'te `npx expo run:ios` ile kurulan uygulamada çalışır.
 * Expo Go'da, Android'de ve web'de modül hiç yüklenmez, kart da görünmez.
 */
type HK = typeof import("@kingstinct/react-native-healthkit");

const STEPS = "HKQuantityTypeIdentifierStepCount" as const;
const ACTIVE = "HKQuantityTypeIdentifierActiveEnergyBurned" as const;
const KEY = "health-connected";

let mod: HK | null | undefined;
function hk(): HK | null {
  if (mod !== undefined) return mod;
  mod = null;
  if (Platform.OS !== "ios" || Constants.executionEnvironment === "storeClient") return mod;
  try {
    mod = require("@kingstinct/react-native-healthkit") as HK;
  } catch {
    mod = null;
  }
  return mod;
}

export function healthSupported(): boolean {
  try {
    return !!hk()?.isHealthDataAvailable();
  } catch {
    return false;
  }
}

export async function wasConnected(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY).catch(() => null)) === "1";
}

/** İzin penceresini açar. Kullanıcı izin vermese de iOS bunu söylemez; veriler 0 gelir. */
export async function connectHealth(): Promise<boolean> {
  const m = hk();
  if (!m) return false;
  try {
    await m.requestAuthorization({ toRead: [STEPS, ACTIVE] });
    await AsyncStorage.setItem(KEY, "1");
    return true;
  } catch {
    return false;
  }
}

export type DayActivity = { steps: number; activeKcal: number };

/** Bugün gece yarısından şu ana kadarki toplam adım ve aktif enerji. */
export async function todayActivity(): Promise<DayActivity | null> {
  const m = hk();
  if (!m) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const filter = { date: { startDate: start, endDate: new Date() } };
  try {
    const [s, a] = await Promise.all([
      m.queryStatisticsForQuantity(STEPS, ["cumulativeSum"], { filter, unit: "count" }),
      m.queryStatisticsForQuantity(ACTIVE, ["cumulativeSum"], { filter, unit: "kcal" }),
    ]);
    return { steps: Math.round(s.sumQuantity?.quantity ?? 0), activeKcal: Math.round(a.sumQuantity?.quantity ?? 0) };
  } catch {
    return null;
  }
}
