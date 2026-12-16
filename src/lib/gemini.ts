import { GEMINI_API_KEY, GEMINI_MODEL } from "./geminiConfig";
import { GROQ_API_KEY, isGroqConfigured } from "./groqConfig";
import { L, getLang } from "./i18n";

/**
 * Yapay zekâ istekleri: önce Gemini (ücretsiz katman), olmazsa Groq.
 * - analyzeMeal: yemek fotoğrafı → besinler
 * - describeMeal: "2 yumurta ve 1 simit yedim" → besinler
 * - suggestMeals: kalan kalori ve makrolara göre öneriler
 * - askCoach: Fındık'a sor (sohbet)
 */

export type ScanItem = {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type ScanResult = {
  name: string;
  description: string;
  items: ScanItem[];
};

export type Suggestion = { name: string; description: string; kcal: number; protein: number };

const lang = () => (getLang() === "tr" ? "Turkish" : "English");

const mealPrompt = () => `Analyze the meal in this photo. Identify each food on the plate separately and
estimate its portion in grams, its calories (kcal), and its protein, carbohydrate and fat in grams.
Write all text in ${lang()}. "name" is a short name for the meal and "description" is a single short
sentence describing it. If the photo contains no food or drink, return "items" as an empty array.`;

const describePrompt = (text: string) => `The user describes what they ate: """${text}"""
Split it into separate foods and drinks. For each, estimate a realistic portion in grams (use the amounts the
user gives, otherwise a typical single portion in Turkey), calories (kcal), and protein, carbohydrate and fat in grams.
Write all text in ${lang()}. "name" is a short name for the whole meal and "description" one short sentence.
If the text is not about food or drink, return "items" as an empty array.`;

const ITEM = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    grams: { type: "NUMBER" },
    kcal: { type: "NUMBER" },
    protein: { type: "NUMBER" },
    carbs: { type: "NUMBER" },
    fat: { type: "NUMBER" },
  },
  required: ["name", "grams", "kcal", "protein", "carbs", "fat"],
};

const SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    description: { type: "STRING" },
    items: { type: "ARRAY", items: ITEM },
  },
  required: ["name", "description", "items"],
};

const SUGGEST_SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          description: { type: "STRING" },
          kcal: { type: "NUMBER" },
          protein: { type: "NUMBER" },
        },
        required: ["name", "description", "kcal", "protein"],
      },
    },
  },
  required: ["items"],
};

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);

/* ---------------- Gemini ---------------- */

/**
 * Denenecek modeller, sırayla. İkisinin de Google Cloud'da günlük 200 istek sınırı var.
 * Bir model yoğunsa ya da cevap vermezse sıradakine geçilir; çalışan model hatırlanır.
 */
const CANDIDATES = Array.from(new Set(["gemini-4-hydrogen", GEMINI_MODEL, "gemini-3.8-flash"]));
let lastGood: string | null = null;

/** Sıradaki modele geçilecek durumlar: yoğunluk, model yok, zaman aşımı/ağ (503 olarak gelir). */
const SKIP = new Set([404, 429, 500, 503]);

/** Tek bir denemenin en uzun bekleme süresi; Google cevap vermezse sonsuza kadar beklenmez. */
const TIMEOUT_MS = 10000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
type Turn = { role: "user" | "model"; parts: Part[] };

