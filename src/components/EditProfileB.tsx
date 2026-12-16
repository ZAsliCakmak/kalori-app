import { useRouter } from "expo-router";
import { ArrowLeft, Bike, Check, Mars, Minus, Plus, Rocket, Turtle, UserRound, Venus, type LucideIcon } from "lucide-react-native";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CARD_SHADOW, GroupLabel } from "./doc";
import { GoalHero } from "./EditParts";
import { Ico } from "./Ico";
import { NUM } from "./kit";
import { COLORS } from "./ui";
import { dailyGoal, tdee } from "../lib/calc";
import { num, one } from "../lib/format";
import { L } from "../lib/i18n";
import { ACTIVITIES, GOALS, Gender, PACES, Pace } from "../lib/types";
import { showToast } from "../lib/toast";
import { useProfileDraft } from "../lib/useProfileDraft";
import { selectHaptic } from "../lib/haptics";

const GENDERS: { value: Gender; label: string; Icon: LucideIcon }[] = [
  { value: "kadin", label: "Female", Icon: Venus },
  { value: "erkek", label: "Male", Icon: Mars },
  { value: "diger", label: "Prefer not to say", Icon: UserRound },
];
const PACE_ICON: Record<Pace, LucideIcon> = { yavas: Turtle, dengeli: Bike, hizli: Rocket };
const DIETS = ["Balanced", "Vegetarian", "Vegan", "High protein", "Low carb"];
const AVOID = ["Red meat", "Dairy", "Gluten", "Seafood", "Nuts", "Eggs"];
const WATER = ["Yes", "No", "Not sure"];

