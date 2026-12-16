import { Heart } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { COLORS } from "./ui";
import { DayActivity, connectHealth, healthSupported, todayActivity, wasConnected } from "../lib/health";
import { num } from "../lib/format";
import { L } from "../lib/i18n";

/**
 * Egzersiz bölümündeki Apple Sağlık satırı. Sadece Apple Sağlık'ın kullanılabildiği kurulumda
 * (Expo Go dışında, iPhone'da) ve bugün seçiliyken görünür.
 */
export function HealthCard({ added, onAdd }: { added: number | null; onAdd: (kcal: number) => void }) {
  const [supported] = useState(healthSupported);
  const [connected, setConnected] = useState(false);
  const [data, setData] = useState<DayActivity | null>(null);

  const refresh = useCallback(async () => setData(await todayActivity()), []);

  useEffect(() => {
    if (!supported) return;
    wasConnected().then((c) => {
      setConnected(c);
      if (c) refresh();
    });
    // Uygulamaya geri dönülünce güncel değerleri al
    const sub = AppState.addEventListener("change", (s) => s === "active" && refresh());
    return () => sub.remove();
  }, [supported, refresh]);

  if (!supported) return null;

  const kcal = data?.activeKcal ?? 0;
  const same = added !== null && added === kcal;

  return (
    <View className="mb-2 rounded-2xl bg-pill px-4 py-3">
      <View className="flex-row items-center">
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-card">
          <Heart size={18} strokeWidth={2.25} color="#E5484D" fill="#E5484D" />
        </View>
        <View className="flex-1">
          <Text className="font-bodysemi text-base text-ink">{L("Apple Health")}</Text>
          <Text className="font-body text-sm text-muted" style={{ fontVariant: ["tabular-nums"] }}>
            {connected
              ? L("{steps} steps · {kcal} active kcal today", { steps: num(data?.steps ?? 0), kcal: num(kcal) })
              : L("Bring in today's steps and active energy.")}
          </Text>
        </View>
        {connected ? (
          <Pressable
            disabled={!kcal || same}
            onPress={() => onAdd(kcal)}
            className="h-9 items-center justify-center rounded-full px-4 active:opacity-70"
            style={{ backgroundColor: !kcal || same ? COLORS.card : COLORS.button }}
          >
            <Text className="font-bodysemi text-sm" style={{ color: !kcal || same ? COLORS.muted : COLORS.onButton }}>
              {L(same ? "Added" : added !== null ? "Update" : "Add")}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={async () => {
              if (await connectHealth()) {
                setConnected(true);
                refresh();
              }
            }}
            className="h-9 items-center justify-center rounded-full px-4 active:opacity-70"
            style={{ backgroundColor: COLORS.button }}
          >
            <Text className="font-bodysemi text-sm" style={{ color: COLORS.onButton }}>{L("Connect")}</Text>
          </Pressable>
        )}
      </View>
      {connected && added !== null ? (
        <Text className="mt-2 font-body text-xs text-muted">
          {L("Workouts you also added by hand are counted twice.")}
        </Text>
      ) : null}
    </View>
  );
}
