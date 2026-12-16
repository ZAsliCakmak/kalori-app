/**
 * Kısa onay mesajları ("Kahvaltıya eklendi" gibi). Bir eylem tamamlandığında çağrılır,
 * ekranın üstünde iki saniye görünür. Durum yönetimine karışmaz; yalnızca dinleyicilere haber verir.
 */
export type ToastKind = "success" | "info";
export type ToastMsg = { id: number; text: string; kind: ToastKind };

type Listener = (t: ToastMsg) => void;
const listeners = new Set<Listener>();
let seq = 0;

import { successHaptic, tapHaptic } from "./haptics";

export function showToast(text: string, kind: ToastKind = "success") {
  if (kind === "success") successHaptic();
  else tapHaptic();
  const msg = { id: ++seq, text, kind };
  listeners.forEach((l) => l(msg));
}

export function onToast(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