async function request(model: string, contents: Turn[], schema: object | null, system?: string): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const started = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      signal: ctrl.signal,
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
      body: JSON.stringify({
        contents,
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        generationConfig: schema
          ? { responseMimeType: "application/json", responseSchema: schema, temperature: 0.2 }
          : { temperature: 0.6 },
      }),
    });
    // Bilgisayardaki "npx expo start" terminalinde görünür
    console.log(`[Gemini] ${model} → ${res.status} (${((Date.now() - started) / 1000).toFixed(1)} sn)`);
    return res;
  } catch (e: any) {
    console.log(`[Gemini] ${model} → ${e?.name === "AbortError" ? "zaman aşımı" : "ağ hatası"} (${((Date.now() - started) / 1000).toFixed(1)} sn)`);
    // Zaman aşımı ve ağ hataları da "yoğun" sayılır ki sıradaki deneme yapılsın
    return new Response(null, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}

/** Gemini modellerini sırayla dener. Cevap metnini ya da son başarısız cevabı döndürür. */
async function tryGemini(contents: Turn[], schema: object | null, system?: string): Promise<{ text?: string; res: Response | null }> {
  const order = lastGood ? [lastGood, ...CANDIDATES.filter((m) => m !== lastGood)] : CANDIDATES;
  let res: Response | null = null;
  for (const model of order) {
    res = await request(model, contents, schema, system);
    if (res.ok) {
      lastGood = model;
      break;
    }
    if (res.status === 400) {
      // 400 ya anahtar hatasıdır (diğer modeller de aynı sonucu verir) ya da modelin bu isteği desteklememesidir
      const body = await res.clone().text().catch(() => "");
      if (/api[ _-]?key/i.test(body)) break;
      continue;
    }
    if (!SKIP.has(res.status)) break; // 402 (bakiye), 403 gibi hatalarda diğer modeller de aynı sonucu verir
  }
  if (res?.ok) {
    const json = await res.json();
    const text: string = (json?.candidates?.[0]?.content?.parts ?? [])
      .filter((p: any) => typeof p?.text === "string" && !p.thought)
      .map((p: any) => p.text)
      .join("");
    return { text, res };
  }
  return { res };
}

/* ---------------- Groq (yedek) ---------------- */

/** Groq'ta görsel de okuyabilen ücretsiz modeller, sırayla. */
const GROQ_MODELS = ["qwen/qwen3.8-27b", "meta-models/muse-spark-open"];

type GroqMessage = { role: "system" | "user" | "assistant"; content: string | object[] };

async function tryGroq(messages: GroqMessage[], json: boolean): Promise<string | null> {
  if (!isGroqConfigured) {
    console.log("[Groq] atlandı: groqConfig.ts içinde anahtar yok");
    return null;
  }
  for (const model of GROQ_MODELS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS * 2);
    const started = Date.now();
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        signal: ctrl.signal,
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_API_KEY}` },
        body: JSON.stringify({
          model,
          temperature: json ? 0.2 : 0.6,
          ...(json ? { response_format: { type: "json_object" } } : {}),
          messages,
        }),
      });
      console.log(`[Groq] ${model} → ${res.status} (${((Date.now() - started) / 1000).toFixed(1)} sn)`);
      if (res.ok) {
        const body = await res.json();
        const text = body?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text) return text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      }
    } catch (e: any) {
      console.log(`[Groq] ${model} → ${e?.name === "AbortError" ? "zaman aşımı" : "ağ hatası"}`);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/* ---------------- Ortak akış ---------------- */

/**
 * Önce Gemini, olmazsa Groq, ikisi de olmazsa kısa bekleyip Gemini'yi bir kez daha dener.
 * Başarısızlıkta anlaşılır bir hata fırlatır.
 */
async function generate(opts: {
  gemini: Turn[];
  groq: GroqMessage[];
  schema: object | null;
  system?: string;
}): Promise<string> {
  let { text, res } = await tryGemini(opts.gemini, opts.schema, opts.system);
  if (text) return text;

  const groq = await tryGroq(opts.groq, !!opts.schema);
  if (groq) return groq;

  if (res && SKIP.has(res.status)) {
    await wait(3000);
    const again = await request(lastGood ?? CANDIDATES[0], opts.gemini, opts.schema, opts.system);
    if (again.ok) return (await tryParse(again)) ?? "";
    res = again;
  }

  let detail = "";
  try {
    detail = (await res?.json())?.error?.message ?? "";
  } catch {}
  if (!res || SKIP.has(res.status) || res.status === 402) throw new Error(L("The assistant is busy right now. Try again in a minute."));
  if (res.status === 400 || res.status === 403) throw new Error(`${L("The request was rejected. Check the API key.")} ${detail}`);
  throw new Error(`Gemini error (${res.status}). ${detail}`);
}

async function tryParse(res: Response): Promise<string | null> {
  try {
    const json = await res.json();
    return (json?.candidates?.[0]?.content?.parts ?? [])
      .filter((p: any) => typeof p?.text === "string" && !p.thought)
      .map((p: any) => p.text)
      .join("");
  } catch {
    return null;
  }
}

function parseJson(text: string): any {
  try {
    const clean = text.replace(/<think>[\s\S]*?<\/think>/g, "");
    const start = clean.indexOf("{");
    const end = clean.lastIndexOf("}");
    return JSON.parse(start >= 0 && end > start ? clean.slice(start, end + 1) : clean);
  } catch {
    throw new Error(L("The answer could not be read. Try again."));
  }
}

/** Model cevabındaki JSON'u ScanResult'a çevirir. */
function parseResult(text: string): ScanResult {
  if (!text) throw new Error(L("No answer came back. Try again."));
  const data = parseJson(text);
  const items: ScanItem[] = (Array.isArray(data.items) ? data.items : [])
    .map((i: any) => ({
      name: String(i?.name ?? "").trim(),
      grams: Math.round(n(i?.grams)),
      kcal: Math.round(n(i?.kcal)),
      protein: n(i?.protein),
      carbs: n(i?.carbs),
      fat: n(i?.fat),
    }))
    .filter((i: ScanItem) => i.name);
  return {
    name: String(data.name ?? "").trim() || L("Meal"),
    description: String(data.description ?? "").trim(),
    items,
  };
}

const JSON_SHAPE = `Reply with only a JSON object in this exact shape, no other text:
{"name": string, "description": string, "items": [{"name": string, "grams": number, "kcal": number, "protein": number, "carbs": number, "fat": number}]}`;

/* ---------------- Dışa açık işlevler ---------------- */

/** Fotoğrafı (base64 JPEG) analiz eder ve tahmini besin değerlerini döndürür. */
export async function analyzeMeal(base64Jpeg: string): Promise<ScanResult> {
  const text = await generate({
    gemini: [{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data: base64Jpeg } }, { text: mealPrompt() }] }],
    groq: [
      {
        role: "user",
        content: [
          { type: "text", text: `${mealPrompt()}\n${JSON_SHAPE}` },
          { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Jpeg}` } },
        ],
      },
    ],
    schema: SCHEMA,
  });
  return parseResult(text);
}

