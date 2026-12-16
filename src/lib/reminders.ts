import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { L } from "./i18n";
import { loadSettings } from "./settings";
import type { ReminderKey, ReminderState } from "../components/Reminders";
import type { MealKey } from "./types";

/**
 * Yerel hatırlatıcılar (sunucu yok, bildirimler telefonun kendisinde kurulur).
 * Önümüzdeki 3 gün için tek tek kurulur; o gün öğün zaten kaydedildiyse o günün hatırlatması atlanır.
 * Uygulama açıldığında ve kayıt eklendiğinde yeniden kurulur.
 */
const KEY = "reminders";
const DAYS = 3;

export const DEFAULT_REMINDERS: ReminderState = {
  breakfast: { on: false, time: "09:00" },
  lunch: { on: false, time: "13:00" },
  dinner: { on: false, time: "19:30" },
  water: { on: false, time: "10:00" },
};

const MEAL_OF: Record<Exclude<ReminderKey, "water">, MealKey> = { breakfast: "kahvalti", lunch: "ogle", dinner: "aksam" };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function loadReminders(): Promise<ReminderState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_REMINDERS, ...JSON.parse(raw) } : DEFAULT_REMINDERS;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

export async function saveReminders(r: ReminderState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(r)).catch(() => {});
}

/** Bildirim izni ister; verilmezse false döner. */
export async function askPermission(): Promise<boolean> {
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

const at = (day: number, time: string) => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setDate(d.getDate() + day);
  d.setHours(h, m, 0, 0);
  return d;
};

/** Tüm hatırlatıcıları baştan kurar. loggedToday: bugün kaydı olan öğünler. */
export async function syncReminders(r: ReminderState, loggedToday: Set<MealKey>) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const anyOn = Object.values(r).some((x) => x.on);
    if (!anyOn || !(await Notifications.getPermissionsAsync()).granted) return;
    const sound = (await loadSettings()).reminderSound;
    const now = Date.now();
    const plan: { date: Date; title: string; body: string }[] = [];
    for (let day = 0; day < DAYS; day++) {
      for (const k of ["breakfast", "lunch", "dinner"] as const) {
        if (!r[k].on) continue;
        if (day === 0 && loggedToday.has(MEAL_OF[k])) continue;
        const label = L(k === "breakfast" ? "Breakfast" : k === "lunch" ? "Lunch" : "Dinner");
        plan.push({ date: at(day, r[k].time), title: L("Time to log {meal}", { meal: label }), body: L("A quick photo or a few words is enough.") });
      }
      if (r.water.on) {
        const [h] = r.water.time.split(":").map(Number);
        for (let hour = h; hour <= 20; hour += 2) {
          plan.push({ date: at(day, `${String(hour).padStart(2, "0")}:00`), title: L("Water break"), body: L("Have a glass of water and tap it in.") });
        }
      }
    }
    // iOS en fazla 64 bekleyen bildirim tutar
    for (const p of plan.filter((p) => p.date.getTime() > now).slice(0, 60)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: p.title, body: p.body, sound: sound ? "default" : undefined },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.date },
      });
    }
  } catch (e) {
    console.log("[Hatırlatıcı] kurulamadı:", e);
  }
}
