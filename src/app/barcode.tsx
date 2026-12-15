import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/kit";
import { Mascot } from "@/components/Mascot";
import { COLORS } from "@/components/ui";
import { getByBarcode } from "@/lib/api";
import { useStore } from "@/lib/store";

import { L } from "@/lib/i18n";

export default function BarcodeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const { selectFood } = useStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lock = useRef(false);

  const onScan = async (code: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const food = await getByBarcode(code);
      if (food) {
        selectFood(food);
        router.replace({ pathname: "/food", params: { meal: params.meal, date: params.date } });
        return;
      }
      setMessage(L("No nutrition data found for barcode {code}.", { code }));
    } catch {
      setMessage(L("Could not look that up. Check your connection."));
    }
    setBusy(false);
    setTimeout(() => (lock.current = false), 2000);
  };

  const TITLE = "font-serif text-[26px] leading-[34px] text-ink";
  const H2 = "font-display text-lg text-ink";
  const granted = !!permission?.granted;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="flex-1 px-6">
        {!permission ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={COLORS.ink} />
          </View>
        ) : !granted ? (
          <View className="flex-1 items-center justify-center">
            <Mascot size={136} mood="search" />
            <Text className={`mt-2 text-center ${TITLE}`}>{L("Scan a barcode")}</Text>
            <Text className="mt-3 text-center font-body text-base leading-6 text-ink">
              {L("Camera access is needed to read the barcode on a package. Nothing is saved from the camera.")}
            </Text>
          </View>
        ) : (
          <>
            <Text className={`mt-3 ${TITLE}`}>{L("Scan a barcode")}</Text>
            <Text className="mt-1 font-body text-sm text-muted" style={{ minHeight: 40 }}>
              {busy ? L("Looking it up…") : message ?? L("Point the camera at the barcode on the package.")}
            </Text>
            <View className="mb-4 mt-3 flex-1 overflow-hidden rounded-panel bg-pill">
              <CameraView
                style={{ flex: 1 }}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
                onBarcodeScanned={({ data }) => onScan(data)}
              />
            </View>
          </>
        )}
      </View>

      <View className="flex-row items-center px-6 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Pressable onPress={() => router.back()} accessibilityLabel={L("Back")} className="mr-3 h-14 w-14 items-center justify-center rounded-2xl bg-pill active:opacity-70">
          <ArrowLeft size={20} strokeWidth={2} color={COLORS.ink} />
        </Pressable>
        <View className="flex-1">
          {permission && !granted ? <Button label={L("Allow camera")} onPress={requestPermission} /> : null}
        </View>
      </View>
    </View>
  );
}
