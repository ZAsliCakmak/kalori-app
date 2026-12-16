import { useRouter } from "expo-router";
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Droplet, Drumstick, Flame, GlassWater, Pencil, Plus as PlusIcon, Share2, Trash2, Wheat } from "lucide-react-native";
import { SuggestCard } from "@/components/SuggestCard";
import { ShareCard, shareCard } from "@/components/ShareDay";
import { loadReminders, syncReminders } from "@/lib/reminders";
import { syncWidget } from "@/lib/widget";
import { FormModal } from "@/components/FormModal";
import { ExerciseSheet } from "@/components/ExerciseSheet";
import { HealthCard } from "@/components/HealthCard";
import type { Entry } from "@/lib/types";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CARD_SHADOW, MEAL_TONE, Page, PlusButton, Section } from "@/components/doc";
import { FoodThumb } from "@/components/FoodThumb";
import { Ico } from "@/components/Ico";
import { NUM } from "@/components/kit";
import { Mascot } from "@/components/Mascot";
import { AView, Fill, useCountUp } from "@/components/motion";
import { FadeIn, FadeInDown, FadeOutLeft, LinearTransition } from "react-native-reanimated";

const ROW_IN = FadeInDown.duration(260);
const ROW_OUT = FadeOutLeft.duration(200);
const ROW_MOVE = LinearTransition.duration(220);
import { COLORS } from "@/components/ui";
import Svg, { Path } from "react-native-svg";
import { keyToDate, macroTargets, mealForNow, parseNum, shiftDate, streak, sumEntries, todayKey, waterGoalMl } from "@/lib/calc";
import { greeting, longDay, num, one, weekday } from "@/lib/format";
import { L } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { showToast } from "@/lib/toast";
import { MEALS, MealKey, WATER_STEP_ML, mealLabel } from "@/lib/types";

