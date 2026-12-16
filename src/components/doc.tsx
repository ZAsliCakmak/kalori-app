import { ChevronLeft, ChevronRight, Plus } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NUM } from "@/components/kit";
import { Fill } from "@/components/motion";
import { COLORS } from "@/components/ui";
import { L } from "@/lib/i18n";
import { selectHaptic } from "../lib/haptics";

/*
 * Sekme ekranları için ortak düzen: çok açık gri zemin, hafif gölgeli beyaz kartlar,
 * kalın büyük sayfa başlığı. Kartların başlığı kalın; liste kartlarında satırlar ince çizgiyle ayrılır.
 */
/** Sayfa zemini palette gelir; palet beyaz zemin veriyorsa kartlar seçilsin diye açık gri kullanılır. */
export const PAGE_BG = COLORS.bg.toUpperCase() === "#FFFFFF" ? "#F4F5F7" : COLORS.bg;
/** Kartların yumuşak gölgesi. */
/** Yüzen öğeler (onay mesajı vb.) için biraz daha belirgin gölge. */
export const FLOAT_SHADOW = { shadowColor: "#1E2A44", shadowOpacity: 0.1, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 4 };
/** Cam görünümlü paletlerde kartlar gölge yerine ince, açık bir çerçeve alır. */
const GLASS_EDGE = { borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" };
export const CARD_SHADOW = COLORS.glass ? GLASS_EDGE : { shadowColor: "#1E2A44", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

/** Ekran: üstte küçük bir satır, altında belge başlığı gibi büyük başlık. */
export function Page({
  kicker,
  title,
  onTitlePress,
  titleIcon,
  right,
  children,
  footer,
}: {
  kicker?: string;
  title: string;
  onTitlePress?: () => void;
  titleIcon?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const Title = (
    <View className="flex-row items-center">
      <Text className="font-display text-ink" style={{ fontSize: 34, lineHeight: 42, letterSpacing: -0.5 }} numberOfLines={1}>{title}</Text>
      {titleIcon ? <View className="ml-2">{titleIcon}</View> : null}
    </View>
  );
  return (
    <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: PAGE_BG }}>
      {COLORS.bgGradient ? (
        <LinearGradient colors={COLORS.bgGradient} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} />
      ) : null}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 132 }}>
        <View className="mt-4 flex-row items-end px-2">
          <View className="flex-1">
            {kicker ? <Text className="font-body text-sm text-muted">{kicker}</Text> : null}
            {onTitlePress ? (
              <Pressable onPress={onTitlePress} accessibilityRole="button" className="active:opacity-60">
                {Title}
              </Pressable>
            ) : (
              Title
            )}
          </View>
          {right}
        </View>
        {children}
        {footer}
      </ScrollView>
    </View>
  );
}

