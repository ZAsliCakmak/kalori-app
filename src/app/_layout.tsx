import "../../global.css";

import { Quicksand_500Medium, Quicksand_600SemiBold, Quicksand_700Bold } from "@expo-google-fonts/quicksand";
import { Fraunces_500Medium } from "@expo-google-fonts/fraunces";
import { useFonts } from "expo-font";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { COLORS } from "@/components/ui";
import { setLang, deviceLang } from "@/lib/i18n";
import { StoreProvider, useStore } from "@/lib/store";
import { ToastHost } from "@/components/Toast";
import { LaunchScreen } from "@/components/LaunchScreen";
import { ReduceMotion, ReducedMotionConfig } from "react-native-reanimated";
import { useSettings } from "@/lib/settings";

/** Arayüz dilini profildeki seçime (yoksa cihaz diline) ayarlar; ekranlardan önce çalışır. */
function Localized({ children }: { children: React.ReactNode }) {
  const { profile } = useStore();
  setLang(profile.lang ?? deviceLang());
  return <>{children}</>;
}

const isDarkBg = (() => {
  const h = COLORS.bg.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
})();

export default function RootLayout() {
  const settings = useSettings();
  const [fontsLoaded] = useFonts({ Quicksand_500Medium, Quicksand_600SemiBold, Quicksand_700Bold, Fraunces_500Medium });
  if (!fontsLoaded) return <LaunchScreen />;

  return (
    <StoreProvider>
      {/* Ayarlardaki "Animasyonları azalt" tüm geçişleri kapatır; kapalıysa iPhone ayarı geçerli */}
      <ReducedMotionConfig mode={settings.reduceMotion ? ReduceMotion.Always : ReduceMotion.System} />
      {/* Koyu zeminli paletlerde durum çubuğu açık renk olur */}
      <StatusBar style={isDarkBg ? "light" : "dark"} />
      <Localized>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.bg } }} />
        <ToastHost />
      </Localized>
    </StoreProvider>
  );
}
