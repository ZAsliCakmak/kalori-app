import { TriangleAlert } from "lucide-react-native";
import { Text, View } from "react-native";
import { COLORS } from "./ui";
import { L } from "../lib/i18n";

/** Onboarding'deki "yemediklerim" seçimi → Open Food Facts alerjen etiketleri. */
const TAGS: Record<string, string[]> = {
  Dairy: ["en:milk"],
  Gluten: ["en:gluten"],
  Seafood: ["en:fish", "en:crustaceans", "en:molluscs"],
  Nuts: ["en:nuts", "en:peanuts"],
  Eggs: ["en:eggs"],
};

export function allergenHits(allergens: string[] | undefined, avoid: string[] | undefined): string[] {
  if (!allergens?.length || !avoid?.length) return [];
  return avoid.filter((a) => (TAGS[a] ?? []).some((t) => allergens.includes(t)));
}

/** Ürün, kullanıcının yemediği bir şeyi içeriyorsa uyarı. */
export function AllergenWarning({ hits }: { hits: string[] }) {
  if (!hits.length) return null;
  return (
    <View className="mt-4 flex-row items-start rounded-2xl px-4 py-3" style={{ backgroundColor: "#FBE7E3" }}>
      <TriangleAlert size={18} strokeWidth={2.25} color={COLORS.fat} style={{ marginTop: 1 }} />
      <View className="ml-2 flex-1">
        <Text className="font-bodysemi text-sm text-ink">{L("Contains {list}", { list: hits.map((h) => L(h).toLocaleLowerCase()).join(", ") })}</Text>
        <Text className="font-body text-xs text-muted">{L("You said you do not eat this. Based on the product's label on Open Food Facts.")}</Text>
      </View>
    </View>
  );
}
