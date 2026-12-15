/**
 * Hazır egzersizler ve MET değerleri (Compendium of Physical Activities).
 * Yakılan kalori = MET × kilo (kg) × süre (saat).
 */
export type Intensity = 0 | 1 | 2; // hafif, orta, yoğun

export type ExerciseKind = {
  key: string;
  label: string; // İngilizce; ekranda L() ile çevrilir
  met: [number, number, number];
};

export const EXERCISES: ExerciseKind[] = [
  { key: "walk", label: "Walking", met: [3.0, 4.3, 5.0] },
  { key: "run", label: "Running", met: [7.0, 9.8, 11.5] },
  { key: "bike", label: "Cycling", met: [4.0, 6.8, 10.0] },
  { key: "swim", label: "Swimming", met: [5.8, 8.3, 9.8] },
  { key: "gym", label: "Weights", met: [3.5, 5.0, 6.0] },
  { key: "yoga", label: "Yoga", met: [2.5, 3.0, 4.0] },
  { key: "pilates", label: "Pilates", met: [2.8, 3.0, 3.8] },
  { key: "rope", label: "Jump rope", met: [8.8, 11.8, 12.3] },
  { key: "dance", label: "Dancing", met: [4.5, 5.5, 7.3] },
  { key: "football", label: "Football", met: [7.0, 8.0, 10.0] },
  { key: "basketball", label: "Basketball", met: [6.0, 6.5, 8.0] },
];

export const INTENSITIES = ["Light", "Moderate", "Hard"] as const;

export const INTENSITY_HINTS = [
  "You can talk easily.",
  "You can talk, but not sing.",
  "You can only say a few words.",
] as const;

export function exerciseKcal(kind: ExerciseKind, intensity: Intensity, minutes: number, weightKg: number): number {
  if (!(minutes > 0) || !(weightKg > 0)) return 0;
  return Math.round(kind.met[intensity] * weightKg * (minutes / 60));
}
