import { Bell, Coffee, Droplet, Moon, Sun } from "lucide-react-native";
import { Pressable, Switch, Text, View } from "react-native";
import { Row } from "./doc";
import { NUM } from "./kit";
import { COLORS } from "./ui";
import { L } from "../lib/i18n";

export type ReminderKey = "breakfast" | "lunch" | "dinner" | "water";
export type ReminderState = Record<ReminderKey, { on: boolean; time: string }>;

const ITEMS: { key: ReminderKey; label: string; sub?: string; Icon: typeof Bell }[] = [
  { key: "breakfast", label: "Breakfast", Icon: Coffee },
  { key: "lunch", label: "Lunch", Icon: Sun },
  { key: "dinner", label: "Dinner", Icon: Moon },
  { key: "water", label: "Water", sub: "Every 2 hours until 20:00", Icon: Droplet },
];


/** Profil > Hatırlatıcılar: her satırda saat ve aç/kapa. */
export function Reminders({
  value,
  onToggle,
  onPickTime,
}: {
  value: ReminderState;
  onToggle: (k: ReminderKey, on: boolean) => void;
  onPickTime: (k: ReminderKey) => void;
}) {
  return (
    <>
      {ITEMS.map((it, i) => {
        const v = value[it.key];
        return (
          <Row
            key={it.key}
            first={i === 0}
            label={L(it.label)}
            sub={it.sub ? L(it.sub) : undefined}
            right={
              <View className="flex-row items-center">
                <Pressable
                  disabled={!v.on}
                  onPress={() => onPickTime(it.key)}
                  className="mr-3 h-8 items-center justify-center rounded-full bg-pill px-3 active:opacity-60"
                  style={{ opacity: v.on ? 1 : 0.45 }}
                >
                  <Text style={NUM} className="font-bodysemi text-sm text-ink">{v.time}</Text>
                </Pressable>
                <Switch
                  value={v.on}
                  onValueChange={(on) => onToggle(it.key, on)}
                  trackColor={{ true: COLORS.brand, false: COLORS.line }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={COLORS.line}
                />
              </View>
            }
          />
        );
      })}
      <View className="flex-row items-start border-t border-line py-3">
        <Text className="flex-1 font-body text-sm text-muted">
          {L("If you have already logged that meal, its reminder is skipped for the day.")}
        </Text>
      </View>
    </>
  );
}
