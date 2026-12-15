import * as Sharing from "expo-sharing";
import { forwardRef } from "react";
import { Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import { Mascot } from "./Mascot";
import { COLORS } from "./ui";
import { num, one } from "../lib/format";
import { L } from "../lib/i18n";

export type DayShare = {
  dateLabel: string;
  eaten: number;
  goal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterL: number;
  burned: number;
  streak: number;
};

/**
 * Paylaşılacak günlük özet kartı. Ekranın dışında çizilir, görüntüsü alınıp paylaşım menüsü açılır.
 * Sadece sayılar paylaşılır; isim ya da kilo yok.
 */
export const ShareCard = forwardRef<any, { d: DayShare }>(function ShareCard({ d }, ref) {
  const pct = Math.min(1, d.eaten / Math.max(1, d.goal));
  return (
    <View ref={ref} collapsable={false} style={{ position: "absolute", left: -10000, top: 0, width: 360, backgroundColor: COLORS.brand, borderRadius: 28, padding: 22 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text className="font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{d.dateLabel}</Text>
          <Text className="font-display" style={{ color: "#FFFFFF", fontSize: 40, lineHeight: 46 }}>
            {num(d.eaten)}
            <Text className="font-bodymed text-base" style={{ color: "rgba(255,255,255,0.8)" }}> / {num(d.goal)} kcal</Text>
          </Text>
        </View>
        <Mascot size={84} mood="cheer" />
      </View>
      <View style={{ height: 8, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.25)", marginTop: 12, overflow: "hidden" }}>
        <View style={{ width: `${pct * 100}%`, height: 8, backgroundColor: "#FFFFFF" }} />
      </View>
      <View style={{ flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 20, marginTop: 16, padding: 14 }}>
        {[
          { l: L("Protein"), v: `${num(d.protein)} g`, c: COLORS.protein },
          { l: L("Carbs"), v: `${num(d.carbs)} g`, c: COLORS.carbs },
          { l: L("Fat"), v: `${num(d.fat)} g`, c: COLORS.fat },
          { l: L("Water"), v: `${one(d.waterL)} L`, c: COLORS.protein },
        ].map((x) => (
          <View key={x.l} style={{ flex: 1 }}>
            <Text className="font-body text-xs text-muted">{x.l}</Text>
            <Text className="font-display text-base" style={{ color: COLORS.ink }}>{x.v}</Text>
            <View style={{ height: 3, width: 22, borderRadius: 3, backgroundColor: x.c, marginTop: 4 }} />
          </View>
        ))}
      </View>
      <Text className="mt-3 font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.9)" }}>
        {[d.burned ? L("{n} kcal burned", { n: num(d.burned) }) : null, d.streak ? L("{n}-day streak", { n: d.streak }) : null].filter(Boolean).join("  ·  ")}
      </Text>
    </View>
  );
});

/** Kartın görüntüsünü alıp paylaşım menüsünü açar. */
export async function shareCard(ref: React.RefObject<any>) {
  if (!ref.current) return;
  const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: L("Share my day") });
}
