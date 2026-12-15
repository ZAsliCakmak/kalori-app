import { mealLabel, type Entry, type Exercise, type WeightLog } from "./types";
import { L } from "./i18n";

type Diary = {
  entries: Entry[];
  exercises: Exercise[];
  water: Record<string, number>;
  weights: WeightLog[];
};

function cell(value: string | number = "") {
  if (typeof value === "number") return String(value);
  // Kullanıcının yazdığı adları hesap tablosunda metin olarak koru.
  const text = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function diaryCsv({ entries, exercises, water, weights }: Diary): string | null {
  const header = ["Date", "Type", "Meal", "Name", "Grams", "Calories (kcal)", "Protein (g)",
    "Carbs (g)", "Fat (g)", "Duration (min)", "Water (ml)", "Weight (kg)"].map((h) => L(h));
  const rows: (string | number)[][] = [];
  for (const e of entries) {
    rows.push([e.date, L("Food"), L(mealLabel(e.meal)), L(e.name), e.grams, e.kcal, e.protein,
      e.carbs, e.fat, "", "", ""]);
  }
  for (const e of exercises) {
    rows.push([e.date, L("Exercise"), "", L(e.name), "", e.kcal, "", "", "", e.minutes, "", ""]);
  }
  for (const [date, ml] of Object.entries(water)) {
    rows.push([date, L("Water"), "", "", "", "", "", "", "", "", ml, ""]);
  }
  for (const w of weights) {
    rows.push([w.date, L("Weight"), "", "", "", "", "", "", "", "", "", w.kg]);
  }
  if (!rows.length) return null;
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return "\uFEFF" + [header, ...rows].map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
