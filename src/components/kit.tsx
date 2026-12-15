import { Minus, Plus } from "lucide-react-native";
import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { COLORS } from "./ui";
import { parseNum } from "@/lib/calc";

/** Rakamlar için eşit genişlikli basamaklar. */
export const NUM = { fontVariant: ["tabular-nums" as const] };
export const ICON = { size: 20, strokeWidth: 1.75 };

export function Divider() {
  return <View className="h-px bg-line" />;
}

/**
 * Düğme. `primary` ekranın tek ana eylemi (lacivert, dolu); `secondary` aynı ağırlıkta
 * olmayan seçenekler için çerçeveli. Köşe 16: hap değil, sağlam bir dokunma yüzeyi.
 */
export function Button({
  label,
  onPress,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      className="h-14 flex-row items-center justify-center rounded-2xl px-5 active:opacity-80"
      style={
        primary
          ? { backgroundColor: disabled ? COLORS.disabled : COLORS.button }
          : { backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.line }
      }
    >
      <Text className="font-bodysemi text-base" style={{ color: primary ? (disabled ? COLORS.muted : COLORS.onButton) : disabled ? COLORS.faint : COLORS.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Satır içi − / + sayı alanı; rakama dokunup elle de yazılabilir. */
export function NumberRow({
  label,
  unit,
  value,
  onChange,
  step = 1,
  decimals = 0,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  step?: number;
  decimals?: number;
}) {
  const bump = (d: number) => {
    const n = Math.max(0, parseNum(value) + d);
    onChange(decimals ? n.toFixed(decimals).replace(".", ",") : String(Math.round(n)));
  };
  const ctl = "h-12 w-12 items-center justify-center rounded-xl border border-line active:opacity-60";
  return (
    <View className="flex-row items-center py-4">
      <Text className="flex-1 font-bodymed text-base text-ink">{label}</Text>
      <Pressable onPress={() => bump(-step)} className={ctl} accessibilityLabel={`${label} azalt`}>
        <Minus {...ICON} color={COLORS.ink} />
      </Pressable>
      <View className="w-32 flex-row items-end justify-center">
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          selectTextOnFocus
          style={[NUM, { width: 96 }]}
          className="p-0 text-center font-display text-[32px] tracking-tight text-ink"
        />
        <Text className="mb-1 w-8 font-body text-sm text-muted">{unit}</Text>
      </View>
      <Pressable onPress={() => bump(step)} className={ctl} accessibilityLabel={`${label} artır`}>
        <Plus {...ICON} color={COLORS.ink} />
      </Pressable>
    </View>
  );
}
