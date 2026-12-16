import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, NUM } from "@/components/kit";
import { Mascot } from "@/components/Mascot";
import { COLORS, Ring } from "@/components/ui";
import { bmr, dailyGoal, macroSplit, macroTargets, targetDate, tdee, waterGoalMl } from "@/lib/calc";
import { day, num, one } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useCountUp } from "@/components/motion";

import { L } from "@/lib/i18n";

const PER = 22; // bir aşamanın süresi (adım)
const DONE = PER * 3 + 6;

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, weights, logWeight } = useStore();

  const goal = dailyGoal(profile);
  const delta = goal - tdee(profile);
  const macros = macroTargets(goal, profile.diet);
  const split = macroSplit(profile.diet);
  const eta = targetDate(profile);

  const rows = [
    { label: L("Protein"), grams: macros.protein, pct: split.protein, color: COLORS.protein },
    { label: L("Carbs"), grams: macros.carbs, pct: split.carbs, color: COLORS.carbs },
    { label: L("Fat"), grams: macros.fat, pct: split.fat, color: COLORS.fat },
  ];

  const start = () => {
    const first = !profile.onboarded;
    // Onboarding'de girilen kilo ilk kilo kaydı olsun: ilerleme ve grafik ilk günden buradan başlar.
    // (logWeight profili de yazdığı için önce o çağrılır, ardından onboarded: true kaydedilir.)
    if (first && weights.length === 0) logWeight(profile.weight);
    if (first) saveProfile({ ...profile, onboarded: true });
    if (router.canDismiss()) router.dismissAll();
    if (first) router.replace("/");
  };

  const facts = [
    { label: L("Resting metabolism"), value: `${num(bmr(profile))} kcal` },
    {
      label: L(delta === 0 ? "Daily balance" : delta < 0 ? "Daily deficit" : "Daily surplus"),
      value: `${num(Math.abs(delta))} kcal`,
    },
    ...(eta ? [{ label: L("Estimated date for {kg} kg", { kg: one(profile.targetWeight) }), value: day(eta) }] : []),
    { label: L("Water goal"), value: `${one(waterGoalMl(profile) / 1000)} L` },
  ];

  // İlk kurulumda kısa bir "hazırlanıyor" ekranı; Profil'den açıldığında atlanır.
  const [tick, setTick] = useState(profile.onboarded ? DONE : 0);
  useEffect(() => {
    if (tick >= DONE) return;
    const t = setTimeout(() => setTick((n) => n + 1), 45);
    return () => clearTimeout(t);
  }, [tick]);

  const shownGoal = useCountUp(tick >= DONE ? goal : 0, 900);

  if (tick < DONE) {
    const stages = [
      { label: L("Reading your answers"), note: `${profile.height} cm, ${one(profile.weight)} kg` },
      { label: L("Working out your metabolism"), note: L("{kcal} kcal at rest", { kcal: num(bmr(profile)) }) },
      { label: L("Setting your daily target"), note: L("{kcal} kcal a day", { kcal: num(goal) }) },
    ];
    const total = Math.min(100, Math.round((tick / (PER * 3)) * 100));
    return (
      <View className="flex-1 bg-bg px-6" style={{ paddingTop: insets.top }}>
        <View className="flex-1 items-center justify-center">
          <Ring pct={total} size={256} stroke={8} color={COLORS.brand}>
            <Mascot size={164} clip="thinking" />
          </Ring>
          <Text className="mt-6 font-bodysemi text-ink" style={{ fontSize: 48, lineHeight: 56, fontVariant: ["tabular-nums"] }}>
            {L("{pct}%", { pct: total })}
          </Text>
          <Text className="mt-1 text-center font-serif text-[26px] leading-9 text-ink">{L("Putting your plan together")}</Text>
          <View className="mt-8 self-stretch">
            {stages.map((st, i) => {
              const pct = Math.max(0, Math.min(1, (tick - i * PER) / PER));
              const done = pct >= 1;
              const started = pct > 0;
              return (
                <View key={st.label} className="flex-row items-start py-2">
                  <View
                    className="mr-3 mt-0.5 h-6 w-6 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: done ? COLORS.brand : "transparent",
                      borderWidth: done ? 0 : 2,
                      borderColor: started ? COLORS.brand : COLORS.line,
                    }}
                  >
                    {done ? <Check size={14} strokeWidth={3} color={COLORS.onBrand} /> : null}
                  </View>
                  <View className="flex-1">
                    <Text className={`text-base ${started ? "font-bodymed text-ink" : "font-body text-faint"}`}>{st.label}</Text>
                    {started ? (
                      <Text style={NUM} className="font-body text-sm text-muted">
                        {st.note}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pb-8">
        <View style={{ marginLeft: -14 }} className="mt-6">
          {profile.onboarded ? <Mascot size={136} mood="happy" /> : <Mascot size={136} clip="celebrate" />}
        </View>
        <Text className="mt-2 font-serif text-[30px] leading-10 text-ink">
          {profile.onboarded ? L("Your daily plan") : profile.name ? L("Your plan is ready, {name}.", { name: profile.name }) : L("Your plan is ready.")}
        </Text>

        <Text className="mt-8 font-bodysemi text-ink" style={{ fontSize: 56, lineHeight: 64, fontVariant: ["tabular-nums"] }}>
          {num(shownGoal)}
          <Text className="font-bodymed text-xl text-muted"> {L("kcal a day")}</Text>
        </Text>

        <View className="mt-6 h-2 flex-row overflow-hidden rounded-full">
          {rows.map((r, i) => (
            <View key={r.label} style={{ flex: r.pct, backgroundColor: r.color, marginRight: i < rows.length - 1 ? 3 : 0 }} />
          ))}
        </View>
        <View className="mt-4 flex-row">
          {rows.map((r) => (
            <View key={r.label} className="flex-1">
              <Text style={NUM} className="font-bodysemi text-xl text-ink">
                {r.grams}
                <Text className="font-body text-sm text-muted"> g</Text>
              </Text>
              <Text className="mt-1 font-body text-sm text-muted">
                {L("{label}, {pct}%", { label: r.label, pct: Math.round(r.pct * 100) })}
              </Text>
            </View>
          ))}
        </View>

        {/* Hesabın ayrıntıları tek bir grup listesinde */}
        <View className="mt-10 rounded-group bg-surface px-4">
          {facts.map((f, i) => (
            <View key={f.label} className={`flex-row items-center justify-between ${i > 0 ? "border-t border-line" : ""}`} style={{ minHeight: 56 }}>
              <Text className="flex-1 pr-3 font-bodymed text-base text-ink">{f.label}</Text>
              <Text style={NUM} className="font-bodysemi text-base text-ink">{f.value}</Text>
            </View>
          ))}
        </View>

        <Text className="mt-3 font-body text-sm text-muted">
          {L("Calculated with the Mifflin-St Jeor equation. General information, not medical advice.")}
        </Text>
      </ScrollView>

      <View className="px-6 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Button label={L(profile.onboarded ? "Done" : "Start tracking")} onPress={start} />
      </View>
    </View>
  );
}
