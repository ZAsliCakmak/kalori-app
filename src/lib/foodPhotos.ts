/**
 * Temel besinlerin fotoğrafları (uygulamaya gömülü, internetsiz görünür).
 * Anahtar besinin İngilizce adıdır; günlükteki eski kayıtlar da adla eşleşir.
 */
const PHOTOS: Record<string, number> = {
  "Egg, boiled": require("../../assets/foods/egg-boiled.jpg"),
  "White cheese (feta style)": require("../../assets/foods/white-cheese-feta-style.jpg"),
  "Kashar cheese": require("../../assets/foods/kashar-cheese.jpg"),
  "Black olives": require("../../assets/foods/black-olives.jpg"),
  "White bread": require("../../assets/foods/white-bread.jpg"),
  "Whole wheat bread": require("../../assets/foods/whole-wheat-bread.jpg"),
  "Simit": require("../../assets/foods/simit.jpg"),
  "Yogurt, whole milk": require("../../assets/foods/yogurt-whole-milk.jpg"),
  "Milk, whole": require("../../assets/foods/milk-whole.jpg"),
  "Ayran": require("../../assets/foods/ayran.jpg"),
  "Rice pilaf": require("../../assets/foods/rice-pilaf.jpg"),
  "Bulgur pilaf": require("../../assets/foods/bulgur-pilaf.jpg"),
  "Pasta, boiled": require("../../assets/foods/pasta-boiled.jpg"),
  "Lentil soup": require("../../assets/foods/lentil-soup.jpg"),
  "White beans, stewed": require("../../assets/foods/white-beans-stewed.jpg"),
  "Chicken breast, grilled": require("../../assets/foods/chicken-breast-grilled.jpg"),
  "Meatballs, grilled": require("../../assets/foods/meatballs-grilled.jpg"),
  "Lean beef, cooked": require("../../assets/foods/lean-beef-cooked.jpg"),
  "Salmon, cooked": require("../../assets/foods/salmon-cooked.jpg"),
  "Tuna, canned": require("../../assets/foods/tuna-canned.jpg"),
  "Potato, boiled": require("../../assets/foods/potato-boiled.jpg"),
  "Tomato": require("../../assets/foods/tomato.jpg"),
  "Cucumber": require("../../assets/foods/cucumber.jpg"),
  "Apple": require("../../assets/foods/apple.jpg"),
  "Banana": require("../../assets/foods/banana.jpg"),
  "Orange": require("../../assets/foods/orange.jpg"),
  "Grapes": require("../../assets/foods/grapes.jpg"),
  "Watermelon": require("../../assets/foods/watermelon.jpg"),
  "Rolled oats": require("../../assets/foods/rolled-oats.jpg"),
  "Honey": require("../../assets/foods/honey.jpg"),
  "Olive oil": require("../../assets/foods/olive-oil.jpg"),
  "Butter": require("../../assets/foods/butter.jpg"),
  "Walnuts": require("../../assets/foods/walnuts.jpg"),
  "Almonds": require("../../assets/foods/almonds.jpg"),
  "Hazelnuts": require("../../assets/foods/hazelnuts.jpg"),
  "Baklava": require("../../assets/foods/baklava.jpg"),
  "Turkish coffee, no sugar": require("../../assets/foods/turkish-coffee-no-sugar.jpg"),
};

/**
 * AI kameranın verdiği serbest isimler için (ör. "Boiled Egg", "Haşlanmış yumurta", "Grilled Chicken Breast")
 * anahtar kelimeyle eşleşen temel besin. İlk eşleşen kullanılır; daha özel ifadeler önce gelir.
 */
const KEYWORDS: [RegExp, string][] = [
  [/chicken breast|tavuk göğs/i, "Chicken breast, grilled"],
  [/\beggs?\b|yumurta/i, "Egg, boiled"],
  [/simit/i, "Simit"],
  [/whole ?wheat|tam buğday/i, "Whole wheat bread"],
  [/\bbread\b|ekmek/i, "White bread"],
  [/feta|beyaz peynir/i, "White cheese (feta style)"],
  [/kashar|kaşar/i, "Kashar cheese"],
  [/olive oil|zeytinyağ/i, "Olive oil"],
  [/olive|zeytin/i, "Black olives"],
  [/ayran/i, "Ayran"],
  [/yog(h)?urt|yoğurt/i, "Yogurt, whole milk"],
  [/\bmilk\b|\bsüt\b/i, "Milk, whole"],
  [/bulgur/i, "Bulgur pilaf"],
  [/\brice\b|pirinç|pilav/i, "Rice pilaf"],
  [/pasta|spaghetti|makarna/i, "Pasta, boiled"],
  [/lentil|mercimek/i, "Lentil soup"],
  [/white bean|kuru fasulye/i, "White beans, stewed"],
  [/meatball|köfte/i, "Meatballs, grilled"],
  [/\bbeef\b|dana|biftek/i, "Lean beef, cooked"],
  [/salmon|somon/i, "Salmon, cooked"],
  [/tuna|ton balı/i, "Tuna, canned"],
  [/potato|patates/i, "Potato, boiled"],
  [/tomato|domates/i, "Tomato"],
  [/cucumber|salatalık/i, "Cucumber"],
  [/\bapple|elma/i, "Apple"],
  [/banana|\bmuz\b/i, "Banana"],
  [/orange|portakal/i, "Orange"],
  [/grape|üzüm/i, "Grapes"],
  [/watermelon|karpuz/i, "Watermelon"],
  [/\boat|yulaf/i, "Rolled oats"],
  [/honey|\bbal\b/i, "Honey"],
  [/butter|tereyağ/i, "Butter"],
  [/walnut|ceviz/i, "Walnuts"],
  [/almond|badem/i, "Almonds"],
  [/hazelnut|fındık/i, "Hazelnuts"],
  [/baklava/i, "Baklava"],
  [/turkish coffee|türk kahvesi/i, "Turkish coffee, no sugar"],
];

export function foodPhoto(name?: string): number | undefined {
  if (!name) return undefined;
  if (PHOTOS[name]) return PHOTOS[name];
  const hit = KEYWORDS.find(([re]) => re.test(name));
  return hit ? PHOTOS[hit[1]] : undefined;
}
