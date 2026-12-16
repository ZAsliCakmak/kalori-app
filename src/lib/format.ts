import { L, getLang, locale } from "./i18n";

/** Seçili dile göre sayı, tarih ve selam biçimleri (İngilizce: 2,160 · 74.2 / Türkçe: 2.160 · 74,2). */
export const num = (n: number) => Math.round(n).toLocaleString(locale());
export const one = (n: number) => (getLang() === "tr" ? n.toFixed(1).replace(".", ",") : n.toFixed(1));
export const day = (d: Date) => d.toLocaleDateString(locale(), { month: "short", day: "numeric" });
export const longDay = (d: Date) => d.toLocaleDateString(locale(), { weekday: "long", month: "long", day: "numeric" });
export const weekday = (d: Date) => d.toLocaleDateString(locale(), { weekday: "short" });
export function greeting(): string {
  const h = new Date().getHours();
  return L(h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
}
