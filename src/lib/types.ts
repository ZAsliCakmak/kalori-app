import { Ionicons } from "@expo/vector-icons";

export type IconName = keyof typeof Ionicons.glyphMap;

export type MealKey = "kahvalti" | "ogle" | "aksam" | "atistirmalik";

export const MEALS: { key: MealKey; label: string; icon: IconName; hint: string }[] = [
  { key: "kahvalti", label: "Breakfast", icon: "sunny-outline", hint: "Start of the day" },
  { key: "ogle", label: "Lunch", icon: "restaurant-outline", hint: "Midday meal" },
  { key: "aksam", label: "Dinner", icon: "moon-outline", hint: "Evening meal" },
  { key: "atistirmalik", label: "Snacks", icon: "cafe-outline", hint: "Fruit, nuts or a drink" },
];

export const mealLabel = (k: MealKey) => MEALS.find((m) => m.key === k)?.label ?? "";

/** Besin: değerler 100 g (veya 100 ml) içindir. */
export type Food = {
  id: string;
  name: string;
  brand?: string;
  image?: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  satFat?: number;
  sodium?: number; // mg
  serving?: { label: string; grams: number };
  nutriscore?: "a" | "b" | "c" | "d" | "e"; // Open Food Facts besin kalitesi
  allergens?: string[]; // Open Food Facts etiketleri, ör. "en:milk"
};

export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealKey;
  name: string;
  brand?: string;
  image?: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  ai?: boolean; // AI kamera ile eklendi
  portionBasis?: Pick<Food, "kcal" | "protein" | "carbs" | "fat">; // 100 g değerleri olmayan eski kayıtlar için
  quick?: boolean; // hızlı kalori girişi
  food?: Food; // tekrar eklemek için 100 g değerleri
};

export type Exercise = {
  id: string;
  date: string;
  name: string;
  minutes: number;
  kcal: number;
  source?: "health"; // Apple Sağlık'tan aktarılan aktif enerji
};

/** Kaydedilmiş öğün (birkaç besin, gramlarıyla). */
export type MyMeal = { id: string; name: string; items: { food: Food; grams: number }[] };

/** Vücut ölçüsü kaydı (cm). Belge kimliği tarihtir. */
export type Measurement = { date: string; waist?: number; hip?: number; chest?: number };

export type WeightLog = { date: string; kg: number };

export type Gender = "erkek" | "kadin" | "diger";
export type Goal = "ver" | "koru" | "al";

export type Profile = {
  name: string;
  gender: Gender;
  age: number;
  height: number; // cm
  weight: number; // kg
  targetWeight: number; // kg
  activity: number; // çarpan
  goal: Goal;
  onboarded: boolean;
  // Onboarding'de sorulan, isteğe bağlı alanlar
  lang?: "en" | "tr"; // arayüz dili; boşsa cihaz dili
  pace?: Pace; // haftalık hız; günlük açığı/fazlayı ölçekler
  diet?: string;
  avoid?: string[];
  waterHabit?: string;
};

export type Pace = "yavas" | "dengeli" | "hizli";
export const PACES: { value: Pace; label: string; factor: number }[] = [
  { value: "yavas", label: "Slow and steady", factor: 0.5 },
  { value: "dengeli", label: "Balanced", factor: 1 },
  { value: "hizli", label: "As fast as possible", factor: 1.5 },
];

export const ACTIVITIES: { value: number; label: string; hint: string; icon: IconName }[] = [
  { value: 1.2, label: "Mostly sitting", hint: "Desk work, little movement", icon: "bed-outline" },
  { value: 1.375, label: "Lightly active", hint: "1 to 2 workouts a week", icon: "walk-outline" },
  { value: 1.55, label: "Active", hint: "3 to 5 workouts a week", icon: "bicycle-outline" },
  { value: 1.725, label: "Very active", hint: "6 or more workouts a week, or physical work", icon: "flash-outline" },
];

export const GOALS: { value: Goal; label: string; hint: string; delta: number; icon: IconName }[] = [
  { value: "ver", label: "Lose weight", hint: "Eat a little below what you burn.", delta: -500, icon: "flame-outline" },
  { value: "koru", label: "Maintain weight", hint: "Keep intake and burn in balance.", delta: 0, icon: "scale-outline" },
  { value: "al", label: "Gain weight", hint: "Eat a little above what you burn.", delta: 300, icon: "barbell-outline" },
];

export const WATER_GOAL_ML = 2500;
export const WATER_STEP_ML = 250;
