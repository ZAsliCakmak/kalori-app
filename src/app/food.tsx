import { useLocalSearchParams, useRouter } from "expo-router";
import { foodPhoto } from "@/lib/foodPhotos";
import { FoodThumb } from "@/components/FoodThumb";
import { NutriScore } from "@/components/NutriScore";
import { AllergenWarning, allergenHits } from "@/components/AllergenWarning";
import { ArrowLeft, Heart, Minus, Plus } from "lucide-react-native";
import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, NUM } from "@/components/kit";
import { COLORS } from "@/components/ui";
import { mealForNow, parseNum, round1, todayKey } from "@/lib/calc";
import { num, one } from "@/lib/format";
import { useStore } from "@/lib/store";
import { MEALS, MealKey, mealLabel } from "@/lib/types";
import { AView } from "@/components/motion";
import { ZoomIn } from "react-native-reanimated";
import { L } from "@/lib/i18n";
import { showToast } from "@/lib/toast";

const MULTS = [0.5, 1, 1.5, 2];

export default function FoodScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const { selectedFood: food, favorites, goalKcal, addEntry, toggleFavorite, profile } = useStore();

  const base = food?.serving?.grams ?? 100;
  const [meal, setMeal] = useState<MealKey>(
    MEALS.some((m) => m.key === params.meal) ? (params.meal as MealKey) : mealForNow()
  );
  const [gramsText, setGramsText] = useState(String(Math.round(base)));

  if (!food) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <Text className="font-body text-base text-muted">{L("No food selected.")}</Text>
      </View>
    );
  }

  const grams = parseNum(gramsText);
  const mult = grams / base;
  const k = grams / 100;
  const kcal = food.kcal * k;
  const p = food.protein * k;
  const c = food.carbs * k;
  const f = food.fat * k;
  const macroKcal = p * 4 + c * 4 + f * 9;
  const isFav = favorites.some((x) => x.id === food.id);

  const setMult = (m: number) => setGramsText(String(Math.round(base * Math.max(0.5, m))));

  const save = () => {
    if (grams <= 0) return;
    addEntry({
      date: params.date || todayKey(),
      meal,
      name: food.name,
      brand: food.brand,
      image: food.image,
      grams: round1(grams),
      kcal: round1(kcal),
      protein: round1(p),
      carbs: round1(c),
      fat: round1(f),
      food,
    });
    showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
    if (router.canDismiss()) router.dismissAll();
  };

  const macros = [
    { label: "Protein", value: p, kcal: p * 4, color: COLORS.protein },
    { label: "Carbs", value: c, kcal: c * 4, color: COLORS.carbs },
    { label: "Fat", value: f, kcal: f * 9, color: COLORS.fat },
  ];

  const details = [
    { label: "Fiber", value: food.fiber, unit: "g" },
    { label: "Sugar", value: food.sugar, unit: "g" },
    { label: "Saturated fat", value: food.satFat, unit: "g" },
    { label: "Sodium", value: food.sodium, unit: "mg" },
  ].filter((d) => d.value !== undefined);

  const TITLE = "font-serif text-[26px] leading-[34px] text-ink";
  const H2 = "font-display text-lg text-ink";
  const chip = (on: boolean) => `mr-2 h-10 justify-center rounded-sm2 px-4 ${on ? "bg-solid" : "bg-pill"}`;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerClassName="px-6 pb-8" keyboardShouldPersistTaps="handled">
          {food.image ? (
            <Image source={{ uri: food.image }} className="mt-3 h-48 w-full rounded-2xl bg-pill" resizeMode="cover" />
          ) : foodPhoto(food.name) ? (
            <View className="mt-4 items-center">
              <FoodThumb name={food.name} size={184} />
            </View>
          ) : null}

          <View className="mt-4 flex-row items-start">
            <View className="flex-1 pr-3">
              {food.brand ? <Text className="mb-1 font-body text-sm text-muted">{food.brand}</Text> : null}
              <Text className={TITLE}>{L(food.name)}</Text>
            </View>
            <Pressable
              onPress={() => toggleFavorite(food)}
              accessibilityRole="button"
              accessibilityLabel={L(isFav ? "Remove from favorites" : "Add to favorites")}
              className="h-12 w-12 items-center justify-center rounded-full bg-pill active:opacity-70"
            >
              <AView key={isFav ? "on" : "off"} entering={isFav ? ZoomIn.springify().damping(10) : undefined}>
                <Heart size={20} strokeWidth={2} color={COLORS.ink} fill={isFav ? COLORS.ink : "transparent"} />
              </AView>
            </Pressable>
          </View>

          <Text className="mt-6 font-bodysemi text-ink" style={{ fontSize: 56, lineHeight: 64, fontVariant: ["tabular-nums"] }}>
            {num(kcal)}
            <Text className="font-bodymed text-xl text-muted"> kcal</Text>
          </Text>
          <Text style={NUM} className="mt-1 font-body text-sm text-muted">
            {L("{pct}% of your daily target. {kcal} kcal per 100 g.", { pct: Math.round((kcal / goalKcal) * 100), kcal: num(food.kcal) })}
          </Text>
          <AllergenWarning hits={allergenHits(food.allergens, profile.avoid)} />
          {food.nutriscore ? <NutriScore grade={food.nutriscore} /> : null}

          {/* Miktar */}
          <View className="mt-8 h-16 flex-row items-center rounded-2xl bg-pill px-2">
            <Pressable onPress={() => setMult(mult - 0.5)} accessibilityLabel={L("Less")} className="h-12 w-12 items-center justify-center rounded-full bg-card active:opacity-60">
              <Minus size={20} strokeWidth={2} color={COLORS.ink} />
            </Pressable>
            <View className="flex-1 flex-row items-baseline justify-center">
              <TextInput
                value={gramsText}
                onChangeText={setGramsText}
                keyboardType="decimal-pad"
                selectTextOnFocus
                accessibilityLabel={L("Amount in grams")}
                className="p-0 text-right font-bodysemi text-2xl text-ink"
                style={{ width: 80 }}
              />
              <Text className="ml-1 font-bodymed text-base text-muted">g</Text>
            </View>
            <Pressable onPress={() => setMult(mult + 0.5)} accessibilityLabel={L("More")} className="h-12 w-12 items-center justify-center rounded-full bg-card active:opacity-60">
              <Plus size={20} strokeWidth={2} color={COLORS.ink} />
            </Pressable>
          </View>
          <View className="mt-3 flex-row items-center">
            {MULTS.map((m) => {
              const active = Math.abs(mult - m) < 0.01;
              return (
                <Pressable key={m} onPress={() => setMult(m)} className={chip(active)}>
                  <Text className="font-bodymed text-sm" style={{ color: active ? COLORS.onButton : COLORS.muted }}>{m}×</Text>
                </Pressable>
              );
            })}
          </View>
          {/* Porsiyon açıklaması kendi satırında: dar ekranlarda kesilmesin */}
          <Text style={NUM} className="mt-2 font-body text-sm text-muted">
            {food.serving ? L("{s} is {g} g", { s: L(food.serving.label), g: Math.round(base) }) : L("per 100 g")}
          </Text>

          {/* Makrolar */}
          <View className="mt-8 h-2 flex-row overflow-hidden rounded-full bg-pill">
            {macroKcal > 0
              ? macros.map((m, i) => <View key={m.label} style={{ flex: m.kcal, backgroundColor: m.color, marginRight: i < 2 ? 3 : 0 }} />)
              : null}
          </View>
          <View className="mt-4 flex-row">
            {macros.map((m) => (
              <View key={m.label} className="flex-1">
                <Text style={NUM} className="font-bodysemi text-xl text-ink">
                  {one(m.value)}
                  <Text className="font-body text-sm text-muted"> g</Text>
                </Text>
                <Text className="mt-1 font-body text-sm text-muted">{L(m.label)}</Text>
              </View>
            ))}
          </View>

          {details.length > 0 ? (
            <View className="mt-8">
              {details.map((d) => (
                <View key={d.label} className="mb-3 flex-row items-center justify-between rounded-tile bg-pill px-5" style={{ minHeight: 56 }}>
                  <Text className="font-bodymed text-base text-ink">{L(d.label)}</Text>
                  <Text style={NUM} className="font-bodysemi text-base text-ink">
                    {d.unit === "mg" ? num((d.value ?? 0) * k) : one((d.value ?? 0) * k)} {d.unit}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <Text className={`mb-4 mt-8 ${H2}`}>{L("Which meal?")}</Text>
          <View className="flex-row flex-wrap">
            {MEALS.map((m) => (
              <Pressable key={m.key} onPress={() => setMeal(m.key)} className={`mb-2 ${chip(meal === m.key)}`}>
                <Text className="font-bodymed text-sm" style={{ color: meal === m.key ? COLORS.onButton : COLORS.muted }}>{L(m.label)}</Text>
              </Pressable>
            ))}
          </View>
          <Text className="mt-4 font-body text-sm text-muted">{L("Values are approximate.")}</Text>
        </ScrollView>

        <View className="flex-row items-center px-6 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <Pressable onPress={() => router.back()} accessibilityLabel={L("Back")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
            <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
          </Pressable>
          <View className="flex-1">
            <Button label={L("Add to {meal}", { meal: L(mealLabel(meal)) })} onPress={save} disabled={grams <= 0} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
