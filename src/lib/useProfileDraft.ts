import { useState } from "react";
import { dailyGoal, macroTargets, tdee } from "./calc";
import { useStore } from "./store";
import { Gender, Goal, Pace, Profile } from "./types";

/** Profil düzenleme ekranının ortak durumu: taslak, sınırlar, günlük hedef ve kaydetme. */
export function useProfileDraft() {
  const { profile, saveProfile, logWeight } = useStore();
  const [d, setD] = useState<Profile>({ ...profile, pace: profile.pace ?? "dengeli", diet: profile.diet ?? "Balanced", avoid: profile.avoid ?? [], waterHabit: profile.waterHabit ?? "Yes" });
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setD((p) => ({ ...p, [k]: v }));

  const bad = {
    age: !(d.age >= 13 && d.age <= 100),
    height: !(d.height >= 120 && d.height <= 230),
    weight: !(d.weight >= 30 && d.weight <= 300),
    targetWeight: !(d.targetWeight >= 30 && d.targetWeight <= 300),
  };
  const valid = !Object.values(bad).some(Boolean);
  const changed = JSON.stringify(d) !== JSON.stringify({ ...profile, pace: profile.pace ?? "dengeli", diet: profile.diet ?? "Balanced", avoid: profile.avoid ?? [], waterHabit: profile.waterHabit ?? "Yes" });

  const goal = dailyGoal(valid ? d : profile);
  const before = dailyGoal(profile);
  const maintain = tdee(valid ? d : profile);
  const macros = macroTargets(goal, d.diet);

  const save = () => {
    if (!valid) return false;
    // Kilo değiştiyse kilo geçmişine de yazılır; logWeight profili de yazdığı için önce o çağrılır
    if (d.weight !== profile.weight) logWeight(d.weight);
    saveProfile({ ...d, name: d.name.trim() });
    return true;
  };

  return { d, set, bad, valid, changed, goal, before, maintain, macros, save };
}

export type DraftSetters = {
  gender: Gender;
  goal: Goal;
  pace: Pace;
};
