import React, { useCallback, useRef } from "react";
import { Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

const ROW = 64;
const VISIBLE = 5; // görünen satır sayısı (ortadaki seçili)

/**
 * Dikey sayı tekeri. Satırların boyu ve soluklaşması kaydırma konumuna göre her karede
 * (UI iş parçacığında) hesaplanır; değer, kaydırma durunca bir kez bildirilir. Böylece
 * kaydırırken ekran yeniden çizilmez ve takılma olmaz.
 */
export function Wheel({
  values,
  index,
  onChange,
  width = 120,
  format = String,
}: {
  values: number[];
  index: number;
  onChange: (i: number) => void;
  width?: number;
  format?: (v: number) => string;
}) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const y = useSharedValue(index * ROW);
  const last = useRef(index);
  const placed = useRef(false);

  const report = useCallback(
    (i: number) => {
      const c = Math.max(0, Math.min(values.length - 1, i));
      if (c !== last.current) {
        last.current = c;
        onChange(c);
      }
    },
    [values.length, onChange]
  );

  // Ortadaki satır değiştikçe bildir (ör. vücut kitle indeksi canlı güncellensin).
  const shown = useSharedValue(index);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    const i = Math.round(e.contentOffset.y / ROW);
    if (i !== shown.value) {
      shown.value = i;
      runOnJS(report)(i);
    }
  });

  // Kaydırma bitince son konumu bir kez daha kesinleştir.
  const commit = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => report(Math.round(e.nativeEvent.contentOffset.y / ROW)),
    [report]
  );

  return (
    <View style={{ height: ROW * VISIBLE, width }}>
      <Animated.ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={commit}
        onScrollEndDrag={commit}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}
        onLayout={() => {
          // Başlangıç değerine bir kez, animasyonsuz git.
          if (placed.current) return;
          placed.current = true;
          ref.current?.scrollTo({ y: index * ROW, animated: false });
        }}
      >
        {values.map((v, i) => (
          <Row key={v} i={i} y={y} label={format(v)} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function Row({ i, y, label }: { i: number; y: SharedValue<number>; label: string }) {
  const style = useAnimatedStyle(() => {
    const d = Math.abs(y.value / ROW - i); // ortaya uzaklık (satır cinsinden)
    return {
      opacity: interpolate(d, [0, 1, 2, 2.6], [1, 0.4, 0.15, 0], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(d, [0, 1, 2], [1, 0.72, 0.52], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Animated.View style={[{ height: ROW, alignItems: "center", justifyContent: "center" }, style]}>
      <Text className="font-bodysemi text-ink" style={{ fontSize: 56, lineHeight: ROW, fontVariant: ["tabular-nums"] }}>
        {label}
      </Text>
    </Animated.View>
  );
}
