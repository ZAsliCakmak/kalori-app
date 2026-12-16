import { useVideoPlayer, VideoView } from "expo-video";
import { ArrowLeft } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
  Easing,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { Button } from "@/components/kit";
import { AView } from "@/components/motion";
import { COLORS } from "@/components/ui";
import { L } from "@/lib/i18n";

const IMG = {
  acorn: require("../../assets/mascot/palamut.png"),
  acornBlur: require("../../assets/mascot/palamut-bulanik.png"),
  acornSoft: require("../../assets/mascot/palamut-hafif.png"),
  face: require("../../assets/mascot/mutlu.png"),
  note: require("../../assets/mascot/yazan.png"),
  talk: require("../../assets/mascot/yazan-konusan.png"),
  door: require("../../assets/mascot/kovuk-kapali.png"),
};
const DOOR_CLIP = require("../../assets/mascot/kovuk.mp4");

/** Kovuk videosunun zemini saf beyaza çekildi; bu ekranlar da beyaz, kenar görünmez. */
const PAPER = COLORS.bg;
const SAGE = (COLORS as unknown as { scene: string }).scene;

/* ------------------------------------------------------------------ */
/* Ortak parçalar                                                      */
/* ------------------------------------------------------------------ */

/** Metni harf harf yazar. Dönen `n`, görünen harf sayısıdır. */
export function useTyped(text: string, speed = 22) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(id), k) : k + 1)), speed);
    return () => clearInterval(id);
  }, [text, reduce, speed]);
  return n;
}

/** Yazılan kısım görünür, kalanı şeffaf: balonun boyu baştan sabit kalır. */
export function TypedText({ text, n, className }: { text: string; n: number; className: string }) {
  return (
    <Text accessibilityLabel={text} className={className}>
      {text.slice(0, n)}
      <Text style={{ color: "transparent" }}>{text.slice(n)}</Text>
    </Text>
  );
}

/**
 * Not defterli Fındık. `talking` açıkken ağzı açılıp kapanır.
 * İki görsel üst üste durur, yalnızca saydamlık değişir; görsel yüklenirken titreme olmaz.
 */
export function TalkingFindik({ size, talking }: { size: number; talking: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!talking) {
      setOpen(false);
      return;
    }
    const id = setInterval(() => setOpen((o) => !o), 120);
    return () => clearInterval(id);
  }, [talking]);
  return (
    <View style={{ width: size, height: size }} accessibilityLabel="Fındık">
      <Image source={IMG.note} style={{ position: "absolute", width: size, height: size, opacity: open ? 0 : 1 }} resizeMode="contain" />
      <Image source={IMG.talk} style={{ position: "absolute", width: size, height: size, opacity: open ? 1 : 0 }} resizeMode="contain" />
    </View>
  );
}

function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={L("Back")} className="h-12 w-12 items-center justify-center rounded-full active:opacity-60">
      <ArrowLeft size={22} strokeWidth={2} color={COLORS.ink} />
    </Pressable>
  );
}

/** Yavaşça süzülen görsel: önce yerine oturur, sonra hafifçe aşağı yukarı salınır. */
function Floaty({ children, x, y, i, amp = 7 }: { children: React.ReactNode; x: number; y: number; i: number; amp?: number }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(
      400 + i * 140,
      withRepeat(withSequence(withTiming(-amp, { duration: 1700 + i * 130, easing: Easing.inOut(Easing.sin) }), withTiming(amp, { duration: 1700 + i * 130, easing: Easing.inOut(Easing.sin) })), -1, true)
    );
  }, [reduce]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: t.value }] }));
  return (
    <Animated.View entering={reduce ? undefined : ZoomIn.delay(120 + i * 90).springify().damping(14)} style={{ position: "absolute", left: x, top: y }} pointerEvents="none">
      <Animated.View style={style}>{children}</Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Açılış                                                           */
/* ------------------------------------------------------------------ */



/** Yumuşak renk lekesi: kenarı saydama doğru erir, bulanık ışık gibi durur. */
function Glow({ cx, cy, r, color, id }: { cx: number; cy: number; r: number; color: string; id: string }) {
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={1} />
          <Stop offset="0.55" stopColor={color} stopOpacity={0.6} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </>
  );
}

