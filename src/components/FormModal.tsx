import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { X } from "lucide-react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "./ui";
import { L } from "../lib/i18n";

export type Field = {
  key: string;
  label: string;
  unit?: string;
  numeric?: boolean;
  placeholder?: string;
  required?: boolean;
  validate?: (text: string) => boolean;
};

/** Küçük formlar için alttan açılan pencere (kilo, egzersiz, hızlı kalori vb.). */
export function FormModal({
  visible,
  title,
  fields,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  title: string;
  fields: Field[];
  initial?: Record<string, string>;
  submitLabel?: string;
  onSubmit: (values: Record<string, string>) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const insets = useSafeAreaInsets();
  // Kapanırken de animasyon oynasın diye pencere, animasyon bitene kadar açık tutulur.
  const [mounted, setMounted] = useState(visible);
  const t = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setValues(initial ?? {});
      setMounted(true);
      t.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      t.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Karartma tüm ekranı kaplar ve yalnızca saydamlığı değişir; pencere alttan kayar.
  const backdrop = useAnimatedStyle(() => ({ opacity: t.value }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - t.value) * 420 }] }));

  const valid = fields.every((field) => {
    const text = (values[field.key] ?? "").trim();
    return (!field.required || text.length > 0) && (field.validate?.(text) ?? true);
  });

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(15,23,42,0.45)" }, backdrop]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={L("Close")} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, justifyContent: "flex-end" }}
        pointerEvents="box-none"
      >
        <Animated.View style={sheet}>
        <View className="rounded-t-[28px] bg-card px-6 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
          <View className="mb-4 h-1.5 w-10 self-center rounded-full bg-line" />
          <Text className="mb-5 font-bodymed text-[22px] leading-8 text-ink">{title}</Text>
          {fields.map((f) => (
            <View key={f.key} className="mb-3">
              <View className="h-16 flex-row items-center rounded-tile bg-pill px-5">
                <Text className="w-28 font-body text-sm text-muted">{f.label}</Text>
                <TextInput
                  value={values[f.key] ?? ""}
                  onChangeText={(t) => setValues((v) => ({ ...v, [f.key]: t }))}
                  keyboardType={f.numeric ? "decimal-pad" : "default"}
                  placeholder={f.placeholder}
                  placeholderTextColor={COLORS.faint}
                  className="h-16 flex-1 font-bodymed text-lg text-ink"
                />
                {f.unit ? <Text className="font-body text-sm text-muted">{f.unit}</Text> : null}
              </View>
            </View>
          ))}
          <View className="mt-3 flex-row items-center">
            <Pressable onPress={onClose} accessibilityLabel={L("Cancel")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
              <X size={20} strokeWidth={2} color={COLORS.ink} />
            </Pressable>
            <Pressable
              disabled={!valid}
              onPress={() => {
                onSubmit(values);
                onClose();
              }}
              className="h-14 flex-1 items-center justify-center rounded-2xl active:opacity-80"
              style={{ backgroundColor: valid ? COLORS.button : COLORS.disabled }}
            >
              <Text className="font-bodysemi text-base" style={{ color: valid ? COLORS.onButton : COLORS.muted }}>{submitLabel ?? L("Save")}</Text>
            </Pressable>
          </View>
        </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
