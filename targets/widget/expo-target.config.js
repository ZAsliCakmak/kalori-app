/**
 * Ana ekran widget'ı (iOS). `npx expo run:ios` / `npx expo prebuild` sırasında
 * @bacons/apple-targets bu klasördeki Swift dosyalarından Xcode hedefini kendisi oluşturur.
 * Expo Go'da görünmez.
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "widget",
  name: "KaloriWidget",
  displayName: "Kalori",
  deploymentTarget: "17.0",
  colors: {
    $widgetBackground: "#FFFFFF",
    $accent: "#1A7F43",
  },
  entitlements: {
    "com.apple.security.application-groups": config.ios.entitlements["com.apple.security.application-groups"],
  },
});