/**
 * Palamut. Bulanık sürümler önceden hazırlanmış görseller (kenarları saydam boşluklu);
 * böylece döndürülünce bulanıklık köşeli kesilmez ve her platformda aynı görünür.
 */
function Acorn({ size, depth = "sharp", rotate = 0, opacity = 1 }: { size: number; depth?: "sharp" | "soft" | "blur"; rotate?: number; opacity?: number }) {
  const src = depth === "blur" ? IMG.acornBlur : depth === "soft" ? IMG.acornSoft : IMG.acorn;
  return <Image source={src} style={{ width: size, height: size, opacity, transform: [{ rotate: `${rotate}deg` }] }} resizeMode="contain" />;
}

/**
 * Açılış: başlık ortada. Arkada yumuşak renk lekeleri; etrafta farklı derinlikte
 * palamutlar (yakındakiler bulanık, uzaktakiler net); Fındık başlığın üstünde.
 */
export function Hero({ onNext, onBack }: { onNext: () => void; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const { width: w, height: h } = useWindowDimensions();
  const top = insets.top;
  return (
    <View className="flex-1 bg-bg">
      <Svg width={w} height={h} style={{ position: "absolute" }} pointerEvents="none">
        <Glow id="g1" cx={w * 0.1} cy={h * 0.12} r={w * 0.75} color={SAGE} />
        <Glow id="g2" cx={w * 0.98} cy={h * 0.46} r={w * 0.6} color="#F6E9D6" />
        <Glow id="g3" cx={w * 0.15} cy={h * 0.8} r={w * 0.6} color="#DAE5F5" />
      </Svg>

      {/* Yakın plan: büyük ve bulanık */}
      <View style={{ position: "absolute", left: -w * 0.24, top: top - h * 0.02 }} pointerEvents="none">
        <Acorn size={w * 0.56} depth="blur" rotate={-20} opacity={0.9} />
      </View>
      <View style={{ position: "absolute", left: w * 0.64, top: h * 0.66 }} pointerEvents="none">
        <Acorn size={w * 0.6} depth="blur" rotate={24} opacity={0.85} />
      </View>

      {/* Orta plan: hafif bulanık */}
      <Floaty i={0} x={w * 0.78} y={h * 0.4} amp={5}>
        <Acorn size={w * 0.2} depth="soft" rotate={18} />
      </Floaty>
      <Floaty i={1} x={w * 0.03} y={h * 0.6} amp={5}>
        <Acorn size={w * 0.16} depth="soft" rotate={-14} />
      </Floaty>

      {/* Uzak plan: küçük ve net */}
      <Floaty i={2} x={w * 0.78} y={top + h * 0.06} amp={4}>
        <Acorn size={w * 0.09} rotate={30} />
      </Floaty>
      <Floaty i={3} x={w * 0.2} y={h * 0.7} amp={3}>
        <Acorn size={w * 0.07} rotate={-30} />
      </Floaty>

      {/* Fındık: net, başlığın üstünde */}
      <Floaty i={4} x={w * 0.29} y={top + h * 0.045} amp={4}>
        <Image source={IMG.face} style={{ width: w * 0.42, height: w * 0.42 }} resizeMode="contain" />
      </Floaty>

      <View className="flex-1 justify-center" style={{ paddingHorizontal: w * 0.16, paddingTop: h * 0.08 }} pointerEvents="none">
        <AView entering={FadeIn.delay(250).duration(500)}>
          <Text className="text-center font-serif text-ink" style={{ fontSize: 56, lineHeight: 58, letterSpacing: -1 }}>
            {L("Reach your weight goals")}
          </Text>
        </AView>
      </View>

      <View className="px-6" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <View className="flex-row items-center">
          {onBack ? (
            <Pressable onPress={onBack} accessibilityLabel={L("Back")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-card active:opacity-70">
              <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
            </Pressable>
          ) : null}
          <View className="flex-1">
            <Button label={L("Get started")} onPress={onNext} />
          </View>
        </View>
        <Text className="mt-4 text-center font-body text-xs text-muted">{L("General information, not medical advice.")}</Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Tanışma girişi (kendiliğinden geçer, dokununca hemen geçer)      */
/* ------------------------------------------------------------------ */

export function Meet({ onNext }: { onNext: () => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const id = setTimeout(onNext, 2600);
    return () => clearTimeout(id);
  }, []);
  return (
    <Pressable onPress={onNext} className="flex-1 px-6" style={{ backgroundColor: PAPER, paddingTop: insets.top }} accessibilityRole="button" accessibilityLabel={L("Continue")}>
      <View className="flex-1 justify-center">
        <AView entering={FadeIn.duration(600)}>
          <Text className="text-center font-serif text-[36px] leading-[44px] text-ink">{L("Let's meet your new buddy!")}</Text>
        </AView>
      </View>
      <AView entering={FadeIn.delay(700).duration(500)}>
        <View className="mb-2 flex-row items-center rounded-2xl bg-pill px-5 py-4" style={{ marginBottom: Math.max(insets.bottom, 16) }}>
          <Image source={IMG.acorn} style={{ width: 36, height: 36 }} resizeMode="contain" />
          <Text className="ml-3 flex-1 font-body text-sm leading-5 text-ink">{L("Fındık keeps you company while you log your meals.")}</Text>
        </View>
      </AView>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* 3–4. Kapıyı çal: kovuk açılır, Fındık el sallar                      */
/* ------------------------------------------------------------------ */

export function Reveal({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const size = Math.min(width - 32, 420);
  const [knocked, setKnocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const player = useVideoPlayer(DOOR_CLIP, (p) => {
    p.loop = false;
    p.muted = true;
  });

  useEffect(() => {
    const sub = player.addListener("playingChange", (e: { isPlaying: boolean }) => {
      if (e.isPlaying) setPlaying(true);
    });
    return () => sub.remove();
  }, [player]);

  useEffect(() => {
    if (!knocked) return;
    // Kapı açılıp Fındık göründüğünde başlık ve buton değişir.
    const id = setTimeout(() => setRevealed(true), 1300);
    return () => clearTimeout(id);
  }, [knocked]);

  const knock = () => {
    setKnocked(true);
    player.play();
  };

  return (
    <View className="flex-1" style={{ backgroundColor: PAPER, paddingTop: insets.top }}>
      <View className="flex-row px-4 pt-2">
        <BackButton onPress={onBack} />
      </View>
      <View className="mt-2 min-h-[96px] justify-center px-8">
        <AView key={revealed ? "b" : "a"} entering={FadeIn.duration(400)}>
          <Text className="text-center font-serif text-[30px] leading-10 text-ink">
            {revealed ? L("Fındık is now your buddy") : L("Knock to see who's inside")}
          </Text>
        </AView>
      </View>
      <View className="flex-1 items-center justify-center">
        <View style={{ width: size, height: size }}>
          <Image source={IMG.door} style={{ position: "absolute", width: size, height: size }} resizeMode="contain" accessibilityLabel={L("A tree with a small door")} />
          <View style={{ position: "absolute", width: size, height: size, opacity: playing ? 1 : 0 }} pointerEvents="none">
            <VideoView player={player} style={{ width: size, height: size }} contentFit="contain" nativeControls={false} />
          </View>
        </View>
      </View>
      <View className="px-6" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        {revealed ? (
          <AView entering={FadeIn.duration(300)}>
            <Button label={L("Continue")} onPress={onNext} />
          </AView>
        ) : (
          <Button label={L("Knock")} onPress={knock} disabled={knocked} />
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Sorulara geçiş: Fındık konuşur                                   */
/* ------------------------------------------------------------------ */

export function GoalsIntro({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const text = L("First, let's talk about your goals");
  const n = useTyped(text, 32);
  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="flex-row px-4 pt-2">
        <BackButton onPress={onBack} />
      </View>
      <View className="flex-1 items-center justify-center px-8">
        <View className="self-stretch">
          <View className="rounded-3xl bg-pill px-6 py-5">
            <TypedText text={text} n={n} className="font-serif text-[28px] leading-9 text-ink" />
          </View>
          {/* Balonun kuyruğu */}
          <View className="ml-10 h-5 w-5 bg-pill" style={{ marginTop: -10, transform: [{ rotate: "45deg" }] }} />
        </View>
        <View className="mt-4">
          <TalkingFindik size={240} talking={n < text.length} />
        </View>
      </View>
      <View className="px-6" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Button label={L("Let's go")} onPress={onNext} />
      </View>
    </View>
  );
}
