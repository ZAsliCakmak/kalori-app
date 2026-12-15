// Uygulama sadece yerel (telefonun kendi kurduğu) bildirimler kullanıyor; uzaktan push yok.
// expo-notifications push yetkisini (aps-environment) kendiliğinden ekliyor; ücretsiz Apple hesabı
// bu yetkiyi desteklemediği için imzalama hata veriyor. Bu eklenti o yetkiyi kaldırır.
const { withEntitlementsPlist } = require("expo/config-plugins");

module.exports = function withoutPush(config) {
  return withEntitlementsPlist(config, (c) => {
    delete c.modResults["aps-environment"];
    return c;
  });
};
