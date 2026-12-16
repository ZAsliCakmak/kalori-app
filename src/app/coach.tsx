import { useRouter } from "expo-router";
import { ArrowUp, X } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Mascot } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { lastDays, macroTargets, sumEntries, todayKey, waterGoalMl } from "@/lib/calc";
import { ChatMessage, askCoach } from "@/lib/gemini";
import { L } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { GOALS } from "@/lib/types";

const STARTERS = [
  "What should I eat for dinner with what I have left?",
  "How was my week?",
  "How can I get more protein?",
  "Give me a healthy snack idea.",
];

/** Fındık'a sor: kullanıcının kendi günlüğünü bilen kısa sohbet. Mesajlar kaydedilmez. */
export default function CoachScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, entries, exercises, water, goalKcal, weights } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const scroll = useRef<any>(null);

  // Yapay zekâya gönderilen özet: isim, e-posta gibi kimlik bilgisi yok
  const context = useMemo(() => {
    const today = todayKey();
    const t = sumEntries(entries.filter((e) => e.date === today));
    const burned = exercises.filter((e) => e.date === today).reduce((s, e) => s + e.kcal, 0);
    const week = lastDays(7).map((k) => ({ k, s: sumEntries(entries.filter((e) => e.date === k)) })).filter((d) => d.s.kcal > 0);
    const avg = (f: (s: ReturnType<typeof sumEntries>) => number) => (week.length ? Math.round(week.reduce((a, d) => a + f(d.s), 0) / week.length) : 0);
    const target = macroTargets(goalKcal, profile.diet);
    return [
      `Goal: ${GOALS.find((g) => g.value === profile.goal)?.label ?? profile.goal}; weight ${profile.weight} kg, goal weight ${profile.targetWeight} kg${weights.length ? `, first logged ${weights[0].kg} kg` : ""}.`,
      `Daily target ${goalKcal} kcal; protein ${target.protein} g, carbs ${target.carbs} g, fat ${target.fat} g.`,
      profile.avoid?.length ? `Does not eat: ${profile.avoid.join(", ")}.` : "",
      `Today so far: ${Math.round(t.kcal)} kcal eaten, ${burned} kcal burned, protein ${Math.round(t.protein)} g, carbs ${Math.round(t.carbs)} g, fat ${Math.round(t.fat)} g; water ${water[today] ?? 0} of ${waterGoalMl(profile)} ml.`,
      `Today's foods: ${entries.filter((e) => e.date === today).map((e) => `${e.name} (${e.meal}, ${Math.round(e.kcal)} kcal)`).join("; ") || "none"}.`,
      `Last 7 days: ${week.length} days logged; average ${avg((s) => s.kcal)} kcal, protein ${avg((s) => s.protein)} g, carbs ${avg((s) => s.carbs)} g, fat ${avg((s) => s.fat)} g.`,
    ].filter(Boolean).join("\n");
  }, [entries, exercises, water, goalKcal, profile, weights]);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", text: question }];
    setMessages(next);
    setText("");
    setBusy(true);
    try {
      const answer = await askCoach(next, context);
      setMessages([...next, { role: "assistant", text: answer }]);
    } catch (e: any) {
      setMessages([...next, { role: "assistant", text: e?.message ?? L("That did not work") }]);
    } finally {
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center px-5 pb-3 pt-3">
        <Mascot size={44} mood="happy" />
        <View className="ml-2 flex-1">
          <Text className="font-display text-lg text-ink">{L("Ask Fındık")}</Text>
          <Text className="font-body text-xs text-muted">{L("Knows your diary. Not a doctor.")}</Text>
        </View>
        <Pressable onPress={() => router.back()} accessibilityLabel={L("Close")} hitSlop={8} className="h-10 w-10 items-center justify-center rounded-full bg-pill active:opacity-70">
          <X size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
      </View>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={scroll} className="flex-1" contentContainerClassName="grow px-5 pb-4 pt-2" keyboardShouldPersistTaps="handled">
          {messages.length === 0 ? (
            <View className="flex-1 items-center justify-center pb-6">
              <Mascot size={150} mood="happy" />
              <Text className="mt-2 text-center font-serif text-[24px] leading-8 text-ink">{L("What would you like to know?")}</Text>
              <View className="mt-5 self-stretch">
                {STARTERS.map((s) => (
                  <Pressable key={s} onPress={() => send(L(s))} className="mb-2 rounded-2xl border border-line px-4 py-3 active:opacity-60">
                    <Text className="font-bodymed text-base text-ink">{L(s)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            messages.map((m, i) =>
              m.role === "user" ? (
                <View key={i} className="mb-3 max-w-[85%] self-end rounded-2xl rounded-br-md px-4 py-3" style={{ backgroundColor: COLORS.button }}>
                  <Text className="font-bodymed text-base" style={{ color: COLORS.onButton }}>{m.text}</Text>
                </View>
              ) : (
                <View key={i} className="mb-3 max-w-[90%] flex-row items-end self-start">
                  <Mascot size={32} mood="happy" />
                  <View className="ml-2 flex-shrink rounded-2xl rounded-bl-md bg-pill px-4 py-3">
                    <Text className="font-body text-base leading-6 text-ink">{m.text}</Text>
                  </View>
                </View>
              )
            )
          )}
          {busy ? (
            <View className="mb-3 flex-row items-center self-start">
              <Mascot size={32} mood="happy" />
              <View className="ml-2 rounded-2xl bg-pill px-4 py-3">
                <ActivityIndicator size="small" color={COLORS.brand} />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View className="flex-row items-end border-t border-line px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={L("Ask anything about your eating")}
            placeholderTextColor={COLORS.muted}
            multiline
            className="max-h-28 min-h-[48px] flex-1 rounded-3xl bg-pill px-4 py-3 font-bodymed text-base text-ink"
          />
          <Pressable
            onPress={() => send(text)}
            disabled={!text.trim() || busy}
            accessibilityLabel={L("Send")}
            className="ml-2 h-12 w-12 items-center justify-center rounded-full active:opacity-70"
            style={{ backgroundColor: text.trim() && !busy ? COLORS.button : COLORS.disabled }}
          >
            <ArrowUp size={22} strokeWidth={2.25} color={text.trim() && !busy ? COLORS.onButton : COLORS.muted} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
