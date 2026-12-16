import {
  Activity,
  Bike,
  Dumbbell,
  Flower2,
  Footprints,
  Goal,
  Music,
  PencilLine,
  PersonStanding,
  Trophy,
  Waves,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Segmented } from "./doc";
import { COLORS } from "./ui";
import { parseNum } from "../lib/calc";
import { EXERCISES, INTENSITIES, INTENSITY_HINTS, Intensity, exerciseKcal } from "../lib/exercises";
import { num, one } from "../lib/format";
import { L } from "../lib/i18n";
import { selectHaptic } from "../lib/haptics";

const ICONS: Record<string, LucideIcon> = {
  walk: Footprints,
  run: Activity,
  bike: Bike,
  swim: Waves,
  gym: Dumbbell,
  yoga: Flower2,
  pilates: PersonStanding,
  rope: Zap,
  dance: Music,
  football: Goal,
  basketball: Trophy,
  other: PencilLine,
};

const QUICK = [15, 30, 45, 60];

/** Etiketli giriş satırı. Bileşenin dışında tanımlı ki yazarken klavye kapanmasın. */
function Row({ label, children, unit }: { label: string; children: React.ReactNode; unit?: string }) {
  return (
    <View className="mb-3 h-14 flex-row items-center rounded-tile bg-pill px-5">
      <Text className="w-28 font-body text-sm text-muted">{label}</Text>
      {children}
      {unit ? <Text className="font-body text-sm text-muted">{unit}</Text> : null}
    </View>
  );
}

export type ExerciseInput = { name: string; minutes: number; kcal: number };

/**
 * Egzersiz ekleme penceresi: listeden seçilir, yoğunluk ve süre girilir, kalori kişinin kilosuna göre hesaplanır.
 * Listede olmayan egzersiz için "Diğer" ile ad ve kalori elle yazılır.
 */
