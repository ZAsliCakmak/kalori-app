import { useRouter } from "expo-router";
import { ArrowLeft, Bike, Check, Dumbbell, Rocket, Scale, TrendingDown, Turtle } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/kit";
import { Mascot, Mood } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { Wheel } from "@/components/Wheel";
import { dailyGoal, goalDelta, macroSplit, targetDate, tdee } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { ACTIVITIES, GOALS, Gender, Goal, PACES, Pace, Profile } from "@/lib/types";
import { AView, Fill } from "@/components/motion";
import { Easing, FadeInDown, FadeInLeft, FadeInRight } from "react-native-reanimated";
import { GoalsIntro, Hero, Meet, Reveal, TalkingFindik, TypedText, useTyped } from "@/components/Intro";
import { day, num, one } from "@/lib/format";
import { L, getLang } from "@/lib/i18n";


type StepKey =
  | "goal"
  | "name" | "gender" | "age" | "height" | "weight" | "target" | "pace"
  | "foodIntro" | "diet" | "avoid" | "waterHabit"
  | "activity";
const STEPS: { key: StepKey; section: number; q: string; mood?: Mood; multi?: boolean }[] = [
  { key: "goal", section: 0, q: "What is your main goal?" },
  { key: "name", section: 1, q: "What should I call you?" },
  { key: "gender", section: 1, q: "What is your sex?" },
  { key: "age", section: 1, q: "How old are you?" },
  { key: "height", section: 1, q: "How tall are you?" },
  { key: "weight", section: 1, q: "What is your current weight?" },
  { key: "target", section: 1, q: "What weight are you aiming for?" },
  { key: "pace", section: 1, q: "What pace feels right for you?" },
  { key: "foodIntro", section: 2, q: "" },
  { key: "diet", section: 2, q: "How do you prefer to eat?" },
  { key: "avoid", section: 2, q: "Is there anything you do not eat?", multi: true },
  { key: "waterHabit", section: 2, q: "Do you think you drink enough water?", mood: "water" },
  { key: "activity", section: 3, q: "What does a typical week look like?" },
];
const SECTIONS = ["Goal", "About you", "Eating", "Daily life"];

const CHOICES: Partial<Record<StepKey, string[]>> = {
  diet: ["Balanced", "Vegetarian", "Vegan", "High protein", "Low carb"],
  avoid: ["Red meat", "Dairy", "Gluten", "Seafood", "Nuts", "Eggs"],
  waterHabit: ["Yes", "No", "Not sure"],
};
const PACE_ICON = { yavas: Turtle, dengeli: Bike, hizli: Rocket };

const GENDERS: { value: Gender; label: string }[] = [
  { value: "kadin", label: "Female" },
  { value: "erkek", label: "Male" },
  { value: "diger", label: "Prefer not to say" },
];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));
/** Kilonun ondalık hanesi (0-9) ve tek ondalığa yuvarlama; kayan nokta hatalarına karşı. */
const tenths = (v: number) => Math.min(9, Math.round((v - Math.floor(v)) * 10));
const round1 = (v: number) => Math.round(v * 10) / 10;
/** Beslenme tipi seçeneğinin altında gösterilen makro dağılımı. */
const splitNote = (diet: string) => {
  const s = macroSplit(diet);
  return L("{p}% protein, {c}% carbs, {f}% fat", { p: Math.round(s.protein * 100), c: Math.round(s.carbs * 100), f: Math.round(s.fat * 100) });
};
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const AGES = range(14, 90);
const HEIGHTS = range(130, 220);
const KILOS = range(35, 200);
const TENTHS = range(0, 9);

const GOAL_ICON = { ver: TrendingDown, koru: Scale, al: Dumbbell };

