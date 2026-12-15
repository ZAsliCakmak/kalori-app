# Kalori

React Native + Expo Router + NativeWind (Tailwind CSS) ile kalori ve makro takip uygulaması.

- Besin verisi: Open Food Facts (ücretsiz, API anahtarı gerekmez) + yerleşik temel besinler
- Veritabanı: Firebase Firestore (anonim giriş)
- AI yemek tanıma: Google Gemini (ücretsiz katman), yoğun olduğunda yedek olarak Groq

## 0. Ayar dosyaları

Anahtar içeren ayar dosyaları güvenlik nedeniyle depoya dahil edilmedi. Klonladıktan sonra
şablonları kopyala ve değerleri doldur:

```bash
cp src/lib/firebaseConfig.example.ts src/lib/firebaseConfig.ts
cp src/lib/geminiConfig.example.ts src/lib/geminiConfig.ts
cp src/lib/groqConfig.example.ts src/lib/groqConfig.ts
```

(Windows: `copy src\lib\firebaseConfig.example.ts src\lib\firebaseConfig.ts` ve aynısı `geminiConfig` ve `groqConfig` için.)

## 1. Firebase kurulumu (bir kez)

1. https://console.firebase.google.com → **Proje ekle**.
2. **Build → Authentication → Sign-in method → Anonymous → Etkinleştir**.
3. **Build → Firestore Database → Veritabanı oluştur** (production mode).
4. Firestore → **Rules** sekmesine şunu yapıştırıp **Yayınla**:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
       match /users/{uid}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
5. **Proje ayarları → Genel → Uygulamalarınız → Web (</>)** ile bir web uygulaması kaydet
   ve `firebaseConfig` değerlerini `src/lib/firebaseConfig.ts` dosyasına yapıştır.

## 2. Gemini anahtarı (AI tarama için)

https://aistudio.google.com/apikey adresinden ücretsiz anahtar al ve
`src/lib/geminiConfig.ts` içindeki `GEMINI_API_KEY` değerine yapıştır.
Anahtar olmadan uygulamanın geri kalanı çalışır; sadece AI tarama ekranı uyarı gösterir.

Ücretsiz katmanda Gemini zaman zaman yoğun olabiliyor. Bu durumda uygulama fotoğrafı
otomatik olarak Groq'a gönderir. Bunun için https://console.groq.com/keys adresinden ücretsiz
anahtar al (kart gerekmez) ve `src/lib/groqConfig.ts` içindeki `GROQ_API_KEY` değerine yapıştır.
Groq anahtarı isteğe bağlıdır; yoksa sadece Gemini kullanılır.

Anahtarları kimseyle paylaşma ve ayar dosyalarını depoya ekleme (`.gitignore` bunları zaten dışarıda tutar).

## 3. Çalıştırma

```bash
npm install
npx expo start -c
```

QR kodu Expo Go ile okut (telefon ve bilgisayar aynı Wi-Fi'da olmalı; olmazsa
`npx expo start -c --tunnel`). Expo SDK 58 kullanır — Expo Go'nun güncel sürümü gerekir.

Apple Sağlık bağlantısı ve ana ekran widget'ı Expo Go'da çalışmaz, orada gizlenir.
Bunları denemek için Mac üzerinden derleme gerekir: [KURULUM-MAC.md](KURULUM-MAC.md).

## Özellikler

- Kişisel kalori hedefi (Mifflin-St Jeor) ve makro dağılımı
- Yemek ekleme: barkod, arama, fotoğraf (AI), yazıyla tarif (AI), hızlı ekleme, kayıtlı öğünler
- Nutri-Score ve alerjen uyarısı
- Su, egzersiz (MET ile kalori), kilo ve vücut ölçüsü takibi, ilerleme fotoğrafları (sadece telefonda)
- İlerleme grafikleri, haftalık özet, rozetler
- Kalana göre öğün önerisi ve Fındık'a sor (AI sohbet)
- Öğün ve su hatırlatıcıları (yerel bildirim), günü görsel olarak paylaşma
- Ayarlar: titreşim, animasyonları azaltma, hatırlatma sesi
- Türkçe ve İngilizce

## Yapı

- `src/app/onboarding.tsx`, `plan.tsx` — hedef ayarı ve günlük plan
- `src/app/(tabs)/index.tsx` — Ana sayfa: hafta şeridi, kalan kalori, makrolar, öğünler, su, egzersiz, öneriler
- `src/app/(tabs)/progress.tsx` — İlerleme: seri, haftalık özet, kilo ve kalori grafikleri, ölçüler, fotoğraflar, rozetler
- `src/app/(tabs)/profile.tsx` — Profil, hatırlatıcılar ve ayarlar
- `src/app/edit-profile.tsx` — Hedefleri ve bilgileri düzenleme
- `src/app/add.tsx` — Besin arama, yazıyla ekleme, kayıtlı öğünler, hızlı ekleme
- `src/app/food.tsx` — Besin detayı, porsiyon, favori, Nutri-Score, alerjen uyarısı
- `src/app/scan.tsx` — AI ile yemek fotoğrafı analizi (Gemini, yedek Groq)
- `src/app/barcode.tsx` — Barkod okutma
- `src/app/coach.tsx` — Fındık'a sor (AI sohbet)
- `src/components/LaunchScreen.tsx` — Açılış ekranı
- `src/lib/store.tsx` — Firestore verisi (`users/{uid}` + `entries`, `exercises`, `weights`, `measurements`)
- `src/lib/api.ts`, `gemini.ts`, `calc.ts`, `exercises.ts` — API istemcileri ve hesaplamalar
- `src/lib/reminders.ts`, `health.ts`, `widget.ts` — Bildirimler, Apple Sağlık, widget
- `targets/widget/` — SwiftUI widget (yalnızca iOS derlemesinde)
