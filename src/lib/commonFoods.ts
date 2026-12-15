import { Food } from "./types";
import { TR } from "./i18n";

/** İnternet olmadan da çalışan, sık tüketilen temel besinler (100 g için yaklaşık değerler). */
const raw: [string, number, number, number, number, string, number][] = [
  // ad, kcal, protein, karbonhidrat, yağ, porsiyon adı, porsiyon gramı
  ["Egg, boiled", 155, 13, 1.1, 11, "1 piece", 50],
  ["White cheese (feta style)", 264, 14, 4, 21, "1 slice", 30],
  ["Kashar cheese", 350, 25, 2, 27, "1 slice", 20],
  ["Black olives", 235, 1.6, 6, 22, "5 pieces", 20],
  ["White bread", 265, 9, 49, 3.2, "1 slice", 25],
  ["Whole wheat bread", 247, 13, 41, 3.4, "1 slice", 30],
  ["Simit", 320, 10, 58, 6, "1 piece", 100],
  ["Yogurt, whole milk", 61, 3.5, 4.7, 3.3, "1 bowl", 200],
  ["Milk, whole", 61, 3.2, 4.8, 3.3, "1 glass", 200],
  ["Ayran", 37, 1.7, 2.6, 2, "1 glass", 200],
  ["Rice pilaf", 130, 2.7, 28, 0.3, "1 serving", 150],
  ["Bulgur pilaf", 110, 3.1, 19, 2.5, "1 serving", 150],
  ["Pasta, boiled", 158, 5.8, 31, 0.9, "1 serving", 180],
  ["Lentil soup", 56, 3.3, 8.5, 1.1, "1 bowl", 250],
  ["White beans, stewed", 127, 8.7, 22.8, 0.5, "1 serving", 200],
  ["Chicken breast, grilled", 165, 31, 0, 3.6, "1 serving", 150],
  ["Meatballs, grilled", 250, 18, 6, 17, "4 pieces", 120],
  ["Lean beef, cooked", 217, 26, 0, 12, "1 serving", 120],
  ["Salmon, cooked", 206, 22, 0, 12, "1 fillet", 150],
  ["Tuna, canned", 116, 26, 0, 1, "1 can", 80],
  ["Potato, boiled", 87, 1.9, 20, 0.1, "1 medium", 150],
  ["Tomato", 18, 0.9, 3.9, 0.2, "1 medium", 120],
  ["Cucumber", 15, 0.7, 3.6, 0.1, "1 piece", 120],
  ["Apple", 52, 0.3, 14, 0.2, "1 medium", 180],
  ["Banana", 89, 1.1, 23, 0.3, "1 medium", 120],
  ["Orange", 47, 0.9, 12, 0.1, "1 medium", 150],
  ["Grapes", 69, 0.7, 18, 0.2, "1 bowl", 150],
  ["Watermelon", 30, 0.6, 7.6, 0.2, "1 slice", 250],
  ["Rolled oats", 389, 17, 66, 7, "4 tbsp", 40],
  ["Honey", 304, 0.3, 82, 0, "1 tsp", 10],
  ["Olive oil", 884, 0, 0, 100, "1 tbsp", 14],
  ["Butter", 717, 0.9, 0.1, 81, "1 tsp", 10],
  ["Walnuts", 654, 15, 14, 65, "1 handful", 30],
  ["Almonds", 579, 21, 22, 50, "1 handful", 30],
  ["Hazelnuts", 628, 15, 17, 61, "1 handful", 30],
  ["Baklava", 430, 6, 50, 23, "1 slice", 40],
  ["Turkish coffee, no sugar", 2, 0.1, 0.3, 0, "1 cup", 60],
];

export const COMMON_FOODS: Food[] = raw.map(
  ([name, kcal, protein, carbs, fat, label, grams], i) => ({
    id: `local-${i}`,
    name,
    kcal,
    protein,
    carbs,
    fat,
    serving: { label, grams },
  })
);

const norm = (s: string) => s.toLocaleLowerCase("en-US");

export function searchCommon(query: string): Food[] {
  const q = norm(query.trim());
  if (!q) return COMMON_FOODS;
  // İki dilde de aranır: "apple" da "elma" da aynı besini bulur.
  return COMMON_FOODS.filter((f) => norm(f.name).includes(q) || norm(TR[f.name] ?? "").includes(q));
}

/** Onboarding'deki "yemediğin bir şey var mı" seçenekleriyle eşleşen temel besinler. */
const CONTAINS: Record<string, string[]> = {
  "Red meat": ["Meatballs, grilled", "Lean beef, cooked"],
  Dairy: ["White cheese (feta style)", "Kashar cheese", "Yogurt, whole milk", "Milk, whole", "Ayran", "Butter"],
  Gluten: ["White bread", "Whole wheat bread", "Simit", "Bulgur pilaf", "Pasta, boiled", "Baklava"],
  Seafood: ["Salmon, cooked", "Tuna, canned"],
  Nuts: ["Walnuts", "Almonds", "Hazelnuts", "Baklava"],
  Eggs: ["Egg, boiled"],
};

/** Kullanıcının yemediği gruplardaki besinler listede en alta iner (silinmez, aranabilir kalır). */
export function sortForAvoid(foods: Food[], avoid?: string[]): Food[] {
  if (!avoid?.length) return foods;
  const skip = new Set(avoid.flatMap((a) => CONTAINS[a] ?? []));
  return [...foods.filter((f) => !skip.has(f.name)), ...foods.filter((f) => skip.has(f.name))];
}