/** Seçenek satırı: seçilince lacivert dolar; sağda yuvarlak (tek seçim) ya da kare (çoklu seçim) işaret. */
function Option({ title, note, active, multi, onPress, icon: Icon }: { title: string; note?: string; active: boolean; multi?: boolean; onPress: () => void; icon?: typeof Check }) {
  const fg = active ? COLORS.onButton : COLORS.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={multi ? { checked: active } : { selected: active }}
      className="mb-3 flex-row items-center rounded-2xl px-4 active:opacity-80"
      style={{ minHeight: note ? 76 : 64, backgroundColor: active ? COLORS.ink : COLORS.pill }}
    >
      {Icon ? (
        <View className="mr-4 h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: active ? "rgba(255,255,255,0.14)" : COLORS.card }}>
          <Icon size={22} strokeWidth={1.75} color={fg} />
        </View>
      ) : null}
      <View className="flex-1 py-3 pr-3">
        <Text className="font-bodysemi text-base" style={{ color: fg }}>{title}</Text>
        {note ? <Text className="mt-1 font-body text-sm" style={{ color: active ? "rgba(255,255,255,0.75)" : COLORS.muted }}>{note}</Text> : null}
      </View>
      <View
        className={`h-6 w-6 items-center justify-center ${multi ? "rounded-md" : "rounded-full"}`}
        style={{ backgroundColor: active ? COLORS.onButton : COLORS.card, borderWidth: active ? 0 : 2, borderColor: COLORS.faint }}
      >
        {active ? <Check size={14} strokeWidth={3} color={COLORS.ink} /> : null}
      </View>
    </Pressable>
  );
}

/** Soru balonu: Fındık solda; soru yazılırken (özel bir ruh hali yoksa) konuşur. */
function Ask({ q, mood }: { q: string; mood?: Mood }) {
  const n = useTyped(q);
  return (
    <View className="mb-6 mt-4 flex-row items-end">
      <View style={{ marginLeft: -14 }}>
        {mood ? <Mascot size={112} mood={mood} /> : <TalkingFindik size={112} talking={n < q.length} />}
      </View>
      <View className="mb-8 flex-1">
        <View className="rounded-3xl bg-pill px-5 py-4" style={{ borderBottomLeftRadius: 6 }}>
          <TypedText text={q} n={n} className="font-serif text-[24px] leading-8 text-ink" />
        </View>
      </View>
    </View>
  );
}

function bmiNote(bmi: number) {
  if (bmi < 18.5) return { tag: "Below range", tone: "#F6E3B5", text: "The range considered healthy is 18.5 to 24.9." };
  if (bmi < 25) return { tag: "Healthy range", tone: "#CFE9D6", text: "The range considered healthy is 18.5 to 24.9." };
  return { tag: "Above range", tone: "#F6E3B5", text: "The range considered healthy is 18.5 to 24.9." };
}

