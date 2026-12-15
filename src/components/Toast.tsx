import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FLOAT_SHADOW } from "@/components/doc";
import { Mascot } from "@/components/Mascot";
import { onToast, type ToastMsg } from "@/lib/toast";

/**
 * Onay mesajının görünümü: üstte, Fındık'ın sevinçli hâliyle kısa bir şerit.
 * Dokunmayı engellemez (pointerEvents none), kendiliğinden kaybolur.
 */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [msg, setMsg] = useState<ToastMsg | null>(null);

  useEffect(
    () =>
      onToast((m) => {
        setMsg(m);
      }),
    []
  );

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg((cur) => (cur?.id === msg.id ? null : cur)), 2200);
    return () => clearTimeout(id);
  }, [msg]);

  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 0, right: 0, alignItems: "center", zIndex: 50 }}>
      <Animated.View
        key={msg.id}
        entering={reduce ? undefined : FadeInUp.duration(220)}
        exiting={reduce ? undefined : FadeOutUp.duration(180)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          { flexDirection: "row", alignItems: "center", backgroundColor: "#1E2A44", borderRadius: 16, paddingVertical: 6, paddingLeft: 6, paddingRight: 16, maxWidth: 340 },
          FLOAT_SHADOW,
        ]}
      >
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <Mascot size={44} mood={msg.kind === "success" ? "cheer" : "happy"} />
        </View>
        <Text style={{ marginLeft: 10, color: "#FFFFFF", fontFamily: "Quicksand_700Bold", fontSize: 15 }} numberOfLines={2}>
          {msg.text}
        </Text>
      </Animated.View>
    </View>
  );
}
