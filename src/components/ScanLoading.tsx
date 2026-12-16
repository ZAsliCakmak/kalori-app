import { LinearGradient } from "expo-linear-gradient";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Mascot } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { L } from "@/lib/i18n";

const PHOTO_H = 300;

/** Fotoğrafın üzerinde yukarıdan aşağı gidip gelen tarama çizgisi ve köşe çerçeveleri. */
function ScanPhoto({ uri }: { uri: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, []);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * (PHOTO_H - 48) }] }));
  const corner = (pos: object, r: object) => (
    <View style={[{ position: "absolute", width: 28, height: 28, borderColor: "#FFFFFF" }, pos, r]} />
  );
  return (
    <View style={{ height: PHOTO_H, borderRadius: 16, overflow: "hidden", backgroundColor: COLORS.pill }} className="mt-3">
      <Image source={{ uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
      <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(30,42,68,0.12)" }} />
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: 0, height: 48 }, line]}>
        <LinearGradient colors={["rgba(26,127,67,0)", "rgba(26,127,67,0.35)"]} style={{ flex: 1 }} />
        <View style={{ height: 2, backgroundColor: "#7BE0A4" }} />
      </Animated.View>
      {corner({ top: 14, left: 14 }, { borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 10 })}
      {corner({ top: 14, right: 14 }, { borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 10 })}
      {corner({ bottom: 14, left: 14 }, { borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 10 })}
      {corner({ bottom: 14, right: 14 }, { borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 10 })}
    </View>
  );
}

/** Adım listesi: son adım sonuç gelene kadar döner. */
function Steps() {
  const steps = [L("Finding the foods"), L("Estimating portions"), L("Counting calories")];
  const [at, setAt] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => setAt(1), 1500);
    const b = setTimeout(() => setAt(2), 3500);
    return () => (clearTimeout(a), clearTimeout(b));
  }, []);
  return (
    <View className="mt-6">
      <View className="flex-row items-center">
        <Mascot size={64} clip="thinking" />
        <View className="ml-3 flex-1">
          <Text className="font-serif text-[24px] leading-[30px] text-ink">{L("Looking at your plate")}</Text>
          <Text className="mt-1 font-body text-sm text-muted">{L("This usually takes a few seconds.")}</Text>
        </View>
      </View>
      <View className="mt-5 rounded-2xl bg-pill px-4 py-2">
        {steps.map((s, i) => (
          <View key={s} className={`flex-row items-center py-3 ${i ? "border-t border-line" : ""}`}>
            <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: i < at ? COLORS.brand : COLORS.card }}>
              {i < at ? <Check size={16} strokeWidth={3} color="#FFFFFF" /> : i === at ? <ActivityIndicator size="small" color={COLORS.brand} /> : null}
            </View>
            <Text className={`ml-3 text-base ${i <= at ? "font-bodymed text-ink" : "font-body text-muted"}`}>{s}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Fotoğraf analiz edilirken: taranan fotoğraf ve adım listesi. */
export function ScanLoading({ uri }: { uri: string }) {
  return (
    <View>
      <ScanPhoto uri={uri} />
      <Steps />
    </View>
  );
}