/** Bölüm arası: karşılamayla aynı düzen; ortada Fındık, kısa başlık, sağlık notu. */
function Interlude({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg px-6" style={{ paddingTop: insets.top }}>
      <View className="flex-1 items-center justify-center">
        <AView entering={FadeInDown.springify().damping(16).stiffness(140)}>
          <Mascot size={260} mood="calm" />
        </AView>
        <Text className="mt-4 text-center font-serif text-[32px] leading-10 text-ink">{L("Your goal is set")}</Text>
        <Text className="mt-3 text-center font-body text-base leading-6 text-muted">{L("Next, a few questions about how you eat.")}</Text>
      </View>
      <Text className="mb-4 text-center font-body text-xs text-muted">{L("General information, not medical advice.")}</Text>
      <View className="flex-row items-center" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Pressable onPress={onBack} accessibilityLabel={L("Back")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
          <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
        <View className="flex-1">
          <Button label={L("Continue")} onPress={onNext} />
        </View>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, saveProfile } = useStore();

  // Giriş ekranları: 0 açılış, 1 tanışma, 2 kovuk, 3 "önce hedeflerin", 4 sorular.
  // Hedeflerini yeniden düzenleyen kullanıcı doğrudan 3. ekrandan başlar.
  const [intro, setIntro] = useState(profile.onboarded ? 3 : 0);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState(profile.name);
  const [goal, setGoal] = useState<Goal>(profile.goal);
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [age, setAge] = useState(clamp(Math.round(profile.age), 14, 90));
  const [height, setHeight] = useState(clamp(Math.round(profile.height), 130, 220));
  const [weight, setWeight] = useState(clamp(profile.weight, 35, 200));
  const [target, setTarget] = useState(clamp(profile.targetWeight, 35, 200));
  const [activity, setActivity] = useState(profile.activity);
  const [pace, setPace] = useState<Pace>(profile.pace ?? "dengeli");
  const [picks, setPicks] = useState<Record<string, string[]>>({
    diet: [profile.diet ?? "Balanced"],
    avoid: profile.avoid ?? [],
    waterHabit: profile.waterHabit ? [profile.waterHabit] : [],
  });
  const pick = (key: string, value: string, multi?: boolean) =>
    setPicks((p) => {
      const cur = p[key] ?? [];
      return { ...p, [key]: multi ? (cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]) : [value] };
    });

  const draft: Profile = {
    ...profile, name: name.trim(), goal, gender, age, height, weight, targetWeight: target, activity, pace,
    diet: picks.diet[0], avoid: picks.avoid, waterHabit: picks.waterHabit[0],
  };
  const eta = targetDate(draft);
  const perWeek = (Math.abs(dailyGoal(draft) - tdee(draft)) * 7) / 7700;
  // Seçilen tempo 1.200 kcal güvenli alt sınırın altına düşüyorsa hedef 1.200'de durur
  const capped = tdee(draft) + goalDelta(draft) < dailyGoal(draft);
  const cur = STEPS[step];
  const last = step === STEPS.length - 1;
  const bmi = weight / (height / 100) ** 2;
  const diff = target - weight;

  const skip = (i: number) => STEPS[i].key === "pace" && goal === "koru";
  const next = () => {
    setDir(1);
    if (!last) return setStep(skip(step + 1) ? step + 2 : step + 1);
    saveProfile(draft);
    router.push("/plan");
  };
  const back = () => {
    setDir(-1);
    if (step > 0) setStep(skip(step - 1) ? step - 2 : step - 1);
    else setIntro(3);
  };

  const leave = router.canGoBack() ? () => router.back() : undefined;
  if (intro === 0) return <Hero onNext={() => setIntro(1)} onBack={leave} />;
  if (intro === 1) return <Meet onNext={() => setIntro(2)} />;
  if (intro === 2) return <Reveal onNext={() => setIntro(3)} onBack={() => setIntro(0)} />;
  if (intro === 3)
    return <GoalsIntro onNext={() => setIntro(4)} onBack={profile.onboarded ? () => (leave ? leave() : setIntro(4)) : () => setIntro(2)} />;
  if (cur.key === "foodIntro") return <Interlude onNext={next} onBack={back} />;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View className="flex-row items-center px-4 pt-2">
          <Pressable onPress={back} accessibilityLabel={L("Back")} className="h-12 w-12 items-center justify-center rounded-full active:opacity-60">
            <ArrowLeft size={22} strokeWidth={2} color={COLORS.ink} />
          </Pressable>
          <View className="mx-2 flex-1 flex-row" accessibilityLabel={L(SECTIONS[cur.section])}>
            {SECTIONS.map((_, sec) => {
              const idx = STEPS.map((x, i) => (x.section === sec ? i : -1)).filter((i) => i >= 0);
              const done = idx.filter((i) => i <= step).length / idx.length;
              return (
                <View key={sec} className={`h-1.5 flex-1 overflow-hidden rounded-full bg-pill ${sec > 0 ? "ml-1.5" : ""}`}>
                  <Fill pct={done * 100} color={COLORS.ink} height={6} />
                </View>
              );
            })}
          </View>
          <View className="w-12" />
        </View>

        <ScrollView
          contentContainerClassName="px-6 pb-8"
          keyboardShouldPersistTaps="handled"
          // Teker olan adımlarda sayfa kaymasın; parmak yalnızca tekeri çevirsin.
          scrollEnabled={!["age", "height", "weight", "target"].includes(cur.key)}
        >
          <AView key={step} entering={(dir > 0 ? FadeInRight : FadeInLeft).duration(260).easing(Easing.out(Easing.cubic))}>
          <Ask q={L(cur.q)} mood={cur.mood} />

          {cur.key === "goal"
            ? GOALS.map((g) => <Option key={g.value} icon={GOAL_ICON[g.value]} note={L(g.hint)} title={L(g.label)} active={goal === g.value} onPress={() => setGoal(g.value)} />)
            : null}

          {cur.key === "name" ? (
            <>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={L("Your name")}
                placeholderTextColor={COLORS.faint}
                autoCapitalize="words"
                returnKeyType="done"
                className="h-16 rounded-2xl bg-pill px-5 font-bodymed text-lg text-ink"
              />
              <Text className="mt-3 font-body text-sm text-muted">{L("You can leave this blank.")}</Text>
            </>
          ) : null}

          {cur.key === "gender" ? (
            <>
              {GENDERS.map((g) => (
                <Option key={g.value} title={L(g.label)} active={gender === g.value} onPress={() => setGender(g.value)} />
              ))}
              <Text className="mt-1 font-body text-sm text-muted">{L("Used to estimate your resting metabolism.")}</Text>
            </>
          ) : null}

          {cur.key === "age" ? (
            <View className="items-center">
              <Wheel values={AGES} index={Math.max(0, AGES.indexOf(age))} onChange={(i) => setAge(AGES[i])} />
            </View>
          ) : null}

          {cur.key === "height" ? (
            <View className="flex-row items-center justify-center">
              <Wheel values={HEIGHTS} index={Math.max(0, HEIGHTS.indexOf(height))} onChange={(i) => setHeight(HEIGHTS[i])} width={140} />
              <Text className="font-bodymed text-xl text-muted">cm</Text>
            </View>
          ) : null}

          {cur.key === "weight" || cur.key === "target" ? (
            <>
              <View className="flex-row items-center justify-center">
                <Wheel
                  key={cur.key + "k"}
                  values={KILOS}
                  index={Math.max(0, KILOS.indexOf(Math.floor(cur.key === "weight" ? weight : target)))}
                  onChange={(i) => (cur.key === "weight" ? setWeight : setTarget)((v) => round1(KILOS[i] + tenths(v) / 10))}
                  width={120}
                />
                <Text className="font-bodysemi text-[56px] text-ink" style={{ lineHeight: 64 }}>{getLang() === "tr" ? "," : "."}</Text>
                <Wheel
                  key={cur.key + "t"}
                  values={TENTHS}
                  index={tenths(cur.key === "weight" ? weight : target)}
                  onChange={(i) => (cur.key === "weight" ? setWeight : setTarget)((v) => round1(Math.floor(v) + TENTHS[i] / 10))}
                  width={64}
                />
                <Text className="ml-2 font-bodymed text-xl text-muted">kg</Text>
              </View>
              {cur.key === "weight" ? (
                <View className="mt-6 rounded-2xl border border-line px-5 py-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-bodymed text-base text-ink">
                      {L("Your BMI is")} <Text className="font-bodysemi">{one(bmi)}</Text>
                    </Text>
                    <View className="rounded-full px-3 py-1" style={{ backgroundColor: bmiNote(bmi).tone }}>
                      <Text className="font-bodysemi text-xs text-ink">{L(bmiNote(bmi).tag)}</Text>
                    </View>
                  </View>
                  <Text className="mt-2 font-body text-sm text-muted">{L(bmiNote(bmi).text)}</Text>
                </View>
              ) : (
                <View className="mt-6 rounded-2xl border border-line px-5 py-4">
                  <Text className="font-bodymed text-base text-ink">
                    {diff === 0
                      ? L("Same as your current weight.")
                      : L(diff < 0 ? "{kg} kg below your current weight." : "{kg} kg above your current weight.", { kg: one(Math.abs(diff)) })}
                  </Text>
                </View>
              )}
            </>
          ) : null}

          {CHOICES[cur.key]
            ? CHOICES[cur.key]!.map((c) => (
                <Option
                  key={c}
                  title={L(c)}
                  note={cur.key === "diet" ? splitNote(c) : undefined}
                  multi={cur.multi}
                  active={(picks[cur.key] ?? []).includes(c)}
                  onPress={() => pick(cur.key, c, cur.multi)}
                />
              ))
            : null}
          {cur.multi ? <Text className="mt-1 font-body text-sm text-muted">{L("Pick as many as you like, or skip.")}</Text> : null}
          {cur.key === "diet" || cur.key === "avoid" || cur.key === "waterHabit" ? (
            <Text className="mt-2 font-body text-sm text-muted">
              {L(
                cur.key === "diet"
                  ? "This sets how your daily calories split into protein, carbs and fat."
                  : cur.key === "avoid"
                    ? "These foods move to the bottom of the basics list."
                    : "If not, your daily water goal starts at 2 L instead of 2.5 L."
              )}
            </Text>
          ) : null}

          {cur.key === "pace" ? (
            <View className="mt-4">
              <View className="flex-row justify-between px-1">
                {PACES.map((x) => {
                  const Icon = PACE_ICON[x.value];
                  return <Icon key={x.value} size={28} strokeWidth={1.5} color={pace === x.value ? COLORS.ink : COLORS.faint} />;
                })}
              </View>
              <View className="mt-4 h-10 justify-center">
                <View className="h-2 rounded-full bg-pill" />
                <View className="absolute left-0 right-0">
                  <Fill pct={PACES.findIndex((x) => x.value === pace) * 50} color={COLORS.brand} height={8} />
                </View>
                <View className="absolute left-0 right-0 flex-row justify-between">
                  {PACES.map((x) => (
                    <Pressable key={x.value} onPress={() => setPace(x.value)} hitSlop={16} accessibilityRole="radio" accessibilityLabel={L(x.label)} accessibilityState={{ selected: pace === x.value }}>
                      <View
                        className="h-8 w-8 rounded-full"
                        style={{
                          backgroundColor: pace === x.value ? COLORS.ink : COLORS.card,
                          borderWidth: pace === x.value ? 0 : 2,
                          borderColor: COLORS.faint,
                        }}
                      />
                    </Pressable>
                  ))}
                </View>
              </View>
              <View className="mt-3 flex-row justify-between">
                {PACES.map((x, i) => (
                  <Text
                    key={x.value}
                    className={`w-24 text-sm ${pace === x.value ? "font-bodysemi text-ink" : "font-body text-muted"}`}
                    style={{ textAlign: i === 0 ? "left" : i === 1 ? "center" : "right" }}
                  >
                    {L(x.label)}
                  </Text>
                ))}
              </View>
              <View className="mt-10 rounded-2xl border border-line px-5 py-4">
                <Text className="font-bodymed text-base text-ink">
                  {L("About {kg} kg a week at {kcal} kcal a day.", { kg: one(perWeek), kcal: num(dailyGoal(draft)) })}
                </Text>
                <Text className="mt-2 font-body text-sm text-muted">
                  {capped
                    ? L("1,200 kcal is the lowest safe daily target, so this is the fastest pace for you.")
                    : eta
                      ? L("At this pace you would reach {kg} kg around {date}.", { kg: one(target), date: day(eta) })
                      : L("A slower pace is easier to keep up.")}
                </Text>
              </View>
            </View>
          ) : null}

          {cur.key === "activity"
            ? ACTIVITIES.map((a) => (
                <Option key={a.value} title={L(a.label)} note={L(a.hint)} active={activity === a.value} onPress={() => setActivity(a.value)} />
              ))
            : null}
          </AView>
        </ScrollView>

        <View className="flex-row items-center px-6 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <View className="flex-1">
            <Button label={L(last ? "Build my plan" : "Next")} onPress={next} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
