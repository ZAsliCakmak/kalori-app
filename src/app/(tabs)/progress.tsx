import { CalendarCheck, Flag, Flame, Plus } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { BarChart, LineChart } from "@/components/charts";
import { CARD_SHADOW, MACROS, MacroTable, Page, Section, Segmented } from "@/components/doc";
import { FormModal } from "@/components/FormModal";
import { NUM } from "@/components/kit";
import { Fill } from "@/components/motion";
import { COLORS } from "@/components/ui";
import { keyToDate, macroSplit, lastDays, macroTargets, parseNum, streak, targetDate, todayKey } from "@/lib/calc";
import { day, num, one, weekday } from "@/lib/format";
import { L, getLang, locale } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { BADGE_ICONS, Badge, Badges, BodyMeasurements, OtherNutrients, PhotoSheet, WeeklySummary } from "@/components/ProgressExtras";
import { ProgressPhoto, addPhoto, fromDots, loadPhotos, removePhoto, setPhotoDate, toDots } from "@/lib/photos";
import { waterGoalMl } from "@/lib/calc";

const wd = (k: string) => weekday(keyToDate(k));

type Range = 7 | 30 | 90;

export default function ProgressScreen() {
  const { entries, weights, profile, goalKcal, logWeight, measurements, addMeasurement, water } = useStore();
  const [range, setRange] = useState<Range>(7);
  const [weightOpen, setWeightOpen] = useState(false);
  const [measureOpen, setMeasureOpen] = useState(false);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [viewing, setViewing] = useState<ProgressPhoto | null>(null);
  const [dateFor, setDateFor] = useState<ProgressPhoto | null>(null);
  useEffect(() => {
    loadPhotos().then(setPhotos);
  }, []);

  const days = useMemo(() => lastDays(range), [range]);
  const byDay = useMemo(() => {
    const map: Record<string, { kcal: number; protein: number; carbs: number; fat: number }> = {};
    for (const e of entries) {
      const d = (map[e.date] ??= { kcal: 0, protein: 0, carbs: 0, fat: 0 });
      d.kcal += e.kcal;
      d.protein += e.protein;
      d.carbs += e.carbs;
      d.fat += e.fat;
    }
    return map;
  }, [entries]);

  // Kalori grafiği: 7 ve 30 günde günlük, 90 günde haftalık ortalama
  const bars = useMemo(() => {
    if (range !== 90) {
      return days.map((k) => ({ label: range === 7 ? wd(k) : day(keyToDate(k)), value: byDay[k]?.kcal ?? 0 }));
    }
    const out: { label: string; value: number }[] = [];
    for (let i = 0; i < days.length; i += 7) {
      const chunk = days.slice(i, i + 7).filter((k) => byDay[k]);
      const avg = chunk.length ? chunk.reduce((s, k) => s + byDay[k].kcal, 0) / chunk.length : 0;
      // Sadece ayın ilk haftasının altına ay adı yazılır; tarihler üst üste binmez
      const month = keyToDate(days[i]).toLocaleDateString(locale(), { month: "short" });
      const prev = i ? keyToDate(days[i - 7]).toLocaleDateString(locale(), { month: "short" }) : "";
      out.push({ label: month !== prev ? month : "", value: avg });
    }
    return out;
  }, [days, byDay, range, getLang()]);

  const loggedDays = days.filter((k) => byDay[k]);
  const avgKcal = loggedDays.length ? loggedDays.reduce((s, k) => s + byDay[k].kcal, 0) / loggedDays.length : 0;
  const under = loggedDays.filter((k) => byDay[k].kcal <= goalKcal).length;
  const over = loggedDays.length - under;

  const avg = (key: "protein" | "carbs" | "fat") =>
    loggedDays.length ? loggedDays.reduce((s, k) => s + byDay[k][key], 0) / loggedDays.length : 0;
  const macroAvg = { protein: avg("protein"), carbs: avg("carbs"), fat: avg("fat") };
  const macroKcal = macroAvg.protein * 4 + macroAvg.carbs * 4 + macroAvg.fat * 9;
  const split = macroSplit(profile.diet);
  const share = {
    protein: macroKcal ? (macroAvg.protein * 4) / macroKcal : split.protein,
    carbs: macroKcal ? (macroAvg.carbs * 4) / macroKcal : split.carbs,
    fat: macroKcal ? (macroAvg.fat * 9) / macroKcal : split.fat,
  };
  const targets = macroTargets(goalKcal, profile.diet);

  // Kilo: başlangıç ilk kayıt (yoksa profildeki kilo), hedefe ne kadar yaklaşıldı
  const rangeWeights = weights.filter((w) => w.date >= days[0]);
  const points = (rangeWeights.length ? rangeWeights : weights.slice(-1)).map((w) => ({ label: day(keyToDate(w.date)), value: w.kg }));
  const start = weights[0]?.kg ?? profile.weight;
  const span = start - profile.targetWeight;
  const done = span ? Math.max(0, Math.min(1, (start - profile.weight) / span)) : 1;
  const eta = targetDate(profile);

  const week = lastDays(7);
  const weekLogged = week.filter((k) => byDay[k]).length;
  const run = streak(entries);

  // Haftan: son 7 gün
  const weekDays = week.filter((k) => byDay[k]);
  const weekAvg = weekDays.length ? weekDays.reduce((s, k) => s + byDay[k].kcal, 0) / weekDays.length : 0;
  const weekMacro = (key: "protein" | "carbs" | "fat") => (weekDays.length ? weekDays.reduce((s, k) => s + byDay[k][key], 0) / weekDays.length : 0);
  const low = (["protein", "carbs", "fat"] as const)
    .map((k) => ({ k, avg: weekMacro(k), target: targets[k], ratio: weekMacro(k) / Math.max(1, targets[k]) }))
    .sort((a, b) => a.ratio - b.ratio)[0];
  const weekStats = {
    logged: weekDays.length,
    onTarget: weekDays.filter((k) => byDay[k].kcal <= goalKcal).length,
    avgKcal: weekAvg,
    goalKcal,
    lowMacro: weekDays.length >= 3 && low.ratio < 0.8 ? { name: L(low.k === "protein" ? "Protein" : low.k === "carbs" ? "Carbs" : "Fat"), avg: low.avg, target: low.target } : undefined,
  };

  // Lif, şeker, sodyum: seçili aralıkta, değeri bilinen besinlerden, kayıtlı gün başına ortalama
  const extra = useMemo(() => {
    const set = new Set(days);
    let fiber = 0, sugar = 0, sodium = 0, known = 0;
    for (const e of entries) {
      if (!set.has(e.date) || !e.food) continue;
      if (e.food.fiber !== undefined || e.food.sugar !== undefined || e.food.sodium !== undefined) known++;
      const k = e.grams / 100;
      fiber += (e.food.fiber ?? 0) * k;
      sugar += (e.food.sugar ?? 0) * k;
      sodium += (e.food.sodium ?? 0) * k;
    }
    const d = Math.max(1, loggedDays.length);
    return { fiber: fiber / d, sugar: sugar / d, sodium: sodium / d, known };
  }, [entries, days, loggedDays.length]);

  // Rozetler
  const allDays = [...new Set(entries.map((e) => e.date))].sort();
  let best = 0, cur = 0;
  for (let i = 0; i < allDays.length; i++) {
    cur = i && keyToDate(allDays[i]).getTime() - keyToDate(allDays[i - 1]).getTime() <= 86400000 * 1.5 ? cur + 1 : 1;
    best = Math.max(best, cur);
  }
  const waterDays = Object.values(water).filter((ml) => ml >= waterGoalMl(profile)).length;
  const lost = (weights[0]?.kg ?? profile.weight) - profile.weight;
  const badges: Badge[] = [
    { key: "first", label: L("First log"), done: entries.length > 0, Icon: BADGE_ICONS.Star, hint: L("Log any food") },
    { key: "s3", label: L("3-day streak"), done: best >= 3, Icon: BADGE_ICONS.Flame, hint: L("Log 3 days in a row") },
    { key: "s7", label: L("7-day streak"), done: best >= 7, Icon: BADGE_ICONS.Flame, hint: L("Log 7 days in a row") },
    { key: "s30", label: L("30-day streak"), done: best >= 30, Icon: BADGE_ICONS.Trophy, hint: L("Log 30 days in a row") },
    { key: "photo", label: L("Photo logger"), done: entries.some((e) => e.ai), Icon: BADGE_ICONS.Camera, hint: L("Log a meal from a photo") },
    { key: "water", label: L("Well watered"), done: waterDays >= 7, Icon: BADGE_ICONS.Droplet, hint: L("Reach your water goal on 7 days") },
    { key: "kg", label: L("First kilo"), done: profile.goal === "ver" && lost >= 1, Icon: BADGE_ICONS.Scale, hint: L("Lose your first kilo") },
    { key: "hundred", label: L("100 foods"), done: entries.length >= 100, Icon: BADGE_ICONS.Sparkles, hint: L("Log 100 foods") },
  ];

  return (
    <Page title={L("Progress")}>
      {/* Seri ve bu hafta */}
      <View className="mt-5 flex-row">
        <View className="flex-1 items-center rounded-[28px] bg-card px-4 py-5" style={CARD_SHADOW}>
          <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: "#F6E9D6" }}>
            <Flame size={32} strokeWidth={2} color={COLORS.carbs} fill={run > 0 ? "#F6C66B" : "transparent"} />
          </View>
          <Text style={NUM} className="mt-3 font-display text-3xl text-ink">{run}</Text>
          <Text className="font-bodymed text-sm text-muted">{L("Day streak")}</Text>
        </View>
        <View className="ml-3 flex-1 items-center rounded-[28px] bg-card px-4 py-5" style={CARD_SHADOW}>
          <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: COLORS.brandSoft }}>
            <CalendarCheck size={30} strokeWidth={2} color={COLORS.brand} />
          </View>
          <Text style={NUM} className="mt-3 font-display text-3xl text-ink">
            {weekLogged}
            <Text className="font-bodymed text-base text-muted"> / 7</Text>
          </Text>
          <Text className="font-bodymed text-sm text-muted">{L("Logged this week")}</Text>
        </View>
      </View>

      <WeeklySummary s={weekStats} />

      {/* Şu anki kilo: Ana sayfadaki yeşil özet kartıyla aynı dil */}
      <View className="mt-4 rounded-[28px] px-5 pb-5 pt-5" style={{ backgroundColor: COLORS.brand, ...CARD_SHADOW }}>
        <View className="flex-row items-start">
          <View className="flex-1">
            <Text className="font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{L("Current weight")}</Text>
            <Text style={[NUM, { color: "#FFFFFF", fontSize: 40, lineHeight: 46 }]} className="font-display">{one(profile.weight)} kg</Text>
          </View>
          <Pressable onPress={() => setWeightOpen(true)} accessibilityRole="button" className="flex-row items-center rounded-full bg-card px-3 py-2 active:opacity-80">
            <Plus size={16} strokeWidth={2.25} color={COLORS.ink} />
            <Text className="ml-1 font-bodysemi text-sm text-ink">{L("Log weight")}</Text>
          </Pressable>
        </View>
        <View className="mt-4 h-2 overflow-hidden rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.25)" }}>
          <Fill pct={done * 100} color="#FFFFFF" height={8} />
        </View>
        <View className="mt-3 flex-row justify-between">
          <Text style={[NUM, { color: "rgba(255,255,255,0.8)" }]} className="font-body text-sm">
            {L("Start")}: <Text className="font-display" style={{ color: "#FFFFFF" }}>{one(start)} kg</Text>
          </Text>
          <Text style={[NUM, { color: "rgba(255,255,255,0.8)" }]} className="font-body text-sm">
            {L("Goal")}: <Text className="font-display" style={{ color: "#FFFFFF" }}>{one(profile.targetWeight)} kg</Text>
          </Text>
        </View>
        <View className="mt-4 rounded-2xl bg-card px-4 py-3">
          <Text className="font-body text-sm text-muted">
            {eta ? (
              <>
                {L("At this pace you reach your goal around")} <Text className="font-display text-ink">{day(eta)}</Text>.
              </>
            ) : (
              L("Keep logging your weight to follow the trend.")
            )}
          </Text>
        </View>
      </View>

      {/* Kilo grafiği */}
      <Section
        title={L("Weight progress")}
        right={
          <View className="flex-row items-center rounded-full bg-pill px-3 py-1.5">
            <Flag size={14} strokeWidth={2} color={COLORS.ink} />
            <Text style={NUM} className="ml-1.5 font-display text-sm text-ink">{L("{pct}% of goal", { pct: Math.round(done * 100) })}</Text>
          </View>
        }
      >
        <View className="pt-2">
          {points.length > 0 ? (
            <LineChart points={points} target={profile.targetWeight} />
          ) : (
            <Text className="py-2 font-body text-sm text-muted">{L("Log your weight to see the chart.")}</Text>
          )}
        </View>
        <Segmented
          onCard
          className="mb-3 mt-4"
          options={[
            { value: 7 as Range, label: L("Week") },
            { value: 30 as Range, label: L("Month") },
            { value: 90 as Range, label: L("3 months") },
          ]}
          value={range}
          onChange={setRange}
        />
      </Section>

      {/* Kalori */}
      <Section title={L(range === 90 ? "Weekly average calories" : "Daily average calories")}>
        <Text style={NUM} className="font-display text-3xl text-ink">
          {num(avgKcal)}
          <Text className="font-bodymed text-base text-muted"> / {num(goalKcal)} kcal</Text>
        </Text>
        <View className="pt-4">
          {loggedDays.length ? (
            <BarChart data={bars} goal={goalKcal} />
          ) : (
            <Text className="py-4 text-center font-body text-sm text-muted">{L("This fills in as you log food.")}</Text>
          )}
        </View>
        <Text className="mb-3 mt-3 font-body text-sm text-muted">
          {L(under === 1 ? "Within the {goal} kcal target on {u} day, above it on {o}." : "Within the {goal} kcal target on {u} days, above it on {o}.", { goal: num(goalKcal), u: under, o: over })}
        </Text>
      </Section>

      {/* Makrolar */}
      <Section title={L("Average macros")}>
        <View className="mt-2 h-2 flex-row overflow-hidden rounded-full bg-pill">
          {MACROS.map((m, i) => (
            <View key={m.key} style={{ flex: share[m.key], backgroundColor: m.color, marginRight: i < 2 ? 3 : 0 }} />
          ))}
        </View>
        <MacroTable values={macroAvg} targets={targets} />
        {extra.known ? <OtherNutrients fiber={extra.fiber} sugar={extra.sugar} sodium={extra.sodium} /> : null}
      </Section>

      <BodyMeasurements
        list={measurements}
        photos={photos}
        onAdd={() => setMeasureOpen(true)}
        onAddPhoto={() =>
          Alert.alert(L("Add photo"), undefined, [
            { text: L("Take a photo"), onPress: async () => { const l = await addPhoto("camera"); if (l) setPhotos(l); } },
            { text: L("Choose from library"), onPress: async () => { const l = await addPhoto("library"); if (l) setPhotos(l); } },
            { text: L("Cancel"), style: "cancel" },
          ])
        }
        onPhotoPress={(uri) => setViewing(photos.find((p) => p.uri === uri) ?? null)}
      />

      <Badges list={badges} />

      <FormModal
        visible={measureOpen}
        title={L("Body measurements")}
        submitLabel={L("Save")}
        fields={[
          { key: "date", label: L("Date"), placeholder: "15.12.2026", required: true, validate: (t: string) => !!fromDots(t) },
          ...(["waist", "hip", "chest"] as const).map((k) => ({
          key: k,
          label: L(k === "waist" ? "Waist" : k === "hip" ? "Hips" : "Chest"),
          unit: "cm",
          numeric: true,
          validate: (t: string) => !t || (parseNum(t) >= 30 && parseNum(t) <= 250),
          })),
        ]}
        initial={{ date: toDots(todayKey()), ...Object.fromEntries((["waist", "hip", "chest"] as const).map((k) => [k, measurements.length && measurements[measurements.length - 1][k] ? one(measurements[measurements.length - 1][k] as number) : ""])) }}
        onClose={() => setMeasureOpen(false)}
        onSubmit={(v) => {
          const m: any = { date: fromDots(v.date) ?? todayKey() };
          for (const k of ["waist", "hip", "chest"]) if (v[k]) m[k] = parseNum(v[k]);
          if (Object.keys(m).length > 1) addMeasurement(m);
        }}
      />
      <PhotoSheet
        photo={viewing}
        onClose={() => setViewing(null)}
        onEditDate={() => {
          setDateFor(viewing);
          setViewing(null);
        }}
        onDelete={() =>
          Alert.alert(L("Delete this photo?"), undefined, [
            { text: L("Cancel"), style: "cancel" },
            {
              text: L("Delete"),
              style: "destructive",
              onPress: async () => {
                if (viewing) setPhotos(await removePhoto(viewing.uri));
                setViewing(null);
              },
            },
          ])
        }
      />
      <FormModal
        visible={dateFor !== null}
        title={L("Photo date")}
        fields={[{ key: "date", label: L("Date"), placeholder: "15.12.2026", required: true, validate: (t) => !!fromDots(t) }]}
        initial={{ date: dateFor ? toDots(dateFor.date) : "" }}
        onClose={() => setDateFor(null)}
        onSubmit={async ({ date }) => {
          const key = fromDots(date);
          if (dateFor && key) setPhotos(await setPhotoDate(dateFor.uri, key));
        }}
      />
      <FormModal
        visible={weightOpen}
        title={L("Today's weight")}
        fields={[{ key: "kg", label: L("Weight"), unit: "kg", numeric: true, required: true }]}
        initial={{ kg: one(profile.weight) }}
        onClose={() => setWeightOpen(false)}
        onSubmit={(v) => {
          const kg = parseNum(v.kg);
          if (kg >= 30 && kg <= 300) logWeight(kg);
        }}
      />
    </Page>
  );
}
