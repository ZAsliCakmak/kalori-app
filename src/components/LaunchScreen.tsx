import { useEffect } from "react";
import { Image, Text, View } from "react-native";
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";

/**
 * Açılış ekranı: yazı tipleri ve günlük yüklenirken görünür. Telefonun kendi açılış görseliyle
 * (beyaz zemin, ortada Fındık) aynı düzende olduğu için geçiş fark edilmez; Fındık hafifçe zıplar.
 * Yazı tipleri henüz yüklenmemiş olabileceği için sistem yazı tipi kullanılır.
 */
export function LaunchScreen({ note }: { note?: string }) {
  const y = useSharedValue(0);
  const dot = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-10, { duration: 420, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) })), -1);
    dot.value = withRepeat(withTiming(1, { duration: 900 }), -1, false);
  }, []);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const shadow = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + y.value / 40 }], opacity: 0.18 + y.value / 100 }));
  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={bob}>
        <Image source={require("../../assets/splash-icon.png")} style={{ width: 200, height: 200 }} resizeMode="contain" />
      </Animated.View>
      <Animated.View style={[{ width: 90, height: 10, borderRadius: 10, backgroundColor: "#1E2A44", marginTop: 2 }, shadow]} />
      <Text style={{ marginTop: 22, fontSize: 30, fontWeight: "700", color: "#1E2A44", letterSpacing: -0.5 }}>Kalori</Text>
      <View style={{ flexDirection: "row", marginTop: 14 }}>
        {[0, 1, 2].map((i) => (
          <Dot key={i} i={i} t={dot} />
        ))}
      </View>
      {note ? <Text style={{ position: "absolute", bottom: 60, fontSize: 14, color: "#6B7690" }}>{note}</Text> : null}
    </View>
  );
}

/** Sırayla parlayan yükleniyor noktası */
function Dot({ i, t }: { i: number; t: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * Math.max(0, 1 - Math.abs(t.value * 3 - i - 0.5)) }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#1A7F43", marginHorizontal: 4 }, st]} />;
}
