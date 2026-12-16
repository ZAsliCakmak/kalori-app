import { LinearGradient } from "expo-linear-gradient";
import { House, Plus, TrendingUp, UserRound, type LucideIcon } from "lucide-react-native";
import { Redirect, useRouter } from "expo-router";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mealForNow } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { LaunchScreen } from "@/components/LaunchScreen";
import { COLORS } from "@/components/ui";
import { L } from "@/lib/i18n";

const ITEMS: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: "Home", Icon: House },
  progress: { label: "Progress", Icon: TrendingUp },
  profile: { label: "Profile", Icon: UserRound },
};

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Yalnızca menüde gösterilen sekmeler (klasörde fazladan bir ekran dosyası kalsa bile menü bozulmaz).
  const shown = state.routes.filter((r) => ITEMS[r.name]);
  const focusedKey = state.routes[state.index]?.key;

  const item = (route: BottomTabBarProps["state"]["routes"][number], i: number) => {
    const focused = route.key === focusedKey;
    const cfg = ITEMS[route.name];
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={L(cfg.label)}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        }}
        className={`h-12 w-14 items-center justify-center rounded-full active:opacity-60 ${i > 0 ? "ml-1" : ""}`}
        // Seçili sekmenin zemini doğrudan kendi üzerinde: kayan ayrı bir parça olmadığı için hiçbir cihazda kaymaz.
        style={{ backgroundColor: focused ? COLORS.pill : "transparent" }}
      >
        <cfg.Icon size={24} strokeWidth={focused ? 2.25 : 1.75} color={focused ? COLORS.ink : COLORS.muted} />
      </Pressable>
    );
  };

  const bottom = Math.max(insets.bottom, 16);
  return (
    <>
      {/* Kaydırılan içerik menünün altına girerken sert kesilmesin, yumuşakça kaybolsun */}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(241,244,248,0)", "rgba(241,244,248,0.85)", COLORS.pill]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: bottom + 96 }}
      />
    <View
      pointerEvents="box-none"
      className="absolute bottom-0 left-0 right-0 flex-row items-center justify-between px-4"
      style={{ paddingBottom: bottom }}
    >
      <View
        className="flex-row rounded-full p-1"
        style={{ backgroundColor: COLORS.bar ?? COLORS.card, borderWidth: COLORS.glass ? 1 : 0, borderColor: "rgba(255,255,255,0.12)", shadowColor: "#1E2A44", shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}
      >
        {shown.map((r, i) => item(r, i))}
      </View>
      <Pressable
        accessibilityLabel={L("Add food")}
        onPress={() => router.push({ pathname: "/add", params: { meal: mealForNow() } })}
        className="h-14 w-14 items-center justify-center rounded-full active:opacity-80"
        style={{ backgroundColor: COLORS.button, shadowColor: COLORS.glow ? COLORS.button : "#1E2A44", shadowOpacity: COLORS.glow ? 0.55 : 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}
      >
        <Plus size={26} strokeWidth={2.25} color={COLORS.onButton} />
      </Pressable>
    </View>
    </>
  );
}

export default function TabsLayout() {
  const { ready, profile } = useStore();

  if (!ready) {
    return <LaunchScreen />;
  }
  if (!profile.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
