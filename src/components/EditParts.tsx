import { Check, Minus, Plus, X } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CARD_SHADOW } from "./doc";
import { NUM } from "./kit";
import { COLORS } from "./ui";
import { num, one } from "../lib/format";
import { L } from "../lib/i18n";

/** Üstteki yeşil kart: günlük hedef (yazdıkça güncellenir) ve makrolar. */
export function GoalHero({ goal, before, maintain, macros }: { goal: number; before: number; maintain: number; macros: { protein: number; carbs: number; fat: number } }) {
  const diff = goal - maintain;
  return (
    <View className="mt-3 rounded-[28px] px-5 pb-4 pt-5" style={{ backgroundColor: COLORS.brand, ...CARD_SHADOW }}>
      <Text className="font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{L("Daily target")}</Text>
      <View className="flex-row items-end">
        <Text style={[NUM, { color: "#FFFFFF", fontSize: 40, lineHeight: 46 }]} className="font-display">{num(goal)}</Text>
        <Text className="mb-1.5 ml-1.5 font-bodymed text-base" style={{ color: "rgba(255,255,255,0.8)" }}>kcal</Text>
        {goal !== before ? (
          <View className="mb-2 ml-auto rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(255,255,255,0.18)" }}>
            <Text style={[NUM, { color: "#FFFFFF" }]} className="font-bodysemi text-xs">{L("was {n}", { n: num(before) })}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[NUM, { color: "rgba(255,255,255,0.8)" }]} className="font-body text-sm">
        {diff === 0 ? L("At maintenance") : L(diff < 0 ? "{n} kcal below maintenance" : "{n} kcal above maintenance", { n: num(Math.abs(diff)) })}
      </Text>
      <View className="mt-4 flex-row rounded-2xl bg-card px-4 py-3">
        {[
          { l: L("Protein"), v: macros.protein, c: COLORS.protein, f: 1 },
          { l: L("Carbs"), v: macros.carbs, c: COLORS.carbs, f: 1.35 },
          { l: L("Fat"), v: macros.fat, c: COLORS.fat, f: 0.75 },
        ].map((m) => (
          <View key={m.l} className="pr-2" style={{ flex: m.f }}>
            <Text numberOfLines={1} className="font-body text-sm text-muted">{m.l}</Text>
            <Text style={NUM} className="font-display text-base text-ink">{num(m.v)} g</Text>
            <View className="mt-1 h-1 w-6 rounded-full" style={{ backgroundColor: m.c }} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Alttan açılan sade pencere (seçim ve sayı düzenleme için). */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const t = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      t.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      t.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const backdrop = useAnimatedStyle(() => ({ opacity: t.value }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - t.value) * 500 }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(15,23,42,0.45)" }, backdrop]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={L("Close")} />
      </Animated.View>
      <View style={{ flex: 1, justifyContent: "flex-end" }} pointerEvents="box-none">
        <Animated.View style={sheet}>
          <View className="rounded-t-[28px] bg-card px-6 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
            <View className="mb-4 h-1.5 w-10 self-center rounded-full bg-line" />
            <View className="mb-3 flex-row items-center">
              <Text className="flex-1 font-bodymed text-[22px] leading-8 text-ink">{title}</Text>
              <Pressable onPress={onClose} accessibilityLabel={L("Close")} className="h-10 w-10 items-center justify-center rounded-full bg-pill active:opacity-70">
                <X size={18} strokeWidth={2} color={COLORS.ink} />
              </Pressable>
            </View>
            {children}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Seçenek listesi (tek ya da çoklu seçim). */
export function OptionList({ options, selected, onPick }: { options: { value: string; label: string; hint?: string }[]; selected: string[]; onPick: (v: string) => void }) {
  return (
    <View>
      {options.map((o, i) => {
        const on = selected.includes(o.value);
        return (
          <Pressable key={o.value} onPress={() => onPick(o.value)} className={`flex-row items-center py-3.5 active:opacity-60 ${i ? "border-t border-line" : ""}`}>
            <View className="flex-1 pr-3">
              <Text className={`text-base ${on ? "font-bodysemi" : "font-bodymed"} text-ink`}>{o.label}</Text>
              {o.hint ? <Text className="font-body text-sm text-muted">{o.hint}</Text> : null}
            </View>
            <View className="h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: on ? COLORS.brand : "transparent", borderWidth: on ? 0 : 2, borderColor: COLORS.line }}>
              {on ? <Check size={14} strokeWidth={3} color="#FFFFFF" /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Büyük sayı ve −/+ ile değer ayarı. */
export function Stepper({ value, onChange, step, unit, decimals, min, max }: { value: number; onChange: (v: number) => void; step: number; unit?: string; decimals?: boolean; min: number; max: number }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  const btn = "h-14 w-14 items-center justify-center rounded-full bg-pill active:opacity-60";
  return (
    <View className="flex-row items-center justify-between py-2">
      <Pressable onPress={() => onChange(clamp(value - step))} className={btn} accessibilityLabel={L("Less")}>
        <Minus size={22} strokeWidth={2.25} color={COLORS.ink} />
      </Pressable>
      <Text style={NUM} className="font-display text-[44px] leading-[52px] text-ink">
        {decimals ? one(value) : num(value)}
        {unit ? <Text className="font-bodymed text-lg text-muted"> {unit}</Text> : null}
      </Text>
      <Pressable onPress={() => onChange(clamp(value + step))} className={btn} accessibilityLabel={L("More")}>
        <Plus size={22} strokeWidth={2.25} color={COLORS.ink} />
      </Pressable>
    </View>
  );
}
