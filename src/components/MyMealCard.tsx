import { Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { FoodThumb } from "./FoodThumb";
import { NUM } from "./kit";
import { COLORS } from "./ui";
import { num } from "../lib/format";
import { L } from "../lib/i18n";
import { MyMeal } from "../lib/types";

/** Kaydedilmiş öğün: birkaç besin tek dokunuşla eklenir. */
export function MyMealCard({ meal, onAdd, onRemove }: { meal: MyMeal; onAdd: () => void; onRemove?: () => void }) {
  const kcal = meal.items.reduce((s, i) => s + (i.food.kcal * i.grams) / 100, 0);
  return (
    <Pressable onLongPress={onRemove} delayLongPress={500} className="mb-3 flex-row items-center rounded-2xl bg-pill px-4 py-3">
      <View className="mr-3 flex-row">
        {meal.items.slice(0, 3).map((i, n) => (
          <View key={n} style={{ marginLeft: n ? -14 : 0, zIndex: 3 - n }}>
            <FoodThumb name={i.food.name} image={i.food.image} size={40} ring />
          </View>
        ))}
      </View>
      <View className="mr-3 flex-1">
        <Text numberOfLines={1} className="font-bodysemi text-base text-ink">{meal.name}</Text>
        <Text numberOfLines={1} style={NUM} className="font-body text-sm text-muted">
          {L("{n} foods · {kcal} kcal", { n: meal.items.length, kcal: num(kcal) })}
        </Text>
      </View>
      <Pressable onPress={onAdd} accessibilityLabel={L("Add")} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70" style={{ backgroundColor: COLORS.button }}>
        <Plus size={20} strokeWidth={2.25} color={COLORS.onButton} />
      </Pressable>
    </Pressable>
  );
}