/** Seçilebilir kart: ikon üstte, ad altta. */
function Tile({ on, onPress, icon, label, sub }: { on: boolean; onPress: () => void; icon: React.ReactNode; label: string; sub?: string }) {
  return (
    <Pressable
      onPress={() => {
        if (!on) selectHaptic();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      className="flex-1 items-center rounded-2xl px-1 py-3 active:opacity-70"
      style={{ backgroundColor: on ? COLORS.brandSoft : COLORS.pill, borderWidth: 1.5, borderColor: on ? COLORS.brand : "transparent" }}
    >
      {icon}
      <Text numberOfLines={2} className={`mt-1.5 text-center text-[13px] leading-4 ${on ? "font-bodysemi" : "font-bodymed"}`} style={{ color: on ? COLORS.brand : COLORS.ink }}>{label}</Text>
      {sub ? <Text style={NUM} className="mt-0.5 font-body text-[11px] text-muted">{sub}</Text> : null}
    </Pressable>
  );
}

/** Sayı kutusu: başlık, büyük değer, altında −/+. Değere dokununca klavyeyle de yazılabilir. */
function NumTile({ label, value, unit, step, decimals, onChange, invalid }: { label: string; value: number; unit?: string; step: number; decimals?: boolean; onChange: (v: number) => void; invalid?: boolean }) {
  const r = (v: number) => Math.round(v * 10) / 10;
  return (
    <View className="flex-1 rounded-2xl bg-pill px-3 py-3">
      <Text className="font-body text-sm text-muted">{label}</Text>
      <View className="flex-row items-end">
        <TextInput
          value={decimals ? one(value) : String(value)}
          onChangeText={(t) => {
            const n = parseFloat(t.replace(",", "."));
            if (Number.isFinite(n)) onChange(r(n));
          }}
          keyboardType="decimal-pad"
          selectTextOnFocus
          className="h-10 min-w-[40px] font-display text-[26px]"
          style={[NUM, { color: invalid ? COLORS.fat : COLORS.ink }]}
        />
        {unit ? <Text className="mb-2 ml-1 font-body text-sm text-muted">{unit}</Text> : null}
      </View>
      <View className="mt-1 flex-row">
        <Pressable onPress={() => onChange(r(value - step))} className="mr-2 h-9 flex-1 items-center justify-center rounded-full bg-card active:opacity-60" accessibilityLabel={L("Less")}>
          <Minus size={16} strokeWidth={2.25} color={COLORS.ink} />
        </Pressable>
        <Pressable onPress={() => onChange(r(value + step))} className="h-9 flex-1 items-center justify-center rounded-full bg-card active:opacity-60" accessibilityLabel={L("More")}>
          <Plus size={16} strokeWidth={2.25} color={COLORS.ink} />
        </Pressable>
      </View>
    </View>
  );
}

function Chips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (o: string) => void }) {
  return (
    <View className="flex-row flex-wrap">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <Pressable key={o} onPress={() => { selectHaptic(); onToggle(o); }} className={`mb-2 mr-2 h-9 flex-row items-center rounded-full px-3.5 active:opacity-70 ${on ? "bg-solid" : "bg-pill"}`}>
            {on ? <Check size={13} strokeWidth={3} color={COLORS.onButton} style={{ marginRight: 4 }} /> : null}
            <Text className={`text-sm ${on ? "font-bodysemi" : "font-bodymed text-ink"}`} style={on ? { color: COLORS.onButton } : undefined}>{L(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const CARD = "rounded-[28px] bg-card p-4";

/** Tasarım B: kutular ve ikonlu kartlar; her şey ekranda, dokunarak değişir. */
export function EditProfileB() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { d, set, goal, before, maintain, macros, save, changed, valid, bad } = useProfileDraft();
  const perWeek = (p: Pace) => {
    const x = { ...d, pace: p };
    return ((Math.abs(dailyGoal(x) - tdee(x)) * 7) / 7700).toFixed(1).replace(".", ",");
  };

  return (
    <View className="flex-1 bg-pill" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center px-4 pb-1 pt-2">
        <Pressable onPress={() => router.back()} accessibilityLabel={L("Back")} className="h-10 w-10 items-center justify-center rounded-full bg-card active:opacity-70">
          <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
        <Text className="ml-3 font-display text-xl text-ink">{L("Goals and details")}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <GoalHero goal={goal} before={before} maintain={maintain} macros={macros} />

        <GroupLabel>{L("Goal")}</GroupLabel>
        <View className={CARD} style={CARD_SHADOW}>
          <View className="flex-row" style={{ gap: 8 }}>
            {GOALS.map((g) => (
              <Tile key={g.value} on={d.goal === g.value} onPress={() => set("goal", g.value)} icon={<Ico name={g.icon} size={22} color={d.goal === g.value ? COLORS.brand : COLORS.ink} />} label={L(g.label)} />
            ))}
          </View>
          {d.goal !== "koru" ? (
            <>
              <Text className="mb-2 mt-4 font-bodysemi text-sm text-muted">{L("Pace")}</Text>
              <View className="flex-row" style={{ gap: 8 }}>
                {PACES.map((p) => {
                  const Icon = PACE_ICON[p.value];
                  const on = d.pace === p.value;
                  return <Tile key={p.value} on={on} onPress={() => set("pace", p.value)} icon={<Icon size={22} strokeWidth={2} color={on ? COLORS.brand : COLORS.ink} />} label={L(p.label)} sub={L("{kg} kg/week", { kg: perWeek(p.value) })} />;
                })}
              </View>
            </>
          ) : null}
        </View>

        <GroupLabel>{L("About you")}</GroupLabel>
        <View className={CARD} style={CARD_SHADOW}>
          <View className="mb-3 h-12 flex-row items-center rounded-2xl bg-pill px-4">
            <Text className="font-body text-sm text-muted">{L("Name")}</Text>
            <TextInput value={d.name} onChangeText={(t) => set("name", t)} placeholder={L("Your name")} placeholderTextColor={COLORS.faint} className="ml-3 h-12 flex-1 font-bodymed text-base text-ink" />
          </View>
          <View className="flex-row" style={{ gap: 8 }}>
            {GENDERS.map((g) => (
              <Tile key={g.value} on={d.gender === g.value} onPress={() => set("gender", g.value)} icon={null} label={L(g.label)} />
            ))}
          </View>
          <View className="mt-2 flex-row" style={{ gap: 8 }}>
            <NumTile label={L("Age")} value={d.age} step={1} onChange={(v) => set("age", v)} invalid={bad.age} />
            <NumTile label={L("Height")} value={d.height} unit="cm" step={1} onChange={(v) => set("height", v)} invalid={bad.height} />
          </View>
          <View className="mt-2 flex-row" style={{ gap: 8 }}>
            <NumTile label={L("Current weight")} value={d.weight} unit="kg" step={0.1} decimals onChange={(v) => set("weight", v)} invalid={bad.weight} />
            <NumTile label={L("Goal weight")} value={d.targetWeight} unit="kg" step={0.1} decimals onChange={(v) => set("targetWeight", v)} invalid={bad.targetWeight} />
          </View>
        </View>

        <GroupLabel>{L("Activity")}</GroupLabel>
        <View className={CARD} style={CARD_SHADOW}>
          <View className="flex-row" style={{ gap: 6 }}>
            {ACTIVITIES.map((a) => (
              <Tile key={a.value} on={d.activity === a.value} onPress={() => set("activity", a.value)} icon={<Ico name={a.icon} size={22} color={d.activity === a.value ? COLORS.brand : COLORS.ink} />} label={L(a.label)} />
            ))}
          </View>
          <Text className="mt-3 text-center font-body text-sm text-muted">{L(ACTIVITIES.find((a) => a.value === d.activity)?.hint ?? "")}</Text>
        </View>

        <GroupLabel>{L("Eating")}</GroupLabel>
        <View className={CARD} style={CARD_SHADOW}>
          <Text className="mb-2 font-bodysemi text-sm text-muted">{L("Eating style")}</Text>
          <Chips options={DIETS} selected={[d.diet ?? "Balanced"]} onToggle={(o) => set("diet", o)} />
          <Text className="mb-2 mt-2 font-bodysemi text-sm text-muted">{L("Foods you skip")}</Text>
          <Chips options={AVOID} selected={d.avoid ?? []} onToggle={(o) => set("avoid", (d.avoid ?? []).includes(o) ? (d.avoid ?? []).filter((x) => x !== o) : [...(d.avoid ?? []), o])} />
          <Text className="mb-2 mt-2 font-bodysemi text-sm text-muted">{L("Enough water")}</Text>
          <Chips options={WATER} selected={[d.waterHabit ?? "Yes"]} onToggle={(o) => set("waterHabit", o)} />
        </View>
      </ScrollView>

      {changed ? (
        <View className="absolute bottom-0 left-0 right-0 border-t border-line bg-card px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <Pressable
            disabled={!valid}
            onPress={() => {
              if (save()) {
                showToast(L("Saved"));
                router.back();
              }
            }}
            className="h-14 items-center justify-center rounded-2xl active:opacity-80"
            style={{ backgroundColor: valid ? COLORS.button : COLORS.disabled }}
          >
            <Text className="font-bodysemi text-base" style={{ color: valid ? COLORS.onButton : COLORS.muted }}>{L(valid ? "Save changes" : "Check the values in red")}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
