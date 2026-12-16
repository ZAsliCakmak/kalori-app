import { RefreshCw } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { CARD_SHADOW } from "./doc";
import { NUM } from "./kit";
import { COLORS } from "./ui";
import { Suggestion, suggestMeals } from "../lib/gemini";
import { num } from "../lib/format";
import { L } from "../lib/i18n";

/**
 * Ana sayfa: kalan kalori ve proteine göre öğün önerisi (isteyince AI'a sorulur) ve "Fındık'a sor" girişi.
 * Öneriye dokununca o öneri "Yaz" ekranına hazır gelir.
 */
export function SuggestCard({
  kcalLeft,
  proteinLeft,
  mealLabel,
  avoid,
  onPick,
  onAsk,
}: {
  kcalLeft: number;
  proteinLeft: number;
  mealLabel: string;
  avoid?: string[];
  onPick: (s: Suggestion) => void;
  onAsk: () => void;
}) {
  const [items, setItems] = useState<Suggestion[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setBusy(true);
    setError(null);
    try {
      setItems(await suggestMeals({ kcalLeft, proteinLeft, meal: mealLabel.toLocaleLowerCase(), avoid }));
    } catch (e: any) {
      setError(e?.message ?? L("That did not work"));
    } finally {
      setBusy(false);
    }
  };

  const enough = kcalLeft >= 100;
  const cap = (t: string) => t.charAt(0).toLocaleUpperCase() + t.slice(1);

  return (
    <View className="mt-4 rounded-[28px] bg-card px-5 py-4" style={CARD_SHADOW}>
      <View className="flex-row items-center">
        <Text className="flex-1 font-bodysemi text-sm" style={{ color: COLORS.brand }}>{L("Ideas for what's left")}</Text>
        {items ? (
          <Pressable onPress={load} disabled={busy} hitSlop={8} accessibilityLabel={L("New ideas")} className="h-8 w-8 items-center justify-center active:opacity-60">
            <RefreshCw size={16} strokeWidth={2} color={COLORS.muted} />
          </Pressable>
        ) : null}
      </View>
      <Text style={NUM} className="mt-1 font-display text-base text-ink">
        {enough
          ? cap(L("{kcal} kcal and {p} g protein left for {meal}", { kcal: num(kcalLeft), p: num(Math.max(0, proteinLeft)), meal: mealLabel.toLocaleLowerCase() }))
          : L("You have reached today's target.")}
      </Text>

      {items?.map((s, i) => (
        <Pressable key={i} onPress={() => onPick(s)} className={`flex-row items-center py-3 active:opacity-60 ${i ? "border-t border-line" : "mt-1"}`}>
          <View className="flex-1 pr-3">
            <Text className="font-bodymed text-base text-ink">{s.name}</Text>
            <Text className="font-body text-sm text-muted">{s.description}</Text>
          </View>
          <Text style={NUM} className="font-display text-base text-ink">{num(s.kcal)}</Text>
        </Pressable>
      ))}
      {error ? <Text className="mt-2 font-body text-sm" style={{ color: COLORS.fat }}>{error}</Text> : null}

      <View className="mt-3 flex-row">
        {!items && enough ? (
          <Pressable onPress={load} disabled={busy} className="mr-2 h-10 flex-row items-center rounded-full px-4 active:opacity-70" style={{ backgroundColor: COLORS.button }}>
            {busy ? <ActivityIndicator size="small" color={COLORS.onButton} style={{ marginRight: 6 }} /> : null}
            <Text className="font-bodysemi text-sm" style={{ color: COLORS.onButton }}>{L(busy ? "Thinking…" : "Suggest")}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={onAsk} className="h-10 flex-row items-center rounded-full bg-pill px-4 active:opacity-70">
          <Text className="font-bodysemi text-sm text-ink">{L("Ask Fındık")}</Text>
        </Pressable>
      </View>
    </View>
  );
}
