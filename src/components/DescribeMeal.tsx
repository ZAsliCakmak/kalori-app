
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { FoodThumb } from "./FoodThumb";
import { FormModal } from "./FormModal";
import { Button, NUM } from "./kit";
import { COLORS } from "./ui";
import { num } from "../lib/format";
import { L } from "../lib/i18n";
import { parseNum } from "../lib/calc";

export type DescribedItem = { name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number };

const EXAMPLES = ["2 boiled eggs and a simit", "A bowl of lentil soup", "Chicken wrap and ayran"];

/**
 * Yazarak kayıt: kullanıcı ne yediğini cümleyle yazar (ya da klavyedeki mikrofonla söyler),
 * AI kalemlere ayırıp kalorileri tahmin eder; kullanıcı kontrol edip öğüne ekler.
 */
export function DescribeMeal({
  analyze,
  onAdd,
  mealName,
  initialText = "",
  initialItems = null,
}: {
  analyze: (text: string) => Promise<DescribedItem[]>;
  onAdd: (items: DescribedItem[]) => void;
  mealName: string;
  initialText?: string;
  initialItems?: DescribedItem[] | null;
}) {
  const [text, setText] = useState(initialText);
  const [items, setItems] = useState<DescribedItem[] | null>(initialItems);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Gramı düzeltilen kalem; kalori ve makrolar orantılı güncellenir.
  const [editIdx, setEditIdx] = useState<number | null>(null);

  const setItemGrams = (idx: number, g: number) =>
    setItems((list) =>
      (list ?? []).map((i, n) => {
        if (n !== idx || i.grams <= 0) return i;
        const f = g / i.grams;
        return { ...i, grams: g, kcal: i.kcal * f, protein: i.protein * f, carbs: i.carbs * f, fat: i.fat * f };
      })
    );

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setItems(await analyze(text.trim()));
    } catch (e: any) {
      setError(e?.message ?? L("That did not work"));
    } finally {
      setBusy(false);
    }
  };

  const total = (items ?? []).reduce((s, i) => s + i.kcal, 0);

  return (
    <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-4" keyboardShouldPersistTaps="handled">
      <View className="rounded-2xl bg-pill px-4 pb-3 pt-2">
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            setItems(null);
          }}
          multiline
          placeholder={L("What did you eat? e.g. 2 boiled eggs, a simit and tea without sugar")}
          placeholderTextColor={COLORS.muted}
          className="min-h-[96px] font-bodymed text-base leading-6 text-ink"
          style={{ textAlignVertical: "top" }}
        />
        <View className="mt-1">
          <Text className="font-body text-xs text-muted">{L("You can also speak with the keyboard's microphone.")}</Text>
        </View>
      </View>

      {!text ? (
        <View className="mt-3 flex-row flex-wrap">
          {EXAMPLES.map((e) => (
            <Pressable key={e} onPress={() => setText(L(e))} className="mb-2 mr-2 rounded-full border border-line px-3 py-2 active:opacity-60">
              <Text className="font-bodymed text-sm text-ink">{L(e)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {error ? <Text className="mt-3 font-body text-sm" style={{ color: COLORS.fat }}>{error}</Text> : null}

      {items ? (
        <View className="mt-5">
          <Text className="font-display text-lg text-ink">{L("What I understood")}</Text>
          <Text className="mt-1 font-body text-sm text-muted">{L("Tap an item to change its amount.")}</Text>
          {items.map((i, n) => (
            <Pressable key={n} onPress={() => setEditIdx(n)} accessibilityLabel={`${i.name}, ${L("Edit amount")}`} className="flex-row items-center border-b border-line py-2.5 active:opacity-70">
              <View className="mr-3">
                <FoodThumb name={i.name} size={44} />
              </View>
              <View className="flex-1">
                <Text className="font-bodymed text-base text-ink">{i.name}</Text>
                <Text style={NUM} className="font-body text-sm text-muted">{L("about {g} g", { g: num(i.grams) })}</Text>
              </View>
              <Text style={NUM} className="font-display text-base text-ink">{num(i.kcal)} kcal</Text>
            </Pressable>
          ))}
          <View className="mt-3 flex-row items-center justify-between">
            <Text className="font-bodymed text-base text-muted">{L("Total")}</Text>
            <Text style={NUM} className="font-display text-2xl text-ink">{num(total)} kcal</Text>
          </View>
        </View>
      ) : null}

      <View className="mt-6">
        {busy ? (
          <View className="h-14 flex-row items-center justify-center rounded-2xl bg-pill">
            <ActivityIndicator color={COLORS.brand} />
            <Text className="ml-2 font-bodymed text-base text-ink">{L("Working it out…")}</Text>
          </View>
        ) : items ? (
          <Button label={L("Add to {meal}", { meal: mealName })} onPress={() => onAdd(items)} disabled={!items.length} />
        ) : (
          <Button label={L("Work out calories")} onPress={run} disabled={text.trim().length < 3} />
        )}
      </View>
      <FormModal
        visible={editIdx !== null}
        title={editIdx !== null && items?.[editIdx] ? items[editIdx].name : L("Edit amount")}
        fields={[{
          key: "grams", label: L("New amount"), unit: "g", numeric: true, required: true,
          validate: (v) => /^\d+(?:[.,]\d)?$/.test(v) && parseNum(v) > 0,
        }]}
        initial={{ grams: editIdx !== null && items?.[editIdx] ? String(Math.round(items[editIdx].grams)) : "" }}
        onClose={() => setEditIdx(null)}
        onSubmit={({ grams }) => { if (editIdx !== null) setItemGrams(editIdx, parseNum(grams)); setEditIdx(null); }}
      />
    </ScrollView>
  );
}
