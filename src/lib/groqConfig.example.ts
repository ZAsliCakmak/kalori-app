/**
 * Yedek fotoğraf analizi için Groq API anahtarı (Gemini yoğun olduğunda kullanılır).
 * Bu dosyayı groqConfig.ts adıyla kopyala ve https://console.groq.com/keys adresinden
 * aldığın ücretsiz anahtarı yapıştır. groqConfig.ts GitHub'a gönderilmez.
 */
export const GROQ_API_KEY: string = "BURAYA_YAPISTIR";

export const isGroqConfigured = GROQ_API_KEY.startsWith("gsk_");
