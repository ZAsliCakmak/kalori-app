import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Text, View } from "react-native";
import { dailyGoal, resizePortion, todayKey } from "./calc";
import { isFirebaseConfigured } from "./firebaseConfig";
import { Entry, Exercise, Food, Measurement, MyMeal, Profile, WeightLog } from "./types";
import { L } from "./i18n";
import { showToast } from "./toast";
import { selectHaptic, tapHaptic } from "./haptics";

/**
 * Firestore yapısı:
 *   users/{uid}                  → { profile, favorites, water: { "YYYY-MM-DD": ml } }
 *   users/{uid}/entries/{id}     → besin kayıtları
 *   users/{uid}/exercises/{id}   → egzersiz kayıtları
 *   users/{uid}/weights/{date}   → kilo kayıtları
 *   users/{uid}/measurements/{date} → vücut ölçüleri
 *   (öğünlerim users/{uid} belgesindeki "meals" dizisinde)
 */

export const DEFAULT_PROFILE: Profile = {
  name: "",
  gender: "erkek",
  age: 25,
  height: 175,
  weight: 75,
  targetWeight: 72,
  activity: 1.375,
  goal: "ver",
  onboarded: false,
};

type Store = {
  ready: boolean;
  diaryReady: boolean;
  profile: Profile;
  goalKcal: number;
  entries: Entry[];
  exercises: Exercise[];
  weights: WeightLog[];
  water: Record<string, number>;
  favorites: Food[];
  myMeals: MyMeal[];
  measurements: Measurement[];
  saveMyMeal: (name: string, items: MyMeal["items"]) => void;
  removeMyMeal: (id: string) => void;
  addMeasurement: (m: Measurement) => void;
  selectedFood: Food | null;
  selectFood: (f: Food | null) => void;
  addEntry: (e: Omit<Entry, "id">) => void;
  updateGrams: (entry: Entry, grams: number) => void;
  removeEntry: (id: string) => void;
  addExercise: (e: Omit<Exercise, "id">) => void;
  removeExercise: (id: string) => void;
  logWeight: (kg: number) => void;
  addWater: (date: string, deltaMl: number) => void;
  toggleFavorite: (f: Food) => void;
  saveProfile: (p: Profile) => void;
};

const Ctx = createContext<Store | null>(null);

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-bg px-8">
      <Text className="text-center text-lg font-bold text-ink">{title}</Text>
      <Text className="mt-2 text-center text-sm text-slate-500">{body}</Text>
    </View>
  );
}