/** Makro kartları: kalan gram, renkli halka ve ortasında simge. */
const MACRO_CARDS = [
  { key: "protein", name: "Protein", label: "Protein left", over: "Protein over", color: COLORS.protein, Icon: Drumstick },
  { key: "carbs", name: "Carbs", label: "Carbs left", over: "Carbs over", color: COLORS.carbs, Icon: Wheat },
  { key: "fat", name: "Fat", label: "Fat left", over: "Fat over", color: COLORS.fat, Icon: Droplet },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const { profile, entries, exercises, goalKcal, water, addWater, updateGrams, removeEntry, addExercise, removeExercise, saveMyMeal } = useStore();
  const [open, setOpen] = useState<string>("");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [exerciseOpen, setExerciseOpen] = useState(false);
  const today = todayKey();
  const [date, setDate] = useState(today);

  const logged = useMemo(() => new Set(entries.map((e) => e.date)), [entries]);
  const dayEntries = useMemo(() => entries.filter((e) => e.date === date), [entries, date]);
  const totals = useMemo(() => sumEntries(dayEntries), [dayEntries]);
  const burned = useMemo(() => exercises.filter((e) => e.date === date).reduce((s, e) => s + e.kcal, 0), [exercises, date]);
  const targets = macroTargets(goalKcal, profile.diet);
  const budget = goalKcal + burned;
  const left = budget - totals.kcal;
  const over = left < 0;
  const pct = Math.min(100, Math.round((totals.kcal / budget) * 100));
  const ml = water[date] ?? 0;
  // Değerler değişince sayarak geçer (ayarlardan "Animasyonları azalt" açıksa anında)
  const eatenA = useCountUp(totals.kcal);
  const leftA = useCountUp(left);
  const burnedA = useCountUp(burned);
  const pctA = useCountUp(pct);
  const run = streak(entries);
  const [saveFor, setSaveFor] = useState<MealKey | null>(null);
  const shareRef = useRef<any>(null);

  // Bugün kaydı olan öğünler değişince hatırlatıcıları yeniden kur (kaydedilen öğünün hatırlatması gelmesin)
  const todayMeals = useMemo(() => [...new Set(entries.filter((e) => e.date === today).map((e) => e.meal))].sort().join(","), [entries, today]);
  useEffect(() => {
    loadReminders().then((r) => syncReminders(r, new Set(todayMeals.split(",").filter(Boolean) as MealKey[])));
  }, [todayMeals]);

  // Ana ekran widget'ı için bugünün özetini paylaş (Expo Go'da hiçbir şey yapmaz)
  const todayTotals = useMemo(() => sumEntries(entries.filter((e) => e.date === today)), [entries, today]);
  const todayBurned = exercises.filter((e) => e.date === today).reduce((s, e) => s + e.kcal, 0);
  useEffect(() => {
    syncWidget({
      left: Math.round(goalKcal + todayBurned - todayTotals.kcal),
      eaten: Math.round(todayTotals.kcal),
      goal: Math.round(goalKcal + todayBurned),
      protein: Math.round(todayTotals.protein),
      carbs: Math.round(todayTotals.carbs),
      fat: Math.round(todayTotals.fat),
      proteinGoal: targets.protein,
      carbsGoal: targets.carbs,
      fatGoal: targets.fat,
      waterMl: water[today] ?? 0,
      waterGoalMl: waterGoalMl(profile),
    });
  }, [todayTotals, todayBurned, goalKcal, water, today]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bugünden 5 gün öncesi ile yarın arası; oklarla haftalar arasında geçilir
  const [shift, setShift] = useState(0);
  const week = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 5 + shift * 7));

  return (
    <Page
      kicker={profile.name ? greeting() : undefined}
      title={profile.name || greeting()}
      right={
        <View className="flex-row items-center">
          <Pressable
            onPress={() => shareCard(shareRef)}
            accessibilityLabel={L("Share my day")}
            className="mr-2 h-9 w-9 items-center justify-center rounded-full bg-card active:opacity-70"
            style={CARD_SHADOW}
          >
            <Share2 size={17} strokeWidth={2} color={COLORS.ink} />
          </Pressable>
          <View className="flex-row items-center rounded-full bg-card px-3 py-1.5" style={CARD_SHADOW} accessibilityLabel={L("Day streak")}>
            <Flame size={18} strokeWidth={2.25} color={COLORS.carbs} fill={run > 0 ? "#F6C66B" : "transparent"} />
            <Text style={NUM} className="ml-1 font-display text-base text-ink">{run}</Text>
          </View>
        </View>
      }
    >
      {/* Hafta şeridi */}
      <View className="mt-5 flex-row items-center">
        <Pressable onPress={() => setShift((n) => n - 1)} hitSlop={8} accessibilityLabel={L("Previous week")} className="mr-0.5 h-10 w-5 items-center justify-center active:opacity-60">
          <ChevronLeft size={18} strokeWidth={2} color={COLORS.muted} />
        </Pressable>
        {week.map((k) => {
          const d = keyToDate(k);
          const on = k === date;
          const future = k > today;
          const has = logged.has(k);
          return (
            <Pressable
              key={k}
              onPress={() => setDate(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              className="flex-1 items-center rounded-2xl py-2 active:opacity-70"
              style={on ? { backgroundColor: COLORS.card, ...CARD_SHADOW } : undefined}
            >
              <Text className={`text-xs ${on ? "font-display text-ink" : "font-bodymed text-muted"}`} style={future ? { opacity: 0.5 } : undefined}>
                {weekday(d)}
              </Text>
              <View
                className="mt-1.5 h-10 w-10 items-center justify-center rounded-full"
                style={{
                  borderWidth: 2,
                  borderStyle: has || on ? "solid" : "dashed",
                  borderColor: has ? COLORS.brand : on ? COLORS.ink : COLORS.faint,
                  opacity: future ? 0.5 : 1,
                }}
              >
                <Text style={NUM} className="font-display text-sm text-ink">{d.getDate()}</Text>
              </View>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setShift((n) => Math.min(0, n + 1))}
          disabled={shift === 0}
          hitSlop={8}
          accessibilityLabel={L("Next week")}
          className="ml-0.5 h-10 w-5 items-center justify-center active:opacity-60"
          style={{ opacity: shift === 0 ? 0.3 : 1 }}
        >
          <ChevronRight size={18} strokeWidth={2} color={COLORS.muted} />
        </Pressable>
      </View>

      {/* Özet: yarım daire gösterge (Yazio/Lifesum), solda alınan, sağda yakılan; altında makro çubukları */}
      <View className="mt-4 overflow-hidden rounded-[28px]" style={{ backgroundColor: COLORS.brand, ...CARD_SHADOW }}>
        <View className="flex-row items-end px-5 pt-5">
          <View className="w-20 items-center pb-3">
            <Text style={[NUM, { color: "#FFFFFF" }]} className="font-display text-xl">{num(eatenA)}</Text>
            <Text className="font-bodymed text-xs" style={{ color: "rgba(255,255,255,0.75)" }}>{L("Eaten")}</Text>
          </View>
          <View className="flex-1 items-center">
            <Arc pct={pctA} size={176} over={over} />
            <View className="absolute bottom-2 items-center">
              <Text style={[NUM, { fontSize: 40, lineHeight: 46, color: "#FFFFFF" }]} className="font-display">{num(Math.abs(leftA))}</Text>
              <Text className="font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{L(over ? "kcal over" : "kcal left")}</Text>
            </View>
          </View>
          <View className="w-20 items-center pb-3">
            <Text style={[NUM, { color: "#FFFFFF" }]} className="font-display text-xl">{num(burnedA)}</Text>
            <Text className="font-bodymed text-xs" style={{ color: "rgba(255,255,255,0.75)" }}>{L("Burned")}</Text>
          </View>
        </View>
        <View className="mx-3 mb-3 mt-4 flex-row rounded-3xl bg-card px-4 py-4">
          {MACRO_CARDS.map((m, i) => {
            const p = targets[m.key] ? Math.min(100, (totals[m.key] / targets[m.key]) * 100) : 0;
            return (
              <View key={m.key} className={`flex-1 ${i > 0 ? "ml-4" : ""}`}>
                <Text className="font-bodymed text-xs text-muted">{L(m.name)}</Text>
                <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-pill">
                  <Fill pct={p} color={m.color} height={6} />
                </View>
                <Text style={NUM} className="mt-1.5 font-display text-sm text-ink">
                  {Math.round(totals[m.key])}
                  <Text className="font-body text-xs text-muted"> / {targets[m.key]} g</Text>
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Öğünler: basınca açılır, besinler orada düzenlenir */}
      <Section title={L("Meals")} aside={totals.kcal ? `${num(totals.kcal)} kcal` : undefined}>
        {MEALS.map((m, i) => {
          const items = dayEntries.filter((e) => e.meal === m.key);
          const kcal = items.reduce((s, e) => s + e.kcal, 0);
          const tone = MEAL_TONE[m.key];
          const isOpen = open === m.key && items.length > 0;
          return (
            <View key={m.key} className={i > 0 ? "border-t border-line" : ""}>
              <Pressable
                onPress={() => (items.length ? setOpen(isOpen ? "" : m.key) : router.push({ pathname: "/add", params: { meal: m.key, date } }))}
                className="flex-row items-center py-3 active:opacity-70"
              >
                {items.length ? (
                  <View className="mr-3 h-12 flex-row items-center" style={{ width: 48 + Math.min(items.length - 1, 2) * 18 }}>
                    {items.slice(0, 3).map((e, k) => (
                      <View key={e.id} style={{ position: "absolute", left: k * 18, zIndex: 3 - k }}>
                        <FoodThumb name={e.name} image={e.image} size={48} ring />
                      </View>
                    ))}
                  </View>
                ) : (
                  <View className="mr-3 h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: tone.bg }}>
                    <Ico name={m.icon} size={22} color={tone.fg} />
                  </View>
                )}
                <View className="flex-1 pr-3">
                  <Text className="font-display text-base text-ink">{L(m.label)}</Text>
                  <Text style={NUM} className="mt-0.5 font-body text-sm text-muted" numberOfLines={1}>
                    {items.length ? `${num(kcal)} kcal  ·  ${L(items.length === 1 ? "{n} item" : "{n} items", { n: items.length })}` : L("Nothing logged yet")}
                  </Text>
                </View>
                {items.length ? (
                  isOpen ? <ChevronUp size={20} strokeWidth={2} color={COLORS.muted} /> : <ChevronDown size={20} strokeWidth={2} color={COLORS.muted} />
                ) : (
                  <PlusButton label={L("Add to {meal}", { meal: L(m.label) })} onPress={() => router.push({ pathname: "/add", params: { meal: m.key, date } })} />
                )}
              </Pressable>
              {isOpen ? (
                <AView entering={FadeIn.duration(200)} layout={ROW_MOVE} className="mb-2 rounded-2xl bg-pill px-3">
                  {items.map((e, k) => (
                    <AView key={e.id} entering={ROW_IN} exiting={ROW_OUT} layout={ROW_MOVE} className={`flex-row items-center py-2 ${k > 0 ? "border-t border-line" : ""}`}>
                      <FoodThumb name={e.name} image={e.image} size={36} />
                      <View className="ml-3 flex-1 pr-2">
                        <Text className="font-bodymed text-sm text-ink" numberOfLines={1}>{L(e.name)}</Text>
                        <Text style={NUM} className="font-body text-xs text-muted">{e.quick ? L("by hand") : `${e.grams} g`}</Text>
                      </View>
                      <Text style={NUM} className="font-display text-sm text-ink">{num(e.kcal)}</Text>
                      {!e.quick && e.grams > 0 ? (
                        <Pressable onPress={() => setEditing(e)} accessibilityLabel={L("Edit amount of {name}", { name: L(e.name) })} className="ml-1 h-10 w-8 items-center justify-center">
                          <Pencil size={16} strokeWidth={1.75} color={COLORS.muted} />
                        </Pressable>
                      ) : null}
                      <Pressable onPress={() => removeEntry(e.id)} accessibilityLabel={L("Remove {name}", { name: L(e.name) })} className="h-10 w-8 items-center justify-center">
                        <Trash2 size={16} strokeWidth={1.75} color={COLORS.muted} />
                      </Pressable>
                    </AView>
                  ))}
                  <View className="flex-row items-center border-t border-line">
                    <Pressable onPress={() => router.push({ pathname: "/add", params: { meal: m.key, date } })} className="flex-1 flex-row items-center py-3 active:opacity-60">
                      <PlusIcon size={16} strokeWidth={2.25} color={COLORS.brand} />
                      <Text className="ml-1.5 font-bodysemi text-sm" style={{ color: COLORS.brand }}>{L("Add food")}</Text>
                    </Pressable>
                    {items.some((e) => e.food) ? (
                      <Pressable onPress={() => setSaveFor(m.key)} className="flex-row items-center py-3 pl-3 active:opacity-60">
                        <Bookmark size={15} strokeWidth={2.25} color={COLORS.muted} />
                        <Text className="ml-1.5 font-bodysemi text-sm text-muted">{L("Save as a meal")}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </AView>
              ) : null}
            </View>
          );
        })}
      </Section>

      {/* Fotoğrafla ekle */}
      <Pressable
        onPress={() => router.push({ pathname: "/scan", params: { date } })}
        accessibilityRole="button"
        className="mt-4 flex-row items-center overflow-hidden rounded-[28px] bg-card pl-5 active:opacity-80"
        style={[{ minHeight: 104 }, CARD_SHADOW]}
      >
        <View className="flex-1 py-4 pr-2">
          <Text className="font-bodysemi text-sm" style={{ color: COLORS.brand }}>{L("Photo")}</Text>
          <Text className="mt-1 font-display text-base text-ink">{L("Snap your plate")}</Text>
          <Text className="mt-0.5 font-body text-sm text-muted">{L("Estimate calories from a photo")}</Text>
        </View>
        <View style={{ marginBottom: -22, marginRight: 4 }}>
          <Mascot size={110} mood="photo" />
        </View>
      </Pressable>

      {date === today ? (
        <SuggestCard
          kcalLeft={left}
          proteinLeft={targets.protein - totals.protein}
          mealLabel={L(mealLabel(mealForNow()))}
          avoid={profile.avoid}
          onPick={(sg) => router.push({ pathname: "/add", params: { meal: mealForNow(), date, describe: `${sg.name}: ${sg.description}` } })}
          onAsk={() => router.push("/coach")}
        />
      ) : null}

      {/* Su: bardaklar (Lifesum/Yazio); dolu bardağa basınca bir bardak geri alınır */}
      <Section title={L("Water")} aside={`${one(ml / 1000)} / ${one(waterGoalMl(profile) / 1000)} L`}>
        <View className="flex-row pb-4 pt-1">
          {Array.from({ length: Math.round(waterGoalMl(profile) / WATER_STEP_ML) }, (_, i) => {
            const full = i < Math.round(ml / WATER_STEP_ML);
            const next = i === Math.round(ml / WATER_STEP_ML);
            return (
              <Pressable
                key={i}
                onPress={() => addWater(date, full ? -WATER_STEP_ML : WATER_STEP_ML)}
                accessibilityLabel={L(full ? "Remove a glass" : "Add a glass")}
                className={`h-12 flex-1 items-center justify-center rounded-xl ${i > 0 ? "ml-1.5" : ""}`}
                style={{ backgroundColor: full ? "#DCE7F6" : COLORS.pill }}
              >
                <GlassWater size={20} strokeWidth={2} color={full ? COLORS.protein : COLORS.faint} />
                {next ? <View className="absolute bottom-1 h-1 w-1 rounded-full" style={{ backgroundColor: COLORS.protein }} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Section>
        <Section title={L("Exercise")} aside={burned ? L("{n} kcal burned", { n: num(burned) }) : undefined}>
          {date === todayKey() ? (
            <HealthCard
              added={exercises.find((x) => x.date === date && x.source === "health")?.kcal ?? null}
              onAdd={(kcal) => {
                const old = exercises.find((x) => x.date === date && x.source === "health");
                if (old) removeExercise(old.id);
                addExercise({ date, name: "Apple Health", minutes: 0, kcal, source: "health" });
              }}
            />
          ) : null}
          {exercises.filter((x) => x.date === date).map((x) => (
            <AView key={x.id} entering={ROW_IN} exiting={ROW_OUT} layout={ROW_MOVE} className="flex-row items-center border-b border-line py-2">
              <View className="flex-1">
                <Text className="font-bodymed text-base text-ink">{L(x.name)}</Text>
                <Text style={NUM} className="font-body text-sm text-muted">{x.source === "health" ? L("Active energy") : L("{min} min", { min: x.minutes })}</Text>
              </View>
              <Text style={NUM} className="font-display text-base text-ink">{num(x.kcal)}</Text>
              <Pressable onPress={() => removeExercise(x.id)} accessibilityLabel={L("Remove {name}", { name: L(x.name) })} className="ml-1 h-10 w-8 items-center justify-center">
                <Trash2 size={16} strokeWidth={1.75} color={COLORS.muted} />
              </Pressable>
            </AView>
          ))}
          <Pressable onPress={() => setExerciseOpen(true)} className="flex-row items-center py-3 active:opacity-60">
            <PlusIcon size={18} strokeWidth={2.25} color={COLORS.brand} />
            <Text className="ml-2 font-bodysemi text-base" style={{ color: COLORS.brand }}>{L("Add exercise")}</Text>
          </Pressable>
        </Section>
      <Text style={NUM} className="mt-4 px-2 font-body text-sm text-muted">
        {L(exercises.filter((x) => x.date === date).length === 1 ? "{n} foods and {m} workout logged on this day." : "{n} foods and {m} workouts logged on this day.", {
          n: dayEntries.length,
          m: exercises.filter((x) => x.date === date).length,
        })}
      </Text>
      <FormModal
        visible={editing !== null}
        title={editing ? L(editing.name) : L("Edit amount")}
        fields={[{
          key: "grams", label: L("New amount"), unit: "g", numeric: true, required: true,
          validate: (v) => /^\d+(?:[.,]\d)?$/.test(v) && parseNum(v) > 0,
        }]}
        initial={{ grams: String(editing?.grams ?? "").replace(".", ",") }}
        onClose={() => setEditing(null)}
        onSubmit={({ grams }) => { if (editing) updateGrams(editing, parseNum(grams)); }}
      />
      <FormModal
        visible={saveFor !== null}
        title={L("Save as a meal")}
        submitLabel={L("Save")}
        fields={[{ key: "name", label: L("Name"), placeholder: L("e.g. My usual breakfast"), required: true }]}
        initial={{ name: saveFor ? L(mealLabel(saveFor)) : "" }}
        onClose={() => setSaveFor(null)}
        onSubmit={({ name }) => {
          const list = dayEntries.filter((e) => e.meal === saveFor && e.food).map((e) => ({ food: e.food!, grams: e.grams }));
          saveMyMeal(name, list);
          showToast(L("Saved to My meals"));
        }}
      />
      <ShareCard
        ref={shareRef}
        d={{
          dateLabel: longDay(keyToDate(date)),
          eaten: totals.kcal,
          goal: budget,
          protein: totals.protein,
          carbs: totals.carbs,
          fat: totals.fat,
          waterL: ml / 1000,
          burned,
          streak: run,
        }}
      />
      <ExerciseSheet
        visible={exerciseOpen}
        weightKg={profile.weight}
        onClose={() => setExerciseOpen(false)}
        onSubmit={(e) => addExercise({ date, ...e })}
      />
    </Page>
  );
}

/** Yarım daire gösterge: altta açık, soldan sağa dolar. */
function Arc({ pct, size, over }: { pct: number; size: number; over: boolean }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  // 225°'den -45°'ye (270° yay)
  const pt = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from);
    const [x2, y2] = pt(to);
    const large = from - to > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };
  const p = Math.max(0, Math.min(100, pct));
  const end = 225 - (270 * p) / 100;
  return (
    <Svg width={size} height={size * 0.86}>
      <Path d={arc(225, -45)} stroke="rgba(255,255,255,0.25)" strokeWidth={stroke} strokeLinecap="round" fill="none" />
      {p > 0 ? <Path d={arc(225, end)} stroke={over ? "#F4B4A6" : "#FFFFFF"} strokeWidth={stroke} strokeLinecap="round" fill="none" /> : null}
    </Svg>
  );
}
