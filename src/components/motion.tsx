import React, { useEffect, useRef, useState } from "react";
import { Pressable, View, type PressableProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSettings } from "../lib/settings";

/**
 * Uygulama genelindeki hareketler. Hepsi kısa ve bir duruma tepki olarak çalışır;
 * cihazda "hareketi azalt" açıksa Reanimated bunları kendiliğinden kapatır.
 */

// Not: NativeWind'in className'i telefonda yalnızca düz React Native bileşenlerinde güvenilir
// çalışıyor. Bu yüzden animasyon dıştaki (className'siz) Animated.View'da, stiller içteki
// düz Pressable/View'da duruyor. Dış katman yalnızca flex-1 ve self-start'ı taşır ki yerleşim bozulmasın.
function outerLayout(className?: string) {
  const t = (className ?? "").split(/\s+/);
  return {
    flex: t.includes("flex-1") ? 1 : undefined,
    alignSelf: t.includes("self-start") ? ("flex-start" as const) : undefined,
  };
}

type AViewProps = React.ComponentProps<typeof Animated.View> & { className?: string };

/** Giriş/çıkış/yerleşim animasyonlu görünüm; className içteki düz View'a gider. */
export function AView({ className, style, children, entering, exiting, layout, ...rest }: AViewProps) {
  if (!className) {
    return (
      <Animated.View entering={entering} exiting={exiting} layout={layout} style={style} {...rest}>
        {children}
      </Animated.View>
    );
  }
  return (
    <Animated.View entering={entering} exiting={exiting} layout={layout} style={outerLayout(className)}>
      <View className={className} style={style as object} {...(rest as object)}>
        {children as React.ReactNode}
      </View>
    </Animated.View>
  );
}

/** Basınca hafifçe küçülen, bırakınca yaylanarak geri gelen dokunma alanı. */
export function Tap({
  scaleTo = 0.97,
  className,
  onPressIn,
  onPressOut,
  ...rest
}: PressableProps & { scaleTo?: number; className?: string }) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[outerLayout(className), anim]}>
      <Pressable
        {...rest}
        className={className}
        onPressIn={(e) => {
          s.value = withTiming(scaleTo, { duration: 90 });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          s.value = withSpring(1, { damping: 15, stiffness: 280 });
          onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
}

/** Genişliği değere göre akarak dolan çubuk (ilerleme, makrolar). Genişlik piksel olarak hesaplanır. */
export function Fill({ pct, color, height = 8 }: { pct: number; color: string; height?: number }) {
  const [track, setTrack] = useState(0);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(100, pct)) / 100, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [pct, p]);
  const anim = useAnimatedStyle(() => ({ width: p.value * track }));
  return (
    <View style={{ width: "100%" }} onLayout={(e) => setTrack(e.nativeEvent.layout.width)}>
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color }, anim]} />
    </View>
  );
}

/** Sayının bir önceki değerinden yenisine sayarak geçmesi; ilk açılışta sıfırdan sayar. */
export function useCountUp(target: number, duration = 700) {
  const system = useReducedMotion();
  const settings = useSettings();
  const reduced = system || settings.reduceMotion;
  const [value, setValue] = useState(reduced ? target : 0);
  const current = useRef(reduced ? target : 0);
  useEffect(() => {
    if (reduced) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      current.current = from + (target - from) * eased;
      setValue(current.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return value;
}
