import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Minus, Plus } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, NUM } from "@/components/kit";
import { Mascot } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { mealForNow, parseNum, round1, todayKey } from "@/lib/calc";
import { num, one } from "@/lib/format";
import { ScanResult, analyzeMeal } from "@/lib/gemini";
import { isGeminiConfigured } from "@/lib/geminiConfig";
import { useStore } from "@/lib/store";
import { ScanLoading } from "@/components/ScanLoading";
import { FormModal } from "@/components/FormModal";
import { MEALS, MealKey, mealLabel } from "@/lib/types";

import { L } from "@/lib/i18n";
import { showToast } from "@/lib/toast";

export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const { goalKcal, addEntry } = useStore();

  const [uri, setUri] = useState<string | null>(null);
  // Seçilen fotoğraf önce gösterilir; yapay zekâya ancak kullanıcı onaylayınca gider.
  const [pending, setPending] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [mult, setMult] = useState(1);
  // Kullanıcının gramını düzelttiği kalem (sırası); kalori ve makrolar orantılı güncellenir.
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [meal, setMeal] = useState<MealKey>(
    MEALS.some((m) => m.key === params.meal) ? (params.meal as MealKey) : mealForNow()
  );

  const pick = async (source: "camera" | "library") => {
    setError(null);
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      quality: 0.4,
      base64: true,
    };
    let res: ImagePicker.ImagePickerResult;
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError(L("Camera access is needed to take a photo."));
        return;
      }
      res = await ImagePicker.launchCameraAsync(options);
    } else {
      res = await ImagePicker.launchImageLibraryAsync(options);
    }
    const asset = res.canceled ? null : res.assets?.[0];
    if (!asset?.base64) return;

    setUri(asset.uri);
    setPending(asset.base64);
    setResult(null);
    setMult(1);
  };

  const analyze = async () => {
    if (!pending) return;
    setError(null);
    setLoading(true);
    try {
      const r = await analyzeMeal(pending);
      if (r.items.length === 0) setError(L("No food found in that photo. Try another one."));
      else {
        setResult(r);
        setPending(null);
      }
    } catch (e: any) {
      setError(L(e?.message ?? "The photo could not be analyzed."));
    } finally {
      setLoading(false);
    }
  };

  const total = (result?.items ?? []).reduce(
    (t, i) => ({
      grams: t.grams + i.grams * mult,
      kcal: t.kcal + i.kcal * mult,
      protein: t.protein + i.protein * mult,
      carbs: t.carbs + i.carbs * mult,
      fat: t.fat + i.fat * mult,
    }),
    { grams: 0, kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const setItemGrams = (idx: number, shown: number) => {
    if (!result) return;
    const items = result.items.map((i, n) => {
      if (n !== idx || i.grams <= 0) return i;
      const f = shown / mult / i.grams;
      return { ...i, grams: i.grams * f, kcal: i.kcal * f, protein: i.protein * f, carbs: i.carbs * f, fat: i.fat * f };
    });
    setResult({ ...result, items });
  };

  const confirm = () => {
    if (!result) return;
    addEntry({
      date: params.date || todayKey(),
      meal,
      name: result.name,
      grams: Math.round(total.grams),
      kcal: round1(total.kcal),
      protein: round1(total.protein),
      carbs: round1(total.carbs),
      fat: round1(total.fat),
      ai: true,
    });
    showToast(L("Added to {meal}", { meal: L(mealLabel(meal)) }));
    if (router.canDismiss()) router.dismissAll();
  };

  const TITLE = "font-serif text-[26px] leading-[34px] text-ink";
  const H2 = "font-display text-lg text-ink";
  const LINK = "mb-3 flex-row items-center rounded-2xl border-[1.5px] border-line px-5 active:opacity-60";
  const macros = [
    { label: "Protein", value: total.protein, color: COLORS.protein },
    { label: "Carbs", value: total.carbs, color: COLORS.carbs },
    { label: "Fat", value: total.fat, color: COLORS.fat },
  ];
  const macroKcal = total.protein * 4 + total.carbs * 4 + total.fat * 9;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="grow px-6 pb-8">
        {!isGeminiConfigured && !result ? (
          <View className="mt-8">
            <Text className={TITLE}>{L("Photo logging is not set up yet")}</Text>
            <Text className="mt-3 font-body text-base leading-6 text-ink">
              {L("Get a free key from aistudio.google.com/apikey and paste it into src/lib/geminiConfig.ts.")}
            </Text>
          </View>
        ) : (
          <>
            {loading && uri ? (
              <ScanLoading uri={uri} />
            ) : uri ? (
              <Image source={{ uri }} className={`mt-3 w-full rounded-2xl bg-pill ${pending && !loading && !error ? "h-80" : "h-56"}`} resizeMode="cover" />
            ) : null}

            {pending && !loading && !error && !result ? (
              <>
                <Text className={`mt-5 ${TITLE}`}>{L("Is this the right photo?")}</Text>
                <Text className="mt-2 font-body text-base leading-6 text-ink">
                  {L("Check the photo before it is analyzed. If it is not the plate you meant, pick another one.")}
                </Text>
              </>
            ) : loading && uri ? null : !result ? (
              <View className={uri ? "items-center" : "flex-1 items-center justify-center"}>
                <View className={uri ? "mt-2" : ""}>
                  {loading ? <Mascot size={136} clip="thinking" /> : <Mascot size={136} mood={error ? "oops" : "photo"} />}
                </View>
                <Text className={`mt-2 text-center ${TITLE}`}>
                  {L(loading ? "Looking at your plate" : error ? "That did not work" : "Log a meal from a photo")}
                </Text>
                <Text className="mt-3 text-center font-body text-base leading-6 text-ink">
                  {loading
                    ? L("This usually takes a few seconds.")
                    : error ?? L("Take a picture of your plate. I will estimate what is on it and how many calories it has.")}
                </Text>
              </View>
            ) : (
              <>
                <Text className={`mt-6 ${TITLE}`}>{result.name}</Text>
                {result.description ? <Text className="mt-1 font-body text-sm text-muted">{result.description}</Text> : null}

                <Text className="mt-6 font-bodysemi text-ink" style={{ fontSize: 56, lineHeight: 64, fontVariant: ["tabular-nums"] }}>
                  {num(total.kcal)}
                  <Text className="font-bodymed text-xl text-muted"> kcal</Text>
                </Text>
                <Text style={NUM} className="mt-1 font-body text-sm text-muted">
                  {L("An estimate from the photo, about {pct}% of your daily target.", { pct: Math.round((total.kcal / goalKcal) * 100) })}
                </Text>

                <View className="mt-6 h-2 flex-row overflow-hidden rounded-full bg-pill">
                  {macroKcal > 0
                    ? macros.map((m, i) => (
                        <View key={m.label} style={{ flex: m.value * (m.label === "Fat" ? 9 : 4), backgroundColor: m.color, marginRight: i < 2 ? 3 : 0 }} />
                      ))
                    : null}
                </View>
                <View className="mt-4 flex-row">
                  {macros.map((m) => (
                    <View key={m.label} className="flex-1">
                      <Text style={NUM} className="font-bodysemi text-xl text-ink">
                        {Math.round(m.value)}
                        <Text className="font-body text-sm text-muted"> g</Text>
                      </Text>
                      <Text className="mt-1 font-body text-sm text-muted">{L(m.label)}</Text>
                    </View>
                  ))}
                </View>

                <Text className={`mt-8 ${H2}`}>{L("What I see")}</Text>
                <Text className="mb-4 mt-1 font-body text-sm text-muted">{L("Tap an item to change its amount.")}</Text>
                {result.items.map((i, idx) => (
                  <Pressable key={idx} onPress={() => setEditIdx(idx)} accessibilityLabel={`${i.name}, ${L("Edit amount")}`} className="mb-3 flex-row items-center rounded-tile bg-pill px-5 active:opacity-70" style={{ minHeight: 64 }}>
                    <View className="flex-1 py-3 pr-3">
                      <Text className="font-bodymed text-base text-ink" numberOfLines={1}>{i.name}</Text>
                      <Text style={NUM} className="mt-1 font-body text-sm text-muted">{L("about {g} g", { g: Math.round(i.grams * mult) })}</Text>
                    </View>
                    <Text style={NUM} className="font-bodysemi text-base text-ink">{num(i.kcal * mult)} kcal</Text>
                  </Pressable>
                ))}

                <Text className={`mb-4 mt-5 ${H2}`}>{L("How much did you eat?")}</Text>
                <View className="h-16 flex-row items-center rounded-2xl bg-pill px-2">
                  <Pressable onPress={() => setMult((m) => Math.max(0.25, m - 0.25))} accessibilityLabel={L("Less")} className="h-12 w-12 items-center justify-center rounded-full bg-card active:opacity-60">
                    <Minus size={20} strokeWidth={2} color={COLORS.ink} />
                  </Pressable>
                  <Text style={NUM} className="flex-1 text-center font-bodysemi text-lg text-ink">
                    {L("{pct}% of the plate", { pct: Math.round(mult * 100) })}
                  </Text>
                  <Pressable onPress={() => setMult((m) => Math.min(3, m + 0.25))} accessibilityLabel={L("More")} className="h-12 w-12 items-center justify-center rounded-full bg-card active:opacity-60">
                    <Plus size={20} strokeWidth={2} color={COLORS.ink} />
                  </Pressable>
                </View>

                <Text className={`mb-4 mt-8 ${H2}`}>{L("Which meal?")}</Text>
                <View className="flex-row flex-wrap">
                  {MEALS.map((m) => (
                    <Pressable key={m.key} onPress={() => setMeal(m.key)} className={`mb-2 mr-2 h-10 justify-center rounded-sm2 px-4 ${meal === m.key ? "bg-solid" : "bg-pill"}`}>
                      <Text className="font-bodymed text-sm" style={{ color: meal === m.key ? COLORS.onButton : COLORS.muted }}>{L(m.label)}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {!loading ? (
              <View className="mt-8">
                {result || error || pending ? (
                  <Pressable onPress={() => pick("camera")} className={LINK} style={{ minHeight: 56 }}>
                    <Text className="flex-1 font-bodymed text-base text-ink">{L("Take another photo")}</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => pick("library")} className={LINK} style={{ minHeight: 56 }}>
                  <Text className="flex-1 font-bodymed text-base text-ink">{L(pending ? "Choose another from your library" : "Choose from your library")}</Text>
                </Pressable>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <FormModal
        visible={editIdx !== null}
        title={editIdx !== null && result?.items[editIdx] ? result.items[editIdx].name : L("Edit amount")}
        fields={[{
          key: "grams", label: L("New amount"), unit: "g", numeric: true, required: true,
          validate: (v) => /^\d+(?:[.,]\d)?$/.test(v) && parseNum(v) > 0,
        }]}
        initial={{ grams: editIdx !== null && result?.items[editIdx] ? String(Math.round(result.items[editIdx].grams * mult)) : "" }}
        onClose={() => setEditIdx(null)}
        onSubmit={({ grams }) => { if (editIdx !== null) setItemGrams(editIdx, parseNum(grams)); setEditIdx(null); }}
      />

      <View className="flex-row items-center px-6 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Pressable onPress={() => router.back()} accessibilityLabel={L("Back")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
          <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
        <View className="flex-1">
          {result ? (
            <Button label={L("Add to {meal}", { meal: L(mealLabel(meal)) })} onPress={confirm} />
          ) : pending ? (
            <Button label={L(loading ? "Analyzing…" : "Analyze this photo")} onPress={analyze} disabled={loading} />
          ) : (
            <Button label={L("Take a photo")} onPress={() => pick("camera")} disabled={loading || !isGeminiConfigured} />
          )}
        </View>
      </View>
    </View>
  );
}
