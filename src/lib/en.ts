/** İngilizce arayüz için sayı, tarih ve selam biçimleri. */
export const num = (n: number) => Math.round(n).toLocaleString("en-US");
export const one = (n: number) => n.toFixed(1);
export const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const longDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
export function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
