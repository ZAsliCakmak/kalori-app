import { Camera, Droplet, Flame, ImagePlus, Plus, Scale, Sparkles, Star, Trophy, type LucideIcon } from "lucide-react-native";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { CARD_SHADOW, Section } from "./doc";
import { NUM } from "./kit";
import { Mascot } from "./Mascot";
import { COLORS } from "./ui";
import { day, num, one } from "../lib/format";
import { keyToDate } from "../lib/calc";
import { L } from "../lib/i18n";
import { Measurement } from "../lib/types";
import { Sheet } from "./EditParts";
import { CalendarDays, Trash2 } from "lucide-react-native";

/* ---------- Haftalık özet ---------- */

export type WeekStats = {
  logged: number; // kayıt girilen gün
  onTarget: number; // hedefin içinde kalınan gün
  avgKcal: number;
  goalKcal: number;
  lowMacro?: { name: string; avg: number; target: number }; // hedefin en çok altında kalan makro
};

function weekLine(s: WeekStats): string {
  if (!s.logged) return L("Nothing logged this week yet. One meal is a good start.");
  if (s.onTarget === s.logged) return L("Every logged day was within your target. Keep it up.");
  return L("You stayed within your target on {a} of {b} days.", { a: s.onTarget, b: s.logged });
}

