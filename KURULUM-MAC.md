# Mac'te iPhone'a kurulum (widget ve Apple Sağlık için)

Expo Go'da uygulamanın neredeyse her şeyi çalışır. Ana ekran widget'ı ve Apple Sağlık satırı ise
yalnızca Mac'ten kurulan sürümde görünür. Bu dosya o kurulumu anlatır.

## Gerekenler

- Xcode'un güncel sürümü (App Store'dan) ve Node.js
- iPhone ve kablo
- Xcode'da ekli bir Apple hesabı: **Xcode → Settings → Accounts → +**. Ücretsiz hesap yeterli
  (Xcode bunu "Personal Team" olarak gösterir).

## 1. Projeyi hazırla

```bash
git clone https://github.com/ZAsliCakmak/kalori-app.git
cd kalori-app
npm install
```

Anahtar içeren üç ayar dosyası depoda yok. Halil'den al ve `src/lib/` klasörüne koy:

- `firebaseConfig.ts`
- `geminiConfig.ts`
- `groqConfig.ts`

## 2. Ekip kimliğini yaz

**Xcode → Settings → Accounts** bölümünde hesabını seç. Ekip satırında 10 karakterlik bir kimlik
görünür (ör. `AB12CD34EF`). Bunu `app.json` içinde `ios` bölümüne ekle:

```json
"ios": {
  "appleTeamId": "AB12CD34EF",
  ...
}
```

## 3. iPhone'u hazırla

- **Ayarlar → Gizlilik ve Güvenlik → Geliştirici Modu**'nu aç. Telefon yeniden başlar.
- iPhone'u kabloyla Mac'e bağla ve "Bu bilgisayara güven" sorusuna **Güven** de.

## 4. Kur

```bash
npx expo run:ios --device --configuration Release
```

Listeden kendi iPhone'unu seç. İlk derleme 5–15 dakika sürebilir.
Release sürümü bilgisayara bağlı kalmadan çalışır, yani sunumda Mac'te terminal açık olmasına gerek yok.

İlk açılışta "güvenilmeyen geliştirici" uyarısı çıkarsa:
**Ayarlar → Genel → VPN ve Cihaz Yönetimi** bölümünde kendi Apple hesabını seçip **Güven**'e bas.

## 5. Widget ve Apple Sağlık

- **Widget:** Ana ekranda boş bir yere basılı tut, **+** butonuna bas, listeden "Kalori"yi seç, küçük ya da orta boyutu ekle.
  Değerler uygulama her açıldığında güncellenir.
- **Apple Sağlık:** Ana sayfadaki Egzersiz bölümünde **Bağla**'ya bas ve izin ver.

## Bilinmesi gerekenler

- **Ücretsiz hesapla kurulan uygulama 7 gün sonra açılmaz.** Sunumdan 1–2 gün önce 4. adımı yeniden çalıştır.
- **Bundle ID sorunu:** "bundle identifier ... is not available" gibi bir hata çıkarsa bu kimliği başka biri almış demektir.
  Aşağıdaki üç yerde `com.kalori.dersprojesi` ifadesini kendine özel bir adla değiştir (ör. `com.adsoyad.kalori`):
  1. `app.json` → `ios.bundleIdentifier` ve `ios.entitlements` içindeki `group.com.kalori.dersprojesi`
  2. `src/lib/widget.ts` → `APP_GROUP`
  3. `targets/widget/index.swift` → `appGroup`

  Sonra `npx expo prebuild --clean` ve ardından 4. adımı çalıştır.
- **Ücretsiz hesap HealthKit ya da App Groups'u kabul etmezse** ("doesn't support the HealthKit / App Groups capability"):
  - **Apple Sağlık'ı kapatmak için:** `app.json` → `plugins` listesinden `@kingstinct/react-native-healthkit` satırını sil.
  - **Widget'ı kapatmak için:** `plugins` listesinden `@bacons/apple-targets` satırını ve `ios.entitlements` içindeki
    `com.apple.security.application-groups` satırını sil.

  Sonra `npx expo prebuild --clean` ve 4. adım. Uygulamanın geri kalanı etkilenmez.
- **Hata alırsan:** Terminaldeki kırmızı satırları olduğu gibi kopyalayıp gönder.
