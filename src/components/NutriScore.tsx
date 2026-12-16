import { Text, View } from "react-native";
import { L } from "../lib/i18n";

export type Grade = "a" | "b" | "c" | "d" | "e";
const COLORS: Record<Grade, string> = { a: "#038141", b: "#85BB2F", c: "#FECB02", d: "#EE8100", e: "#E63E11" };
const NOTE: Record<Grade, string> = {
  a: "Very good nutritional quality",
  b: "Good nutritional quality",
  c: "Average nutritional quality",
  d: "Poor nutritional quality",
  e: "Bad nutritional quality",
};

/** Open Food Facts'ten gelen Nutri-Score (A–E). Seçili harf büyük ve renkli gösterilir. */
export function NutriScore({ grade, compact }: { grade: Grade; compact?: boolean }) {
  const letters = Object.keys(COLORS) as Grade[];
  if (compact)
    return (
      <View className="h-6 w-6 items-center justify-center rounded-md" style={{ backgroundColor: COLORS[grade] }}>
        <Text className="font-bodysemi text-xs text-white">{grade.toUpperCase()}</Text>
      </View>
    );
  return (
    <View className="mt-5 flex-row items-center rounded-2xl bg-pill px-4 py-3">
      <View className="flex-row items-center">
        {letters.map((g) => {
          const on = g === grade;
          return (
            <View
              key={g}
              className="items-center justify-center"
              style={{
                width: on ? 34 : 24,
                height: on ? 40 : 28,
                borderRadius: on ? 10 : 6,
                marginLeft: g === "a" ? 0 : 2,
                backgroundColor: COLORS[g],
                opacity: on ? 1 : 0.35,
                borderWidth: on ? 2 : 0,
                borderColor: "#FFFFFF",
              }}
            >
              <Text className={`font-bodysemi text-white ${on ? "text-lg" : "text-xs"}`}>{g.toUpperCase()}</Text>
            </View>
          );
        })}
      </View>
      <View className="ml-3 flex-1">
        <Text className="font-bodysemi text-sm text-ink">Nutri-Score {grade.toUpperCase()}</Text>
        <Text className="font-body text-xs text-muted">{L(NOTE[grade])}</Text>
      </View>
    </View>
  );
}