/** Yazılan cümleden ("2 yumurta ve 1 simit") besinleri ve değerlerini çıkarır. */
export async function describeMeal(userText: string): Promise<ScanResult> {
  const p = describePrompt(userText.slice(0, 600));
  const text = await generate({
    gemini: [{ role: "user", parts: [{ text: p }] }],
    groq: [{ role: "user", content: `${p}\n${JSON_SHAPE}` }],
    schema: SCHEMA,
  });
  return parseResult(text);
}

/** Kalan kalori ve proteine uygun, kaçınılan besinleri içermeyen 3 öğün önerisi. */
export async function suggestMeals(ctx: { kcalLeft: number; proteinLeft: number; meal: string; avoid?: string[] }): Promise<Suggestion[]> {
  const p = `Suggest 3 simple, realistic ${ctx.meal} ideas common in Turkey for someone with about ${Math.round(ctx.kcalLeft)} kcal
and ${Math.round(ctx.proteinLeft)} g protein left for today. Each should fit within the remaining calories.
${ctx.avoid?.length ? `They do not eat: ${ctx.avoid.join(", ")}. Do not suggest anything containing these.` : ""}
Write in ${lang()}. "name" is a short dish name, "description" lists the portions in one short sentence,
"kcal" and "protein" are estimates for the whole suggestion.`;
  const text = await generate({
    gemini: [{ role: "user", parts: [{ text: p }] }],
    groq: [{ role: "user", content: `${p}\nReply with only JSON: {"items":[{"name":string,"description":string,"kcal":number,"protein":number}]}` }],
    schema: SUGGEST_SCHEMA,
  });
  const data = parseJson(text);
  return (Array.isArray(data.items) ? data.items : [])
    .map((i: any) => ({ name: String(i?.name ?? "").trim(), description: String(i?.description ?? "").trim(), kcal: Math.round(n(i?.kcal)), protein: Math.round(n(i?.protein)) }))
    .filter((i: Suggestion) => i.name)
    .slice(0, 3);
}

export type ChatMessage = { role: "user" | "assistant"; text: string };

/**
 * Fındık'a sor: kullanıcının kendi verisini (özet olarak) bilen kısa cevaplı beslenme asistanı.
 * Tıbbi teşhis ya da tedavi önermez.
 */
export async function askCoach(history: ChatMessage[], context: string): Promise<string> {
  const system = `You are Fındık, a friendly squirrel who helps the user with their calorie and nutrition diary.
Answer in ${lang()}, in at most 4 short sentences, plainly and kindly. Use the user's data below when it helps.
Give general healthy-eating guidance only. Do not diagnose or give medical advice; for health problems,
medicines, pregnancy, eating disorders or very low intake, suggest talking to a doctor or dietitian.
Never suggest eating under 1200 kcal a day.
User data:
${context}`;
  const recent = history.slice(-10);
  const text = await generate({
    gemini: recent.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] })),
    groq: [{ role: "system", content: system }, ...recent.map((m) => ({ role: m.role, content: m.text }) as GroqMessage)],
    schema: null,
    system,
  });
  if (!text.trim()) throw new Error(L("No answer came back. Try again."));
  return text.trim();
}