export function ExerciseSheet({
  visible,
  weightKg,
  onSubmit,
  onClose,
  preset,
}: {
  visible: boolean;
  weightKg: number;
  onSubmit: (e: ExerciseInput) => void;
  onClose: () => void;
  /** Sadece önizleme için başlangıç değerleri */
  preset?: { kind?: string; intensity?: Intensity; minutes?: string };
}) {
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState(preset?.kind ?? "walk");
  const [intensity, setIntensity] = useState<Intensity>(preset?.intensity ?? 1);
  const [minutes, setMinutes] = useState(preset?.minutes ?? "");
  const [name, setName] = useState("");
  const [kcalText, setKcalText] = useState("");

  const [mounted, setMounted] = useState(visible);
  const t = useSharedValue(0);
  useEffect(() => {
    if (visible) {
      setKind(preset?.kind ?? "walk");
      setIntensity(preset?.intensity ?? 1);
      setMinutes(preset?.minutes ?? "");
      setName("");
      setKcalText("");
      setMounted(true);
      t.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      t.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const backdrop = useAnimatedStyle(() => ({ opacity: t.value }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - t.value) * 700 }] }));

  const other = kind === "other";
  const def = EXERCISES.find((e) => e.key === kind);
  const mins = Math.round(parseNum(minutes));
  const kcal = other ? Math.round(parseNum(kcalText)) : def ? exerciseKcal(def, intensity, mins, weightKg) : 0;
  const valid = mins > 0 && kcal > 0 && (!other || name.trim().length > 0);

  const tiles = [...EXERCISES.map((e) => ({ key: e.key, label: e.label })), { key: "other", label: "Other" }];

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(15,23,42,0.45)" }, backdrop]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={L("Close")} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end" }} pointerEvents="box-none">
        <Animated.View style={sheet}>
          <View className="rounded-t-[28px] bg-card pt-3" style={{ maxHeight: 760 }}>
            <View className="mb-4 h-1.5 w-10 self-center rounded-full bg-line" />
            <ScrollView contentContainerClassName="px-6" keyboardShouldPersistTaps="handled" bounces={false}>
              <Text className="mb-4 font-bodymed text-[22px] leading-8 text-ink">{L("Add exercise")}</Text>

              <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
                {tiles.map((x) => {
                  const on = x.key === kind;
                  const Icon = ICONS[x.key];
                  return (
                    <View key={x.key} style={{ width: "25%", padding: 4 }}>
                      <Pressable
                        onPress={() => { if (!on) selectHaptic(); setKind(x.key); }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        className="h-[76px] items-center justify-center rounded-2xl active:opacity-70"
                        style={{ backgroundColor: on ? COLORS.brandSoft : COLORS.pill, borderWidth: 1.5, borderColor: on ? COLORS.brand : "transparent" }}
                      >
                        <Icon size={22} strokeWidth={on ? 2.25 : 1.75} color={on ? COLORS.brand : COLORS.ink} />
                        <Text numberOfLines={1} className={`mt-1.5 text-[12px] ${on ? "font-bodysemi" : "font-bodymed"}`} style={{ color: on ? COLORS.brand : COLORS.ink }}>
                          {L(x.label)}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              {other ? (
                <View className="mt-4">
                  <Row label={L("Exercise")}>
                    <TextInput value={name} onChangeText={setName} placeholder={L("e.g. Tennis")} placeholderTextColor={COLORS.faint} className="h-14 flex-1 font-bodymed text-lg text-ink" />
                  </Row>
                </View>
              ) : (
                <>
                  <Segmented
                    onCard
                    className="mt-4"
                    options={INTENSITIES.map((x, i) => ({ value: i as Intensity, label: L(x) }))}
                    value={intensity}
                    onChange={setIntensity}
                  />
                  <Text className="mb-4 mt-2 px-1 font-body text-sm text-muted">{L(INTENSITY_HINTS[intensity])}</Text>
                </>
              )}

              <Row label={L("Duration")} unit={L("min")}>
                <TextInput value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="0" placeholderTextColor={COLORS.faint} className="h-14 flex-1 font-bodymed text-lg text-ink" />
              </Row>
              <View className="mb-4 flex-row">
                {QUICK.map((q) => (
                  <Pressable key={q} onPress={() => setMinutes(String(q))} className={`mr-2 h-9 rounded-full px-4 items-center justify-center active:opacity-70 ${mins === q ? "bg-solid" : "bg-pill"}`}>
                    <Text className={`text-sm ${mins === q ? "font-bodysemi" : "font-bodymed text-ink"}`} style={mins === q ? { color: COLORS.onButton } : undefined}>
                      {L("{min} min", { min: q })}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {other ? (
                <Row label={L("Calories burned")} unit="kcal">
                  <TextInput value={kcalText} onChangeText={setKcalText} keyboardType="number-pad" placeholder="0" placeholderTextColor={COLORS.faint} className="h-14 flex-1 font-bodymed text-lg text-ink" />
                </Row>
              ) : (
                <View className="mb-2 flex-row items-end rounded-2xl px-5 py-4" style={{ backgroundColor: COLORS.brandSoft }}>
                  <View className="flex-1">
                    <Text className="font-bodymed text-sm" style={{ color: COLORS.brand }}>{L("Estimated burn")}</Text>
                    <Text className="mt-0.5 font-body text-xs text-muted">{L("Based on your weight, {kg} kg", { kg: one(weightKg) })}</Text>
                  </View>
                  <Text className="font-display text-[30px] leading-9" style={{ color: COLORS.brand, fontVariant: ["tabular-nums"] }}>
                    {num(kcal)}
                    <Text className="font-bodymed text-base"> kcal</Text>
                  </Text>
                </View>
              )}

              <View className="mt-3 flex-row items-center" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
                <Pressable onPress={onClose} accessibilityLabel={L("Cancel")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
                  <X size={20} strokeWidth={2} color={COLORS.ink} />
                </Pressable>
                <Pressable
                  disabled={!valid}
                  onPress={() => {
                    onSubmit({ name: other ? name.trim() : def!.label, minutes: mins, kcal });
                    onClose();
                  }}
                  className="h-14 flex-1 items-center justify-center rounded-2xl active:opacity-80"
                  style={{ backgroundColor: valid ? COLORS.button : COLORS.disabled }}
                >
                  <Text className="font-bodysemi text-base" style={{ color: valid ? COLORS.onButton : COLORS.muted }}>{L("Add")}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