/** Kart: küçük gri başlık (isteğe bağlı sağda kısa bilgi), altında içerik. */
export function Section({ title, aside, right, children, className = "mt-4" }: { title?: string; aside?: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <View className={`rounded-[28px] bg-card px-5 pb-2 pt-5 ${className}`} style={CARD_SHADOW}>
      {title || aside || right ? (
        <View className="mb-2 flex-row items-center justify-between">
          {title ? <Text className="font-display text-lg text-ink">{title}</Text> : <View />}
          {aside ? <Text style={NUM} className="font-bodymed text-sm text-muted">{aside}</Text> : null}
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Kartın üstündeki gri grup adı (Profil'deki "Hesap", "Ayarlar" gibi). */
export function GroupLabel({ children }: { children: string }) {
  return <Text className="mb-2 ml-2 mt-7 font-bodysemi text-base text-muted">{children}</Text>;
}

/** Tablo satırı: solda ad (altında kısa not), sağda değer; altında ince çizgi. */
export function Row({
  label,
  sub,
  value,
  strong,
  tone,
  icon,
  right,
  onPress,
  chevron,
  accessibilityLabel,
  first,
}: {
  label: string;
  sub?: string;
  value?: string;
  strong?: boolean;
  tone?: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  accessibilityLabel?: string;
  /** Kartın ilk satırıysa üst çizgi çizilmez. */
  first?: boolean;
}) {
  const body = (
    <>
      {icon ? <View className="mr-3">{icon}</View> : null}
      <View className="flex-1 py-3 pr-3">
        <Text className={`text-base ${strong ? "font-bodysemi" : "font-bodymed"} text-ink`} numberOfLines={1}>{label}</Text>
        {sub ? <Text style={NUM} className="mt-0.5 font-body text-sm text-muted" numberOfLines={1}>{sub}</Text> : null}
      </View>
      {value !== undefined ? (
        <Text style={[NUM, tone ? { color: tone } : null]} className={`text-base ${strong ? "font-bodysemi" : "font-bodymed"} text-ink`}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <ChevronRight size={18} strokeWidth={2} color={COLORS.faint} style={{ marginLeft: 8 }} /> : null}
    </>
  );
  const cls = `flex-row items-center ${first ? "" : "border-t border-line"}`;
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} className={`${cls} active:opacity-60`} style={{ minHeight: 56 }}>
      {body}
    </Pressable>
  ) : (
    <View className={cls} style={{ minHeight: 56 }}>
      {body}
    </View>
  );
}

/** Ekleme satırı: yeşil artı ve kısa eylem metni. */
export function AddRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="flex-row items-center border-t border-line active:opacity-60" style={{ minHeight: 52 }}>
      <Plus size={18} strokeWidth={2.25} color={COLORS.brand} />
      <Text className="ml-2 font-bodysemi text-base" style={{ color: COLORS.brand }}>{label}</Text>
    </Pressable>
  );
}

/** Tek parça seçim çubuğu (Dün / Bugün / Yarın gibi). */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className = "mt-6",
  onCard,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  /** Beyaz kartın içindeyse zemin gri olur. */
  onCard?: boolean;
}) {
  return (
    <View className={`flex-row rounded-full p-1 ${onCard ? "bg-pill" : "bg-card"} ${className}`} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              if (o.value !== value) selectHaptic();
              onChange(o.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            className="h-9 flex-1 items-center justify-center rounded-full"
            style={on ? { backgroundColor: COLORS.ink } : undefined}
          >
            <Text className={`text-sm ${on ? "font-bodysemi" : "font-bodymed text-muted"}`} style={on ? { color: COLORS.onButton } : undefined}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const MACROS = [
  { key: "protein", label: "Protein", color: COLORS.protein },
  { key: "carbs", label: "Carbs", color: COLORS.carbs },
  { key: "fat", label: "Fat", color: COLORS.fat },
] as const;

/** Makro tablosu: üç sütun; ad, değer / hedef ve ince çubuk. */
export function MacroTable({
  values,
  targets,
  notes,
}: {
  values: { protein: number; carbs: number; fat: number };
  targets: { protein: number; carbs: number; fat: number };
  notes?: { protein: string; carbs: string; fat: string };
}) {
  return (
    <View className="flex-row py-4">
      {MACROS.map((m, i) => {
        const p = targets[m.key] ? Math.min(100, (values[m.key] / targets[m.key]) * 100) : 0;
        return (
          <View key={m.key} className={`flex-1 ${i > 0 ? "ml-5" : ""}`}>
            <View className="flex-row items-center">
              <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
              <Text className="font-body text-sm text-muted">{notes ? notes[m.key] : L(m.label)}</Text>
            </View>
            <Text style={NUM} className="mt-1 font-bodysemi text-base text-ink">
              {Math.round(values[m.key])}
              <Text className="font-body text-sm text-muted"> / {targets[m.key]} g</Text>
            </Text>
            <View className="mt-2 h-1 overflow-hidden rounded-full bg-pill">
              <Fill pct={p} color={m.color} height={4} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Küçük yuvarlak − / + düğmesi (su gibi adımlı değerler için). */
export function StepButton({ icon, onPress, label }: { icon: React.ReactNode; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full border border-line active:opacity-60">
      {icon}
    </Pressable>
  );
}

/** Koyu lacivert yuvarlak artı (öğün satırları ve kart köşeleri için). */
export function PlusButton({ onPress, label, size = 36, light }: { onPress: () => void; label: string; size?: number; light?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      className="items-center justify-center rounded-full active:opacity-70"
      style={{ width: size, height: size, backgroundColor: light ? COLORS.pill : COLORS.ink }}
    >
      <Plus size={size * 0.5} strokeWidth={2.25} color={light ? COLORS.ink : COLORS.onButton} />
    </Pressable>
  );
}

/** Tarih geçişi: ‹  takvim simgesi, gün adı  › — beyaz hap içinde. */
export function DateNav({ label, onPrev, onNext, icon }: { label: string; onPrev: () => void; onNext: () => void; icon?: React.ReactNode }) {
  return (
    <View className="mt-5 h-12 flex-row items-center rounded-full bg-card px-1">
      <Pressable onPress={onPrev} accessibilityLabel={L("Previous day")} hitSlop={6} className="h-10 w-10 items-center justify-center active:opacity-60">
        <ChevronLeft size={20} strokeWidth={2} color={COLORS.ink} />
      </Pressable>
      <View className="flex-1 flex-row items-center justify-center">
        {icon}
        <Text className="ml-2 font-bodysemi text-base text-ink">{label}</Text>
      </View>
      <Pressable onPress={onNext} accessibilityLabel={L("Next day")} hitSlop={6} className="h-10 w-10 items-center justify-center active:opacity-60">
        <ChevronRight size={20} strokeWidth={2} color={COLORS.ink} />
      </Pressable>
    </View>
  );
}

/** Öğün simgelerinin arka plan ve simge tonları. */
export const MEAL_TONE: Record<string, { bg: string; fg: string }> = {
  kahvalti: { bg: COLORS.brandSoft, fg: COLORS.brand },
  ogle: { bg: COLORS.brandSoft, fg: COLORS.brand },
  aksam: { bg: COLORS.brandSoft, fg: COLORS.brand },
  atistirmalik: { bg: COLORS.brandSoft, fg: COLORS.brand },
};

/**
 * Özet panelleri (kalori, kilo, profil) için zemin stili. Palet `glow` açarsa panel vurgu
 * renginde hafifçe ışır; `panelGradient` verirse <PanelFill /> zemine degrade çizer.
 */
export function panelStyle() {
  const glow = COLORS.glow
    ? { shadowColor: COLORS.arc ?? COLORS.brand, shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 6 }
    : CARD_SHADOW;
  return [{ backgroundColor: COLORS.panel, overflow: "hidden" as const }, glow, COLORS.glass ? GLASS_EDGE : null];
}

export function PanelFill() {
  const g = COLORS.panelGradient;
  if (!g) return null;
  return <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} />;
}