export function WeeklySummary({ s }: { s: WeekStats }) {
  return (
    <View className="mt-4 rounded-[28px] bg-card px-5 py-5" style={CARD_SHADOW}>
      <View className="flex-row items-center">
        <Mascot size={52} mood="cheer" />
        <View className="ml-3 flex-1">
          <Text className="font-display text-lg text-ink">{L("Your week")}</Text>
          <Text className="font-body text-sm leading-5 text-muted">{weekLine(s)}</Text>
        </View>
      </View>
      <View className="mt-4 flex-row">
        {[
          { label: L("On target"), value: `${s.onTarget}` },
          { label: L("Average"), value: `${num(s.avgKcal)}` },
        ].map((x, i) => (
          <View key={x.label} className={`flex-1 rounded-2xl bg-pill px-3 py-3 ${i ? "ml-2" : ""}`}>
            <Text style={NUM} className="font-display text-xl text-ink">{x.value}</Text>
            <Text className="font-body text-xs text-muted">{x.label}</Text>
          </View>
        ))}
      </View>
      {s.lowMacro ? (
        <View className="mt-3 rounded-2xl px-4 py-3" style={{ backgroundColor: "#F6E9D6" }}>
          <Text className="font-bodymed text-sm text-ink">
            {L("Tip: {macro} was low, {avg} g a day against {target} g.", { macro: s.lowMacro.name, avg: num(s.lowMacro.avg), target: num(s.lowMacro.target) })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/* ---------- Lif, şeker, sodyum ---------- */

export function OtherNutrients({ fiber, sugar, sodium }: { fiber: number; sugar: number; sodium: number }) {
  const items = [
    { label: L("Fiber"), value: one(fiber), unit: "g", ref: L("aim for {n} g", { n: 25 }), good: fiber >= 25 },
    { label: L("Sugar"), value: one(sugar), unit: "g", ref: L("under {n} g", { n: 50 }), good: sugar <= 50 },
    { label: L("Sodium"), value: num(sodium), unit: "mg", ref: L("under {n} mg", { n: num(2300) }), good: sodium <= 2300 },
  ];
  return (
    <View className="mt-4 border-t border-line pt-4">
      <Text className="font-bodysemi text-sm text-muted">{L("Daily average")}</Text>
      <View className="mt-2 flex-row">
        {items.map((x) => (
          <View key={x.label} className="flex-1">
            <Text className="font-body text-sm text-muted">{x.label}</Text>
            <Text style={NUM} className="mt-0.5 font-display text-base text-ink">
              {x.value}
              <Text className="font-body text-sm text-muted"> {x.unit}</Text>
            </Text>
            <Text className="font-body text-xs" style={{ color: x.good ? COLORS.brand : COLORS.fat }}>{x.ref}</Text>
          </View>
        ))}
      </View>
      <Text className="mt-3 font-body text-xs text-muted">{L("Counted from foods that list these values.")}</Text>
    </View>
  );
}

/* ---------- Ölçüler ve fotoğraflar ---------- */

const PARTS: { key: keyof Omit<Measurement, "date">; label: string }[] = [
  { key: "waist", label: "Waist" },
  { key: "hip", label: "Hips" },
  { key: "chest", label: "Chest" },
];

export function BodyMeasurements({
  list,
  photos,
  onAdd,
  onAddPhoto,
  onPhotoPress,
}: {
  list: Measurement[];
  photos: { uri?: string; date: string }[];
  onAdd: () => void;
  onAddPhoto: () => void;
  onPhotoPress?: (uri: string) => void;
}) {
  const first = list[0];
  const last = list[list.length - 1];
  return (
    <Section
      title={L("Body measurements")}
      right={
        <Pressable onPress={onAdd} className="h-9 flex-row items-center rounded-full bg-pill px-3 active:opacity-70">
          <Plus size={16} strokeWidth={2.25} color={COLORS.ink} />
          <Text className="ml-1 font-bodysemi text-sm text-ink">{L("Measure")}</Text>
        </Pressable>
      }
    >
      <View className="mt-3 flex-row">
        {PARTS.map((p, i) => {
          const v = last?.[p.key];
          const d = v !== undefined && first?.[p.key] !== undefined && first !== last ? v - (first[p.key] as number) : 0;
          return (
            <View key={p.key} className={`flex-1 rounded-2xl bg-pill px-3 py-3 ${i ? "ml-2" : ""}`}>
              <Text className="font-body text-sm text-muted">{L(p.label)}</Text>
              <Text style={NUM} className="mt-0.5 font-display text-xl text-ink">
                {v !== undefined ? one(v) : "–"}
                <Text className="font-body text-sm text-muted"> cm</Text>
              </Text>
              {d ? (
                <Text style={[NUM, { color: d < 0 ? COLORS.brand : COLORS.carbs }]} className="mt-0.5 font-bodymed text-xs">
                  {d < 0 ? "−" : "+"}{one(Math.abs(d))} cm
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <Text className="mb-2 mt-5 font-bodysemi text-sm text-muted">{L("Progress photos")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
        <Pressable onPress={onAddPhoto} className="mx-1 h-32 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-line active:opacity-60">
          <ImagePlus size={22} strokeWidth={1.75} color={COLORS.muted} />
          <Text className="mt-1 font-bodymed text-xs text-muted">{L("Add photo")}</Text>
        </Pressable>
        {photos.map((p, i) => (
          <Pressable key={p.uri ?? i} onPress={() => p.uri && onPhotoPress?.(p.uri)} accessibilityLabel={L("Open photo")} className="mx-1 h-32 w-24 overflow-hidden rounded-2xl bg-pill active:opacity-80">
            {p.uri ? (
              <Image source={{ uri: p.uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Camera size={20} strokeWidth={1.75} color={COLORS.faint} />
              </View>
            )}
            <View className="absolute bottom-0 left-0 right-0 bg-black/40 py-1">
              <Text className="text-center font-bodymed text-[11px] text-white">{/^\d{4}-/.test(p.date) ? day(keyToDate(p.date)) : p.date}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <Text className="mb-1 mt-3 font-body text-xs text-muted">{L(photos.length ? "Tap a photo to change its date or delete it. Photos stay on this phone only." : "Photos stay on this phone only. They are not uploaded.")}</Text>
    </Section>
  );
}

/* ---------- Rozetler ---------- */

export type Badge = { key: string; label: string; done: boolean; Icon: LucideIcon; hint: string };

export const BADGE_ICONS = { Flame, Trophy, Droplet, Camera, Scale, Sparkles, Star };

/** Kazanılan rozetler renkli, kazanılmayanlar soluk ve altında nasıl kazanılacağı yazar. */
export function Badges({ list }: { list: Badge[] }) {
  const won = list.filter((b) => b.done).length;
  return (
    <Section title={L("Badges")} aside={L("{a} of {b}", { a: won, b: list.length })}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1 mb-1 mt-3">
        {list.map((b) => (
          <View key={b.key} className="mx-1 w-24 items-center">
            <View
              className="h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: b.done ? "#F6E9D6" : COLORS.pill, borderWidth: b.done ? 2 : 0, borderColor: COLORS.carbs }}
            >
              <b.Icon size={26} strokeWidth={2} color={b.done ? COLORS.carbs : COLORS.faint} />
            </View>
            <Text numberOfLines={2} className={`mt-2 text-center text-xs ${b.done ? "font-bodysemi text-ink" : "font-bodymed text-muted"}`}>{b.label}</Text>
            {!b.done ? <Text numberOfLines={2} className="mt-0.5 text-center font-body text-[11px] text-muted">{b.hint}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </Section>
  );
}

/** Fotoğrafa dokununca: büyük hali, tarihi, tarihi değiştir ve sil. */
export function PhotoSheet({ photo, onClose, onEditDate, onDelete }: { photo: { uri: string; date: string } | null; onClose: () => void; onEditDate: () => void; onDelete: () => void }) {
  return (
    <Sheet visible={!!photo} title={photo ? day(keyToDate(photo.date)) : ""} onClose={onClose}>
      {photo ? (
        <>
          <Image source={{ uri: photo.uri }} style={{ width: "100%", height: 380, borderRadius: 20, backgroundColor: COLORS.pill }} resizeMode="cover" />
          <View className="mt-4 flex-row" style={{ gap: 10 }}>
            <Pressable onPress={onEditDate} className="h-12 flex-1 flex-row items-center justify-center rounded-2xl bg-pill active:opacity-70">
              <CalendarDays size={18} strokeWidth={2} color={COLORS.ink} />
              <Text className="ml-2 font-bodysemi text-base text-ink">{L("Change date")}</Text>
            </Pressable>
            <Pressable onPress={onDelete} className="h-12 flex-1 flex-row items-center justify-center rounded-2xl active:opacity-70" style={{ backgroundColor: "#FBE7E3" }}>
              <Trash2 size={18} strokeWidth={2} color={COLORS.fat} />
              <Text className="ml-2 font-bodysemi text-base" style={{ color: COLORS.fat }}>{L("Delete")}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}