function messageFor(e: any): string {
  const code = String(e?.code ?? "");
  if (code.includes("operation-not-allowed") || code.includes("admin-restricted"))
    return L("Enable Anonymous sign-in in Firebase Console under Authentication, Sign-in method.");
  if (code.includes("permission-denied"))
    return L("Firestore security rules are blocking access. Update the rules as described in the README.");
  if (code.includes("network")) return L("Check your internet connection.");
  return e?.message ?? L("Unknown error");
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function FirebaseStore({ children }: { children: React.ReactNode }) {
  // firebase.ts yalnızca yapılandırma tamamsa yüklenir
  const { auth, db } = require("./firebase") as typeof import("./firebase");

  const [uid, setUid] = useState<string | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);
  const [entriesLoaded, setEntriesLoaded] = useState(false);
  const [exercisesLoaded, setExercisesLoaded] = useState(false);
  const [weightsLoaded, setWeightsLoaded] = useState(false);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [favorites, setFavorites] = useState<Food[]>([]);
  const [water, setWater] = useState<Record<string, number>>({});
  const [entries, setEntries] = useState<Entry[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [myMeals, setMyMeals] = useState<MyMeal[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [selectedFood, selectFood] = useState<Food | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Giriş ve okuma hataları uygulamayı durdurur (veri olmadan devam edilemez)
  const fail = useCallback((e: any) => setError(messageFor(e)), []);
  // Yazma hataları sadece kısa bir bildirim gösterir; uygulama kullanılmaya devam eder
  const failWrite = useCallback((e: any) => {
    console.log("[Firestore] yazma hatası:", e?.code ?? e?.message ?? e);
    showToast(L("Could not save. {reason}", { reason: messageFor(e) }), "info");
  }, []);

  // Anonim giriş
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (user) setUid(user.uid);
        else signInAnonymously(auth).catch(fail);
      }),
    [auth, fail]
  );

  // Canlı dinleyiciler
  useEffect(() => {
    if (!uid) return;
    const byId = <T extends { id: string }>(a: T, b: T) => a.id.localeCompare(b.id);
    const unsubs = [
      onSnapshot(
        doc(db, "users", uid),
        (snap) => {
          const d = snap.data() ?? {};
          if (d.profile) setProfile({ ...DEFAULT_PROFILE, ...d.profile });
          setFavorites(Array.isArray(d.favorites) ? d.favorites : []);
          setMyMeals(Array.isArray(d.meals) ? d.meals : []);
          setWater(d.water ?? {});
          setUserLoaded(true);
        },
        fail
      ),
      onSnapshot(
        collection(db, "users", uid, "entries"),
        (snap) => {
          setEntries(
            snap.docs.map((x) => ({ ...(x.data() as Omit<Entry, "id">), id: x.id })).sort(byId)
          );
          setEntriesLoaded(true);
        },
        fail
      ),
      onSnapshot(
        collection(db, "users", uid, "exercises"),
        (snap) => {
          setExercises(
            snap.docs.map((x) => ({ ...(x.data() as Omit<Exercise, "id">), id: x.id })).sort(byId)
          );
          setExercisesLoaded(true);
        },
        fail
      ),
      onSnapshot(
        collection(db, "users", uid, "weights"),
        (snap) => {
          setWeights(
            snap.docs
              .map((x) => x.data() as WeightLog)
              .sort((a, b) => a.date.localeCompare(b.date))
          );
          setWeightsLoaded(true);
        },
        fail
      ),
      onSnapshot(
        collection(db, "users", uid, "measurements"),
        (snap) => setMeasurements(snap.docs.map((x) => x.data() as Measurement).sort((a, b) => a.date.localeCompare(b.date))),
        fail
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [uid, db, fail]);

  const addEntry = useCallback(
    (e: Omit<Entry, "id">) => {
      if (!uid) return;
      setDoc(doc(db, "users", uid, "entries", newId()), e).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const updateGrams = useCallback(
    (entry: Entry, grams: number) => {
      if (!uid || entry.quick || !(entry.grams > 0) || !Number.isFinite(grams) || grams <= 0) return;
      updateDoc(doc(db, "users", uid, "entries", entry.id), resizePortion(entry, grams)).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const removeEntry = useCallback(
    (id: string) => {
      if (!uid) return;
      tapHaptic();
      deleteDoc(doc(db, "users", uid, "entries", id)).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const addExercise = useCallback(
    (e: Omit<Exercise, "id">) => {
      if (!uid) return;
      setDoc(doc(db, "users", uid, "exercises", newId()), e).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const removeExercise = useCallback(
    (id: string) => {
      if (!uid) return;
      tapHaptic();
      deleteDoc(doc(db, "users", uid, "exercises", id)).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const saveProfile = useCallback(
    (p: Profile) => {
      if (!uid) return;
      setProfile(p);
      setDoc(doc(db, "users", uid), { profile: p }, { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const logWeight = useCallback(
    (kg: number) => {
      if (!uid || kg <= 0) return;
      const date = todayKey();
      setDoc(doc(db, "users", uid, "weights", date), { date, kg }).catch(failWrite);
      saveProfile({ ...profile, weight: kg });
    },
    [uid, db, failWrite, profile, saveProfile]
  );

  const addWater = useCallback(
    (date: string, deltaMl: number) => {
      if (!uid) return;
      // Sıfırın altına inmesin
      if (deltaMl < 0 && (water[date] ?? 0) + deltaMl < 0) return;
      tapHaptic();
      // increment: art arda hızlı basışlar sunucuda toplanır, hiçbiri kaybolmaz
      setDoc(doc(db, "users", uid), { water: { [date]: increment(deltaMl) } }, { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite, water]
  );

  const toggleFavorite = useCallback(
    (f: Food) => {
      if (!uid) return;
      // Listeyi baştan yazmak yerine sadece bu besini ekle/çıkar; aynı anda yapılan değişiklikler kaybolmaz
      selectHaptic();
      const stored = favorites.find((x) => x.id === f.id);
      const change = stored ? arrayRemove(stored) : arrayUnion(JSON.parse(JSON.stringify(f)));
      setDoc(doc(db, "users", uid), { favorites: change }, { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite, favorites]
  );

  const saveMyMeal = useCallback(
    (name: string, items: MyMeal["items"]) => {
      if (!uid || !name.trim() || !items.length) return;
      const meal: MyMeal = JSON.parse(JSON.stringify({ id: newId(), name: name.trim(), items }));
      setDoc(doc(db, "users", uid), { meals: arrayUnion(meal) }, { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const removeMyMeal = useCallback(
    (id: string) => {
      const stored = myMeals.find((m) => m.id === id);
      if (!uid || !stored) return;
      setDoc(doc(db, "users", uid), { meals: arrayRemove(stored) }, { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite, myMeals]
  );

  const addMeasurement = useCallback(
    (m: Measurement) => {
      if (!uid) return;
      setDoc(doc(db, "users", uid, "measurements", m.date), JSON.parse(JSON.stringify(m)), { merge: true }).catch(failWrite);
    },
    [uid, db, failWrite]
  );

  const value = useMemo<Store>(
    () => ({
      ready: userLoaded && entriesLoaded,
      diaryReady: userLoaded && entriesLoaded && exercisesLoaded && weightsLoaded,
      profile,
      goalKcal: dailyGoal(profile),
      entries,
      exercises,
      weights,
      water,
      favorites,
      myMeals,
      measurements,
      saveMyMeal,
      removeMyMeal,
      addMeasurement,
      selectedFood,
      selectFood,
      addEntry,
      updateGrams,
      removeEntry,
      addExercise,
      removeExercise,
      logWeight,
      addWater,
      toggleFavorite,
      saveProfile,
    }),
    [
      userLoaded, entriesLoaded, exercisesLoaded, weightsLoaded, profile, entries, exercises, weights, water, favorites, myMeals, measurements, saveMyMeal, removeMyMeal, addMeasurement,
      selectedFood, addEntry, removeEntry, addExercise, removeExercise, logWeight,
      addWater, toggleFavorite, saveProfile,
    ]
  );

  if (error) return <Notice title={L("Firebase error")} body={error} />;

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  if (!isFirebaseConfigured) {
    return (
      <Notice
        title={L("Firebase is not set up")}
        body={L("Paste the web app configuration from Firebase Console into src/lib/firebaseConfig.ts.")}
      />
    );
  }
  return <FirebaseStore>{children}</FirebaseStore>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore, StoreProvider içinde kullanılmalı");
  return s;
}
