import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { updateSettings, useSettings } from "@/lib/settings";
import { selectHaptic } from "@/lib/haptics";
import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { CARD_SHADOW, GroupLabel, Page, Row, Segmented } from "@/components/doc";
import { FormModal } from "@/components/FormModal";
import { NUM } from "@/components/kit";
import { ReminderKey, Reminders, ReminderState } from "@/components/Reminders";
import { DEFAULT_REMINDERS, askPermission, loadReminders, saveReminders, syncReminders } from "@/lib/reminders";
import { todayKey } from "@/lib/calc";
import { COLORS } from "@/components/ui";
import { macroSplit, macroTargets, parseNum, streak, tdee } from "@/lib/calc";
import { diaryCsv } from "@/lib/diaryCsv";
import { num, one } from "@/lib/format";
import { useStore } from "@/lib/store";
import { GOALS } from "@/lib/types";

import { L, getLang, locale, type Lang } from "@/lib/i18n";

export default function ProfileScreen() {
  const router = useRouter();
  const store = useStore();
  const { profile, entries, goalKcal, saveProfile, logWeight } = store;
  const [exporting, setExporting] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [reminders, setReminders] = useState<ReminderState>(DEFAULT_REMINDERS);
  const [timeFor, setTimeFor] = useState<ReminderKey | null>(null);
  const settings = useSettings();
  const toggle = (label: string, sub: string, icon: React.ReactNode, value: boolean, onChange: (v: boolean) => void) => (
    <Row
      icon={icon ?? undefined}
      label={label}
      sub={sub}
      right={
        <Switch
          value={value}
          onValueChange={(v) => {
            onChange(v);
            selectHaptic();
          }}
          trackColor={{ true: COLORS.brand, false: COLORS.line }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={COLORS.line}
        />
      }
    />
  );
  useEffect(() => {
    loadReminders().then(setReminders);
  }, []);
  const updateReminders = async (next: ReminderState) => {
    setReminders(next);
    await saveReminders(next);
    const today = todayKey();
    await syncReminders(next, new Set(store.entries.filter((e) => e.date === today).map((e) => e.meal)));
  };
  const [weightOpen, setWeightOpen] = useState(false);

  async function exportDiary() {
    if (exporting || !store.diaryReady) return;
    setExporting(true);
    try {
      const csv = diaryCsv(store);
      if (!csv) {
        Alert.alert(L("Your diary is empty"), L("Log something first, then export."));
        return;
      }
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(L("File sharing is not available on this device."));
        return;
      }
      const file = new File(Paths.cache, `kalori-gunlugu-${Date.now()}.csv`);
      file.create();
      file.write(csv);
      await Sharing.shareAsync(file.uri, {
        mimeType: "text/csv",
        UTI: "public.comma-separated-values-text",
        dialogTitle: L("Share diary as CSV"),
      });
    } catch {
      Alert.alert(L("Could not export the CSV"), L("Try again."));
    } finally {
      setExporting(false);
    }
  }

  const targets = macroTargets(goalKcal, profile.diet);
  const split = macroSplit(profile.diet);
  const delta = goalKcal - tdee(profile);
  const toGo = profile.targetWeight - profile.weight;
  const goalLabel = GOALS.find((g) => g.value === profile.goal)?.label ?? "";
  const loggedDays = new Set(entries.map((e) => e.date)).size;

  const macros = [
    { label: L("Protein"), grams: targets.protein, pct: split.protein, color: COLORS.protein },
    { label: L("Carbs"), grams: targets.carbs, pct: split.carbs, color: COLORS.carbs },
    { label: L("Fat"), grams: targets.fat, pct: split.fat, color: COLORS.fat },
  ];

  const CARD = "rounded-[28px] bg-card px-5";
  const initial = (profile.name || "?").trim().charAt(0).toLocaleUpperCase(locale());

  return (
    <Page title={L("Profile")} footer={<Text className="mt-6 px-2 font-body text-sm text-muted">{L("Version 1.0. Food data from Open Food Facts.")}</Text>}>
      {/* Kişi kartı ve sayılar: yeşil özet kartı; dokununca ad düzenlenir */}
      <View className="mt-5 overflow-hidden rounded-[28px]" style={{ backgroundColor: COLORS.brand, ...CARD_SHADOW }}>
        <Pressable onPress={() => setNameOpen(true)} accessibilityRole="button" className="flex-row items-center px-5 pb-4 pt-5 active:opacity-80">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-card">
            <Text className="font-display text-2xl" style={{ color: COLORS.brand }}>{initial}</Text>
          </View>
          <View className="ml-4 flex-1">
            <Text className="font-bodymed text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{L("Goal: {goal}", { goal: L(goalLabel).toLocaleLowerCase(locale()) })}</Text>
            <Text className="font-display text-xl" style={{ color: "#FFFFFF" }} numberOfLines={1}>{profile.name || L("Add your name")}</Text>
          </View>
          <ChevronRight size={20} strokeWidth={2} color="rgba(255,255,255,0.8)" />
        </Pressable>
        <View className="mx-3 mb-3 flex-row rounded-3xl bg-card px-4 py-4">
          {[
            { label: L("Day streak"), value: String(streak(entries)) },
            { label: L("Foods logged"), value: num(entries.length) },
            { label: L("Days logged"), value: String(loggedDays) },
          ].map((x, i) => (
            <View key={x.label} className={`flex-1 ${i > 0 ? "border-l border-line pl-4" : ""}`}>
              <Text style={NUM} className="font-display text-xl text-ink">{x.value}</Text>
              <Text className="mt-0.5 font-body text-sm text-muted">{x.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <GroupLabel>{L("Goals & tracking")}</GroupLabel>
      <View className={CARD} style={CARD_SHADOW}>
        <Row first label={L("Current weight")} value={`${one(profile.weight)} kg`} chevron onPress={() => setWeightOpen(true)} />
        <Row
          label={L("Goal weight")}
          sub={toGo === 0 ? L("You are there") : L("{kg} kg to go", { kg: one(Math.abs(toGo)) })}
          value={`${one(profile.targetWeight)} kg`}
        />
        <Row
          label={L("Daily target")}
          sub={delta === 0 ? L("At maintenance") : L(delta < 0 ? "{n} kcal below maintenance" : "{n} kcal above maintenance", { n: num(Math.abs(delta)) })}
          value={`${num(goalKcal)} kcal`}
        />
        <View className="border-t border-line py-4">
          <View className="h-2 flex-row overflow-hidden rounded-full">
            {macros.map((m, i) => (
              <View key={m.label} style={{ flex: m.pct, backgroundColor: m.color, marginRight: i < 2 ? 3 : 0 }} />
            ))}
          </View>
          <View className="mt-3 flex-row">
            {macros.map((m) => (
              <View key={m.label} className="flex-1">
                <Text className="font-body text-sm text-muted">{m.label}</Text>
                <Text style={NUM} className="mt-0.5 font-display text-base text-ink">
                  {m.grams}
                  <Text className="font-body text-sm text-muted"> g, {L("{pct}%", { pct: Math.round(m.pct * 100) })}</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
        <Row label={L("Change goals and details")} chevron onPress={() => router.push("/edit-profile")} />
      </View>

      <GroupLabel>{L("Reminders")}</GroupLabel>
      <View className={CARD} style={CARD_SHADOW}>
        <Reminders
          value={reminders}
          onToggle={async (k, on) => {
            if (on && !(await askPermission())) {
              Alert.alert(L("Notifications are off"), L("Allow notifications for this app in Settings to get reminders."));
              return;
            }
            updateReminders({ ...reminders, [k]: { ...reminders[k], on } });
          }}
          onPickTime={setTimeFor}
        />
      </View>

      <GroupLabel>{L("Settings")}</GroupLabel>
      <View className={CARD} style={CARD_SHADOW}>
        <View className="flex-row items-center py-3">
          <Text className="flex-1 font-bodymed text-base text-ink">{L("Language")}</Text>
          <View style={{ width: 170 }}>
            <Segmented
              className=""
              onCard
              options={[
                { value: "en" as Lang, label: "English" },
                { value: "tr" as Lang, label: "Türkçe" },
              ]}
              value={getLang()}
              onChange={(v) => saveProfile({ ...profile, lang: v })}
            />
          </View>
        </View>
        {toggle(L("Vibration"), L("A light tap when you log or choose something"), null, settings.haptics, (v) => updateSettings({ haptics: v }))}
        {toggle(L("Reduce animations"), L("Numbers and lists change without motion"), null, settings.reduceMotion, (v) => updateSettings({ reduceMotion: v }))}
        {toggle(L("Reminder sound"), L("Reminders play a sound"), null, settings.reminderSound, (v) => {
          updateSettings({ reminderSound: v });
          updateReminders(reminders);
        })}
        <Row
          label={L(!store.diaryReady ? "Loading your diary…" : exporting ? "Preparing the CSV…" : "Export diary as CSV")}
          chevron
          onPress={store.diaryReady && !exporting ? exportDiary : undefined}
        />
      </View>

      <FormModal
        visible={timeFor !== null}
        title={L("Reminder time")}
        fields={[{ key: "time", label: L("Time"), placeholder: "09:00", required: true, validate: (t) => /^([01]?\d|2[0-3])[:.][0-5]\d$/.test(t) }]}
        initial={{ time: timeFor ? reminders[timeFor].time : "" }}
        onClose={() => setTimeFor(null)}
        onSubmit={({ time }) => {
          if (!timeFor) return;
          const [h, m] = time.replace(".", ":").split(":");
          updateReminders({ ...reminders, [timeFor]: { ...reminders[timeFor], time: `${h.padStart(2, "0")}:${m}` } });
        }}
      />
      <FormModal
        visible={nameOpen}
        title={L("Your name")}
        fields={[{ key: "name", label: L("Name"), placeholder: L("Your name") }]}
        initial={{ name: profile.name }}
        onClose={() => setNameOpen(false)}
        onSubmit={(v) => saveProfile({ ...profile, name: (v.name ?? "").trim() })}
      />
      <FormModal
        visible={weightOpen}
        title={L("Today's weight")}
        fields={[{ key: "kg", label: L("Weight"), unit: "kg", numeric: true, required: true }]}
        initial={{ kg: one(profile.weight) }}
        onClose={() => setWeightOpen(false)}
        onSubmit={(v) => {
          const kg = parseNum(v.kg);
          if (kg >= 30 && kg <= 300) logWeight(kg);
        }}
      />
    </Page>
  );
}
