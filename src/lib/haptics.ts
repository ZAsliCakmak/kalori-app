import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { getSettings } from "./settings";

/** Küçük titreşimler. Ayarlardan kapatılabilir; web'de ve hata durumunda sessizce geçer. */
const on = () => Platform.OS !== "web" && getSettings().haptics;

/** Hafif dokunuş: su bardağı, silme, küçük işlemler */
export const tapHaptic = () => {
  if (on()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
/** Seçim değişti: sekme, seçenek, anahtar */
export const selectHaptic = () => {
  if (on()) Haptics.selectionAsync().catch(() => {});
};
/** Başarılı: besin eklendi, kaydedildi */
export const successHaptic = () => {
  if (on()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
