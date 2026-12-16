import { useLocalSearchParams, useRouter } from "expo-router";
import { FoodThumb } from "@/components/FoodThumb";
import { Camera, Check, ChevronDown, Copy, MessageSquareText, PencilLine, Plus, ScanBarcode, Search, X } from "lucide-react-native";
import { DescribeMeal, DescribedItem } from "@/components/DescribeMeal";
import { MyMealCard } from "@/components/MyMealCard";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormModal } from "@/components/FormModal";
import { Button, NUM } from "@/components/kit";
import { Mascot } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { searchFoods } from "@/lib/api";
import { mealForNow, parseNum, round1, shiftDate, sumEntries, todayKey } from "@/lib/calc";
import { COMMON_FOODS, searchCommon, sortForAvoid } from "@/lib/commonFoods";
import { num } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Food, MEALS, MealKey, mealLabel } from "@/lib/types";
import { AView } from "@/components/motion";
import { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { MEAL_TONE } from "@/components/doc";
import { Ico } from "@/components/Ico";
import { L, locale } from "@/lib/i18n";
import { showToast } from "@/lib/toast";
import { describeMeal } from "@/lib/gemini";

type Tab = "recent" | "fav" | "meals" | "common";
type Mode = "search" | "photo" | "text";

const portion = (f: Food) => f.serving?.grams ?? 100;

export default function AddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ meal?: string; date?: string; describe?: string }>();
  const { profile, entries, exercises, favorites, myMeals, removeMyMeal, goalKcal, selectFood, addEntry } = useStore();

  const date = params.date || todayKey();
  const [meal, setMeal] = useState<MealKey>(
    MEALS.some((m) => m.key === params.meal) ? (params.meal as MealKey) : mealForNow()
  );
  const [mealOpen, setMealOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("recent");
  const [mode, setMode] = useState<Mode>(params.describe ? "text" : "search");
  const [query, setQuery] = useState("");
  const searchTerm = query.trim();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    term: string;
    attempt: number;
    foods: Food[];
    failed: boolean;
  } | null>(null);
  const current = result?.term === searchTerm && result.attempt === attempt ? result : null;
  const loading = searchTerm.length >= 2 && !current;
  const [staged, setStaged] = useState<Food[]>([]);
  const [quickOpen, setQuickOpen] = useState(false);

  // Yazmayı bırakınca (800 ms; arama limiti dakikada 10 istek) Open Food Facts'te ara
  useEffect(() => {
    if (searchTerm.length < 2) {
      setResult(null);
      return;
    }
    const ctrl = new AbortController();
    setResult(null);
    const t = setTimeout(async () => {
      try {
        const foods = await searchFoods(searchTerm, ctrl.signal);
        if (!ctrl.signal.aborted) setResult({ term: searchTerm, attempt, foods, failed: false });
      } catch {
        if (!ctrl.signal.aborted) setResult({ term: searchTerm, attempt, foods: [], failed: true });
      }
    }, 800);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [searchTerm, attempt]);

  // Son eklenenler: günlükteki kayıtlardan, en yeniden eskiye, tekrarsız
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: Food[] = [];
    for (let i = entries.length - 1; i >= 0 && out.length < 20; i--) {
      const f = entries[i].food;
      if (f && !seen.has(f.id)) {
        seen.add(f.id);
        out.push(f);
      }
    }
    return out;
  }, [entries]);

  const searching = query.trim().length > 0;
  // Dün aynı öğünde yenenler (tek dokunuşla kopyalamak için)
  const yesterday = entries.filter((e) => e.date === shiftDate(date, -1) && e.meal === meal);
  const data = searching
    ? [...searchCommon(query), ...(current?.foods ?? [])]
    : tab === "recent"
      ? recents
      : tab === "fav"
        ? favorites
        : sortForAvoid(COMMON_FOODS, profile.avoid);

  const left =
    goalKcal -
    sumEntries(entries.filter((e) => e.date === date)).kcal +
    exercises.filter((e) => e.date === date).reduce((s, e) => s + e.kcal, 0);

  const open = (food: Food) => {
    selectFood(food);
    router.push({ pathname: "/food", params: { meal, date } });
  };

  const logStaged = () => {
    for (const f of staged) {
      const g = portion(f);
      const k = g / 100;
      addEntry({
        date,
        meal,
        name: f.name,
        brand: f.brand,
        image: f.image,
        grams: g,
        kcal: round1(f.kcal * k),
        protein: round1(f.protein * k),
        carbs: round1(f.carbs * k),
        fat: round1(f.fat * k),
        food: f,
      });
    }
    showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
    router.back();
  };

  const stagedKcal = staged.reduce((s, f) => s + (f.kcal * portion(f)) / 100, 0);

  const emptyText = searching
    ? searchTerm.length < 2
      ? L("Type at least two letters to search online.")
      : L("Nothing found for “{q}”. Try a different spelling or the brand name.", { q: searchTerm })
    : tab === "recent"
      ? L("Nothing logged yet. Search above or browse the basics.")
      : tab === "fav"
        ? L("No favorites yet. Tap the heart on a food to keep it here.")
        : "";

  const mealDef = MEALS.find((m) => m.key === meal)!;
  const tone = MEAL_TONE[meal];
  const TOOLS = [
    { key: "barcode", label: L("Barcode"), icon: ScanBarcode, onPress: () => router.push({ pathname: "/barcode", params: { meal, date } }) },
    { key: "search", label: L("Search"), icon: Search, onPress: () => setMode("search") },
    { key: "photo", label: L("Photo"), icon: Camera, onPress: () => setMode("photo") },
    { key: "text", label: L("Describe"), icon: MessageSquareText, onPress: () => setMode("text") },
    { key: "quick", label: L("Quick add"), icon: PencilLine, onPress: () => setQuickOpen(true) },
  ];

  return (
    <View className="flex-1 bg-scene" style={{ paddingTop: insets.top }}>
      {/* Üst: öğün, kalan kalori, kapat */}
      <View className="flex-row items-center px-5 pb-4 pt-3">
        <View className="mr-3 h-12 w-12 items-center justify-center rounded-tile" style={{ backgroundColor: tone.bg }}>
          <Ico name={mealDef.icon} size={22} color={tone.fg} />
        </View>
        <Pressable onPress={() => setMealOpen((v) => !v)} accessibilityRole="button" className="flex-1 active:opacity-60">
          <View className="flex-row items-center">
            <Text className="font-bodysemi text-lg text-ink">{L(mealLabel(meal))}</Text>
            <ChevronDown size={18} strokeWidth={2} color={COLORS.ink} style={{ marginLeft: 4 }} />
          </View>
          <Text style={NUM} className="font-body text-sm text-ink" >{L("{n} kcal left", { n: num(Math.max(0, left)) })}</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} accessibilityLabel={L("Close")} hitSlop={8} className="h-10 w-10 items-center justify-center rounded-full bg-card active:opacity-70">
          <X size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
      </View>
      {mealOpen ? (
        <View className="flex-row flex-wrap px-5 pb-3">
          {MEALS.map((m) => {
            const on = meal === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => {
                  setMeal(m.key);
                  setMealOpen(false);
                }}
                className={`mb-2 mr-2 h-10 justify-center rounded-sm2 px-4 ${on ? "bg-solid" : "bg-card"}`}
              >
                <Text className="font-bodymed text-sm" style={{ color: on ? COLORS.onButton : COLORS.ink }}>{L(m.label)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Beyaz sayfa */}
      <View className="flex-1 bg-bg" style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
        {/* Ekleme yolları */}
        <View className="flex-row px-4 pt-4">
          {TOOLS.map((t) => {
            const on = t.key === mode;
            const Icon = t.icon;
            return (
              <Pressable key={t.key} onPress={t.onPress} accessibilityRole="button" accessibilityState={{ selected: on }} className="flex-1 items-center active:opacity-70">
                <View className="h-11 w-16 items-center justify-center rounded-tile" style={{ backgroundColor: on ? COLORS.brandSoft : COLORS.pill, borderWidth: on ? 1.5 : 0, borderColor: COLORS.brand }}>
                  <Icon size={20} strokeWidth={2} color={on ? COLORS.brand : COLORS.ink} />
                </View>
                <Text className={`mt-1 text-xs ${on ? "font-bodysemi text-ink" : "font-bodymed text-muted"}`}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {mode === "text" ? (
          <DescribeMeal
            mealName={L(mealLabel(meal))}
            initialText={params.describe ?? ""}
            analyze={async (t) => (await describeMeal(t)).items}
            onAdd={(items) => {
              for (const it of items)
                addEntry({ date, meal, name: it.name, grams: Math.round(it.grams), kcal: round1(it.kcal), protein: round1(it.protein), carbs: round1(it.carbs), fat: round1(it.fat), ai: true });
              showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
              router.back();
            }}
          />
        ) : mode === "photo" ? (
          <AView entering={FadeIn.duration(250)} className="flex-1 px-6">
            <View className="flex-1 items-center justify-center">
              <Mascot size={180} mood="photo" />
              <Text className="mt-4 text-center font-serif text-[24px] leading-8 text-ink">{L("Log your whole meal from one photo")}</Text>
              <View className="mt-5 self-stretch">
                {[L("Several foods found at once"), L("Check and edit before you log")].map((t) => (
                  <View key={t} className="mb-3 flex-row items-center">
                    <View className="h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: COLORS.brand }}>
                      <Check size={14} strokeWidth={3} color={COLORS.onBrand} />
                    </View>
                    <Text className="ml-3 font-bodymed text-base text-ink">{t}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
              <Button label={L("Take a photo")} onPress={() => router.push({ pathname: "/scan", params: { meal, date } })} />
            </View>
          </AView>
        ) : (
        <>
        <View className="px-5">
        <View className="mt-4 h-12 flex-row items-center rounded-tile bg-pill pl-4 pr-1">
          <Search size={18} strokeWidth={2} color={COLORS.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={L("Search food or brand")}
            placeholderTextColor={COLORS.muted}
            autoCorrect={false}
            returnKeyType="search"
            className="ml-2 h-12 flex-1 font-bodymed text-base text-ink"
          />
          {loading ? (
            <ActivityIndicator color={COLORS.ink} style={{ marginRight: 10 }} />
          ) : query ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8} accessibilityLabel={L("Clear search")} className="h-10 w-10 items-center justify-center">
              <X size={18} strokeWidth={2} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>

        {current?.failed ? (
          <View className="mt-4">
            <Text className="font-bodymed text-base text-ink">{L("Online search did not go through.")}</Text>
            <Text className="mt-1 font-body text-sm text-muted">
              {L(data.length ? "Matching basics are listed below." : "Check your connection and try again.")}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => setAttempt((n) => n + 1)} className="mt-1 h-12 justify-center self-start">
              <Text className="font-bodysemi text-base text-ink underline">{L("Try again")}</Text>
            </Pressable>
          </View>
        ) : null}

        {!searching ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-1 mt-4 flex-grow-0">
            {(
              [
                { value: "recent", label: "Recent" },
                { value: "fav", label: "Favorites" },
                { value: "meals", label: "My meals" },
                { value: "common", label: "Basics" },
              ] as { value: Tab; label: string }[]
            ).map((o) => {
              const on = tab === o.value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => setTab(o.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  className="mr-5 h-9 justify-center"
                  style={{ borderBottomWidth: 2, borderBottomColor: on ? COLORS.ink : "transparent" }}
                >
                  <Text className={`text-sm ${on ? "font-bodysemi text-ink" : "font-bodymed text-muted"}`}>{L(o.label)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        </View>

      {tab === "meals" && !searching ? (
        <ScrollView contentContainerClassName="px-5 pb-6 pt-3">
          {myMeals.map((m) => (
            <MyMealCard
              key={m.id}
              meal={m}
              onRemove={() =>
                Alert.alert(L("Delete {name}?", { name: m.name }), undefined, [
                  { text: L("Cancel"), style: "cancel" },
                  { text: L("Delete"), style: "destructive", onPress: () => removeMyMeal(m.id) },
                ])
              }
              onAdd={() => {
                for (const it of m.items) {
                  const k = it.grams / 100;
                  addEntry({ date, meal, name: it.food.name, brand: it.food.brand, image: it.food.image, grams: it.grams, kcal: round1(it.food.kcal * k), protein: round1(it.food.protein * k), carbs: round1(it.food.carbs * k), fat: round1(it.food.fat * k), food: it.food });
                }
                showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
                router.back();
              }}
            />
          ))}
          <Text className="mt-2 px-1 font-body text-sm text-muted">
            {L(myMeals.length ? "To save another, open a meal on Home and tap Save as a meal. Press and hold a meal to delete it." : "No saved meals yet. Open a meal on Home and tap Save as a meal.")}
          </Text>
        </ScrollView>
      ) : (
      <FlatList
        data={data}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="grow px-5 pb-6 pt-1"
        ListHeaderComponent={
          tab === "recent" && !searching && yesterday.length ? (
            <View className="mb-2 mt-2 flex-row items-center rounded-2xl px-4 py-3" style={{ backgroundColor: COLORS.brandSoft }}>
              <View className="flex-1">
                <Text className="font-bodysemi text-base text-ink">{L("Yesterday's {meal}", { meal: L(mealLabel(meal)).toLocaleLowerCase(locale()) })}</Text>
                <Text style={NUM} className="font-body text-sm text-muted">
                  {L("{n} foods · {kcal} kcal", { n: yesterday.length, kcal: num(sumEntries(yesterday).kcal) })}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  for (const e of yesterday) {
                    const { id, ...rest } = e;
                    addEntry({ ...rest, date, meal });
                  }
                  showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
                  router.back();
                }}
                className="h-10 flex-row items-center rounded-full px-4 active:opacity-70"
                style={{ backgroundColor: COLORS.button }}
              >
                <Copy size={16} strokeWidth={2.25} color={COLORS.onButton} />
                <Text className="ml-1.5 font-bodysemi text-sm" style={{ color: COLORS.onButton }}>{L("Copy")}</Text>
              </Pressable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading || current?.failed ? undefined : (
            // Boş liste ekranın ortasında: maskot, yazı ve bağlantı ortalı
            <View className="flex-1 items-center justify-center px-4 pb-16">
              <Mascot size={136} mood="search" />
              <Text className="mt-3 text-center font-bodymed text-lg leading-7 text-ink">{emptyText}</Text>
              {tab !== "common" || searching ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setQuery("");
                    setTab("common");
                  }}
                  className="mt-1 h-12 justify-center"
                >
                  <Text className="font-bodysemi text-base text-ink underline">{L("Browse the basics")}</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) => {
          const g = portion(item);
          const k = g / 100;
          const count = staged.filter((f) => f.id === item.id).length;
          return (
            <Pressable
              onPress={() => open(item)}
              className="flex-row items-center border-b border-line py-2.5 active:opacity-60"
              style={{ minHeight: 64 }}
            >
              <View className="mr-3">
                <FoodThumb name={item.name} image={item.image} size={52} />
              </View>
              <View className="flex-1 pr-3">
                <Text className="font-bodymed text-base text-ink" numberOfLines={1}>
                  {L(item.name)}
                </Text>
                <Text style={NUM} className="mt-1 font-body text-sm text-muted" numberOfLines={1}>
                  {num(item.kcal * k)} kcal, {item.serving ? `${L(item.serving.label)} (${Math.round(g)} g)` : "100 g"}
                  {item.brand ? `, ${item.brand}` : ""}
                </Text>
              </View>
              <Pressable
                onPress={() => setStaged((s) => [...s, item])}
                hitSlop={4}
                accessibilityLabel={L("Add {name}", { name: L(item.name) })}
                className="h-10 w-10 items-center justify-center rounded-full active:opacity-60"
                style={{ backgroundColor: count > 0 ? COLORS.brand : COLORS.card, borderWidth: count > 0 ? 0 : 1.5, borderColor: COLORS.brand }}
              >
                {count > 0 ? (
                  <AView key={count} entering={ZoomIn.springify().damping(12)}>
                    <Text className="font-bodysemi text-base" style={{ color: COLORS.onButton, fontVariant: ["tabular-nums"] }}>{count}</Text>
                  </AView>
                ) : (
                  <Plus size={18} strokeWidth={2.25} color={COLORS.brand} />
                )}
              </Pressable>
            </Pressable>
          );
        }}
      />
      )}

      {staged.length ? (
        <AView entering={FadeInDown.duration(220)} className="border-t border-line bg-bg px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text style={NUM} className="font-body text-sm text-muted">
              {L("{n} selected, {kcal} kcal", { n: staged.length, kcal: num(stagedKcal) })}
            </Text>
            <Pressable onPress={() => setStaged([])} hitSlop={8}>
              <Text className="font-bodymed text-sm text-ink underline">{L("Clear")}</Text>
            </Pressable>
          </View>
          <Button label={L("Add to {meal}", { meal: L(mealLabel(meal)) })} onPress={logStaged} />
        </AView>
      ) : null}
        </>
        )}
      </View>

      <FormModal
        visible={quickOpen}
        title={L("Enter calories by hand")}
        submitLabel={L("Add")}
        fields={[
          { key: "name", label: L("Name"), placeholder: L("e.g. Home-cooked dinner") },
          { key: "kcal", label: L("Calories"), unit: "kcal", numeric: true, required: true },
          { key: "protein", label: L("Protein"), unit: "g", numeric: true },
          { key: "carbs", label: L("Carbs"), unit: "g", numeric: true },
          { key: "fat", label: L("Fat"), unit: "g", numeric: true },
        ]}
        onClose={() => setQuickOpen(false)}
        onSubmit={(v) => {
          const kcal = parseNum(v.kcal ?? "");
          if (kcal <= 0) return;
          addEntry({
            date,
            meal,
            name: (v.name ?? "").trim() || L("Quick entry"),
            grams: 0,
            kcal: round1(kcal),
            protein: round1(parseNum(v.protein ?? "")),
            carbs: round1(parseNum(v.carbs ?? "")),
            fat: round1(parseNum(v.fat ?? "")),
            quick: true,
          });
          showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
          router.back();
        }}
      />
    </View>
  );
}
