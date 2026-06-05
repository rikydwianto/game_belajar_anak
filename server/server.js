import { createReadStream } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(serverDir, "..");

await loadEnvFile(path.join(projectRoot, ".env"));

const PORT = Number(process.env.PORT || 5959);
const HOST = process.env.HOST || "127.0.0.1";
const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.API_GROQ || "";
const GROQ_TRANSCRIPTION_MODEL =
  process.env.GROQ_TRANSCRIPTION_MODEL || process.env.GROQ_STT_MODEL || "whisper-large-v3-turbo";
const GROQ_TRANSCRIPTION_URL =
  process.env.GROQ_TRANSCRIPTION_URL || "https://api.groq.com/openai/v1/audio/transcriptions";
const GROQ_TRANSCRIPTION_PROMPT =
  process.env.GROQ_TRANSCRIPTION_PROMPT || "Transkrip suara anak yang sedang membaca suku kata atau kata bahasa Indonesia.";
const GROQ_CONTENT_MODEL = process.env.GROQ_CONTENT_MODEL || process.env.GROQ_CHAT_MODEL || "llama-3.1-8b-instant";
const GROQ_CHAT_URL = process.env.GROQ_CHAT_URL || "https://api.groq.com/openai/v1/chat/completions";

const cacheDir = path.join(projectRoot, "cache");
const progressFile = path.join(cacheDir, "progress.json");
const aiContentFile = path.join(cacheDir, "ai-content.json");
const aiMathContentFile = path.join(cacheDir, "ai-math-content.json");
const BLOCKED_AI_LABELS = new Set(["guri", "gepangkok", "peken", "rahmi", "tang"]);
const SYLLABLE_EXAMPLES = new Map([
  ["ba", "baca"],
  ["bi", "bisa"],
  ["bo", "bola"],
  ["bu", "buku"],
  ["ca", "cari"],
  ["ci", "cita"],
  ["cu", "cuci"],
  ["da", "dada"],
  ["di", "diri"],
  ["du", "duduk"],
  ["ka", "kaki"],
  ["ke", "kerja"],
  ["ki", "kita"],
  ["ku", "kuda"],
  ["ga", "gaya"],
  ["gi", "gigi"],
  ["gu", "gula"],
  ["la", "lari"],
  ["li", "lima"],
  ["lu", "lupa"],
  ["ma", "mama"],
  ["mi", "minum"],
  ["mu", "muka"],
  ["na", "nasi"],
  ["ni", "nina"],
  ["nu", "nusa"],
  ["pa", "padi"],
  ["pi", "pipi"],
  ["po", "pohon"],
  ["ri", "ribu"],
  ["sa", "sapu"],
  ["si", "sikat"],
  ["su", "susu"],
  ["ta", "tali"],
  ["ti", "tiga"],
  ["tu", "tulis"]
]);
const LEVEL_WORD_BANKS = new Map([
  [
    "7-9",
    new Set([
      "apa",
      "apel",
      "awan",
      "baca",
      "baju",
      "beras",
      "bola",
      "buah",
      "buku",
      "bulan",
      "bunga",
      "burung",
      "cepat",
      "daun",
      "dingin",
      "gula",
      "guru",
      "hari",
      "hujan",
      "ibu",
      "ikan",
      "jalan",
      "kaki",
      "kecil",
      "kita",
      "kuda",
      "kuku",
      "kursi",
      "langit",
      "lima",
      "makan",
      "mama",
      "mandi",
      "mata",
      "meja",
      "minum",
      "nasi",
      "pagi",
      "panas",
      "papa",
      "pasar",
      "pelan",
      "pintu",
      "pipi",
      "roti",
      "rumah",
      "sapi",
      "sapu",
      "saya",
      "senang",
      "sepatu",
      "sore",
      "suka",
      "suku",
      "susu",
      "tali",
      "tas",
      "tidur",
      "topi",
      "warna"
    ])
  ],
  [
    "10-plus",
    new Set([
      "belajar",
      "bercerita",
      "berlari",
      "bermain",
      "bernyanyi",
      "berpetualang",
      "bersepeda",
      "bersama",
      "bendera",
      "halaman",
      "jendela",
      "kegiatan",
      "kebersihan",
      "keluarga",
      "kereta",
      "kesehatan",
      "makanan",
      "matahari",
      "membaca",
      "menabung",
      "menggambar",
      "menulis",
      "minuman",
      "pelajaran",
      "pelangi",
      "perjalanan",
      "permainan",
      "perpustakaan",
      "persahabatan",
      "sekolah"
    ])
  ]
]);
const MATH_MODES = new Set([
  "hitung-angka",
  "hitung-urut",
  "hitung-banding",
  "hitung-tambah",
  "hitung-kurang",
  "hitung-campur",
  "hitung-kali",
  "hitung-bagi",
  "hitung-kali-bagi",
  "hitung-cerita"
]);

const DEFAULT_PROGRESS = {
  version: 1,
  lastLevelId: null,
  scoreTotal: 0,
  history: [],
  settings: {
    soundEnabled: true,
    saveRecordings: false
  }
};

const MIME_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".mp3", "audio/mpeg"],
  [".ogg", "audio/ogg"],
  [".webm", "audio/webm"],
  [".ico", "image/x-icon"]
]);

await ensureCache();

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host}`);
    const pathname = decodeURIComponent(url.pathname);

    if (request.method === "GET" && pathname === "/health") {
      sendJson(response, 200, { ok: true, port: PORT });
      return;
    }

    if (request.method === "GET" && pathname === "/api/speech/status") {
      sendJson(response, 200, {
        available: Boolean(GROQ_API_KEY),
        provider: "groq",
        model: GROQ_TRANSCRIPTION_MODEL,
        recordingRequired: true
      });
      return;
    }

    if (request.method === "POST" && pathname === "/api/speech/transcribe") {
      await handleSpeechTranscriptionApi(request, response);
      return;
    }

    if (request.method === "GET" && pathname === "/api/content/ai/status") {
      sendJson(response, 200, {
        available: Boolean(GROQ_API_KEY),
        provider: "groq",
        model: GROQ_CONTENT_MODEL
      });
      return;
    }

    if (request.method === "GET" && pathname === "/api/content/ai/items") {
      const levelId = url.searchParams.get("levelId") || "";
      const cachedItems = await readAiContent();
      sendJson(response, 200, {
        items: cachedItems.filter((item) => item.level === levelId)
      });
      return;
    }

    if (request.method === "POST" && pathname === "/api/content/ai/generate") {
      await handleAiContentGenerationApi(request, response);
      return;
    }

    if (request.method === "GET" && pathname === "/api/math/ai/status") {
      sendJson(response, 200, {
        available: Boolean(GROQ_API_KEY),
        provider: "groq",
        model: GROQ_CONTENT_MODEL
      });
      return;
    }

    if (request.method === "GET" && pathname === "/api/math/ai/items") {
      const mode = sanitizeMathMode(url.searchParams.get("mode") || "");
      const cachedItems = await readAiMathContent();
      sendJson(response, 200, {
        items: cachedItems.filter((item) => item.mode === mode)
      });
      return;
    }

    if (request.method === "POST" && pathname === "/api/math/ai/generate") {
      await handleAiMathGenerationApi(request, response);
      return;
    }

    if (pathname === "/api/cache/progress") {
      await handleProgressApi(request, response);
      return;
    }

    if (request.method === "POST" && pathname === "/api/cache/reset") {
      await writeJsonFile(progressFile, DEFAULT_PROGRESS);
      sendJson(response, 200, DEFAULT_PROGRESS);
      return;
    }

    const staticFile = resolveStaticFile(pathname);
    if (!staticFile) {
      sendText(response, 404, "Not found");
      return;
    }

    await serveFile(response, staticFile);
  } catch (error) {
    console.error(error);
    sendJson(response, 500, {
      error: "server_error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Belajar Baca 3D running at http://${HOST}:${PORT}`);
});

async function loadEnvFile(filePath) {
  let raw = "";

  try {
    raw = await readFile(filePath, "utf8");
  } catch {
    return;
  }

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const equalsIndex = trimmed.indexOf("=");

    if (equalsIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalsIndex).trim();
    const rawValue = trimmed.slice(equalsIndex + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, "");

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

async function ensureCache() {
  await mkdir(cacheDir, { recursive: true });
  await mkdir(path.join(cacheDir, "recordings"), { recursive: true });

  try {
    await stat(progressFile);
  } catch {
    await writeJsonFile(progressFile, DEFAULT_PROGRESS);
  }

  try {
    await stat(aiContentFile);
  } catch {
    await writeJsonFile(aiContentFile, []);
  }

  try {
    await stat(aiMathContentFile);
  } catch {
    await writeJsonFile(aiMathContentFile, []);
  }
}

async function handleProgressApi(request, response) {
  if (request.method === "GET") {
    const progress = await readJsonFile(progressFile, DEFAULT_PROGRESS);
    sendJson(response, 200, normalizeProgress(progress));
    return;
  }

  if (request.method === "POST" || request.method === "PUT") {
    const body = await readRequestBody(request, 1_000_000);
    const progress = normalizeProgress(JSON.parse(body || "{}"));
    await writeJsonFile(progressFile, progress);
    sendJson(response, 200, progress);
    return;
  }

  sendJson(response, 405, { error: "method_not_allowed" });
}

async function handleSpeechTranscriptionApi(request, response) {
  if (!GROQ_API_KEY) {
    sendJson(response, 503, {
      error: "groq_api_key_missing",
      message: "API key Groq belum tersedia di server."
    });
    return;
  }

  const mimeType = getRequestMimeType(request.headers["content-type"]);

  if (!mimeType.startsWith("audio/")) {
    sendJson(response, 415, {
      error: "unsupported_media_type",
      message: "Request harus berisi audio blob."
    });
    return;
  }

  const audioBuffer = await readRequestBuffer(request, 20_000_000);

  if (audioBuffer.length < 128) {
    sendJson(response, 400, {
      error: "audio_too_small",
      message: "Audio terlalu pendek untuk ditranskrip."
    });
    return;
  }

  const formData = new FormData();
  const audioBlob = new Blob([audioBuffer], { type: mimeType });
  formData.append("file", audioBlob, `reading.${extensionFromMimeType(mimeType)}`);
  formData.append("model", GROQ_TRANSCRIPTION_MODEL);
  formData.append("language", "id");
  formData.append("response_format", "json");
  formData.append("temperature", "0");
  formData.append("prompt", GROQ_TRANSCRIPTION_PROMPT);

  const groqResponse = await fetch(GROQ_TRANSCRIPTION_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`
    },
    body: formData
  });

  if (!groqResponse.ok) {
    const message = await groqResponse.text();
    sendJson(response, groqResponse.status, {
      error: "groq_transcription_failed",
      message: sanitizeExternalError(message)
    });
    return;
  }

  const transcription = await groqResponse.json();
  sendJson(response, 200, {
    text: String(transcription.text || "").trim(),
    provider: "groq",
    model: GROQ_TRANSCRIPTION_MODEL
  });
}

async function handleAiContentGenerationApi(request, response) {
  if (!GROQ_API_KEY) {
    sendJson(response, 503, {
      error: "groq_api_key_missing",
      message: "API key Groq belum tersedia di server."
    });
    return;
  }

  const body = await readRequestBody(request, 200_000);
  const payload = JSON.parse(body || "{}");
  const levelId = sanitizeLevelId(payload.levelId);
  const count = clampNumber(payload.count, 4, 12, 8);

  if (!levelId) {
    sendJson(response, 400, {
      error: "invalid_level",
      message: "Level tidak dikenal."
    });
    return;
  }

  const generatedItems = await generateAiContent(levelId, count);
  const cachedItems = await readAiContent();
  const mergedItems = mergeAiContent(cachedItems, generatedItems).slice(-240);

  await writeJsonFile(aiContentFile, mergedItems);

  sendJson(response, 200, {
    provider: "groq",
    model: GROQ_CONTENT_MODEL,
    items: generatedItems
  });
}

async function handleAiMathGenerationApi(request, response) {
  if (!GROQ_API_KEY) {
    sendJson(response, 503, {
      error: "groq_api_key_missing",
      message: "API key Groq belum tersedia di server."
    });
    return;
  }

  const body = await readRequestBody(request, 200_000);
  const payload = JSON.parse(body || "{}");
  const mode = sanitizeMathMode(payload.mode);
  const count = clampNumber(payload.count, 4, 12, 8);

  if (!mode) {
    sendJson(response, 400, {
      error: "invalid_math_mode",
      message: "Mode berhitung tidak dikenal."
    });
    return;
  }

  const generatedItems = await generateAiMathContent(mode, count);
  const cachedItems = await readAiMathContent();
  const mergedItems = mergeAiMathContent(cachedItems, generatedItems).slice(-320);

  await writeJsonFile(aiMathContentFile, mergedItems);

  sendJson(response, 200, {
    provider: "groq",
    model: GROQ_CONTENT_MODEL,
    items: generatedItems
  });
}

async function generateAiMathContent(mode, count) {
  const prompt = createMathPrompt(mode, count);
  const groqResponse = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: GROQ_CONTENT_MODEL,
      temperature: 0.85,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Kamu membuat soal matematika dasar untuk anak bahasa Indonesia. Jawab hanya JSON valid, tanpa markdown."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!groqResponse.ok) {
    const message = await groqResponse.text();
    throw new Error(sanitizeExternalError(message));
  }

  const completion = await groqResponse.json();
  const rawContent = completion.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(rawContent);
  const items = Array.isArray(parsed.items) ? parsed.items : [];

  return sanitizeAiMathItems(mode, items, count);
}

function createMathPrompt(mode, count) {
  const rules = [
    `Buat ${count} soal untuk mode "${mode}".`,
    "Semua soal untuk anak usia awal SD, aman, ramah anak, dan bahasa Indonesia.",
    "Jangan pakai merek, kekerasan, politik, agama, konten dewasa, atau hewan.",
    "Jawaban harus bilangan bulat, tidak negatif, dan tidak memakai koma/desimal.",
    "Gunakan angka kecil. Untuk perkalian/pembagian gunakan 1 sampai 6.",
    "Setiap soal harus punya pilihan jawaban 3-5 angka dan pilihan harus memuat jawaban benar.",
    "Format wajib: {\"items\":[{\"variant\":\"equation\",\"display\":\"3 + 2 = ?\",\"answer\":5,\"operator\":\"+\",\"operands\":[3,2],\"choices\":[\"5\",\"4\",\"6\"],\"explanation\":\"3 + 2 = 5\"}]}",
    "Field id tidak perlu dibuat."
  ];

  if (mode === "hitung-angka") {
    rules.push("Buat campuran mengenal angka, angka sebelum, dan angka sesudah. operator boleh number, before, atau after.");
  }

  if (mode === "hitung-urut") {
    rules.push("Buat urutan 3 angka dengan satu angka hilang. Contoh display: \"4  ?  6\". operator: sequence.");
  }

  if (mode === "hitung-banding") {
    rules.push("Buat soal memilih angka lebih besar atau lebih kecil. operator: bigger atau smaller. Contoh display: \"Lebih besar: 7 atau 4?\".");
  }

  if (mode === "hitung-tambah") {
    rules.push("Semua operator harus +. Hasil maksimal 24.");
  }

  if (mode === "hitung-kurang") {
    rules.push("Semua operator harus -. Hasil tidak boleh negatif.");
  }

  if (mode === "hitung-campur") {
    rules.push("Campur operator + dan -. Hasil pengurangan tidak boleh negatif.");
  }

  if (mode === "hitung-kali") {
    rules.push("Semua operator harus x. Faktor 1 sampai 6.");
  }

  if (mode === "hitung-bagi") {
    rules.push("Semua operator harus :. Pembagian harus habis tanpa sisa.");
  }

  if (mode === "hitung-kali-bagi") {
    rules.push("Campur operator x dan :. Pembagian harus habis tanpa sisa.");
  }

  if (mode === "hitung-cerita") {
    rules.push(
      "variant harus story. Buat soal cerita pendek maksimal 90 karakter.",
      "Gunakan benda sederhana seperti pensil, buku, kue, balok, kartu, atau stiker.",
      "Cerita harus mudah dibacakan TTS, dengan kalimat pendek dan jelas.",
      "Cerita boleh tambah atau kurang. operator harus + atau -.",
      "display hanya berisi soal, jangan menuliskan jawaban di display."
    );
  }

  return rules.join("\n");
}

function sanitizeAiMathItems(mode, items, count) {
  const results = [];
  const seen = new Set();

  for (const item of items) {
    const sanitized = sanitizeAiMathItem(mode, item);

    if (!sanitized || seen.has(`${sanitized.mode}:${sanitized.display}:${sanitized.label}`)) {
      continue;
    }

    seen.add(`${sanitized.mode}:${sanitized.display}:${sanitized.label}`);
    results.push(sanitized);

    if (results.length >= count) {
      break;
    }
  }

  return results;
}

function sanitizeAiMathItem(mode, item) {
  const itemMode = sanitizeMathMode(item.mode) || mode;
  const variant = sanitizeMathVariant(itemMode, item.variant);
  const display = sanitizeMathDisplay(item.display);
  const answer = Math.round(Number(item.answer ?? item.label));
  const operator = sanitizeMathOperator(item.operator);
  const operands = Array.isArray(item.operands)
    ? item.operands.map(Number).filter(Number.isFinite).map(Math.round).slice(0, 4)
    : [];

  if (!itemMode || !display || !Number.isFinite(answer) || answer < 0 || answer > 100) {
    return null;
  }

  if (!isMathModeCompatible(itemMode, operator, variant)) {
    return null;
  }

  const computedAnswer = computeMathAnswer(operator, operands);

  if (computedAnswer !== null && computedAnswer !== answer) {
    return null;
  }

  const choices = sanitizeMathChoices([...(Array.isArray(item.choices) ? item.choices : []), answer], answer);
  const explanation = sanitizeMathExplanation(item.explanation || item.example || "");

  return {
    id: createAiMathItemId(itemMode, display, answer),
    categoryId: "berhitung",
    level: "dasar",
    type: "math",
    variant,
    mode: itemMode,
    label: String(answer),
    display,
    example: explanation || "Pilih jawaban yang benar.",
    explanation,
    answer,
    operator,
    operands,
    choices,
    source: "ai"
  };
}

function sanitizeMathDisplay(value) {
  return String(value || "")
    .replace(/[^\p{L}\p{N}\s+?:xX=.,-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function sanitizeMathExplanation(value) {
  return String(value || "")
    .replace(/[^\p{L}\p{N}\s+?:xX=.,-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function sanitizeMathVariant(mode, value) {
  const variant = String(value || "").trim();

  if (mode === "hitung-cerita") {
    return "story";
  }

  if (["number", "sequence", "compare", "equation", "story"].includes(variant)) {
    return variant;
  }

  if (mode === "hitung-angka") {
    return "number";
  }

  if (mode === "hitung-urut") {
    return "sequence";
  }

  if (mode === "hitung-banding") {
    return "compare";
  }

  return "equation";
}

function sanitizeMathOperator(value) {
  const operator = String(value || "").trim().toLowerCase();

  if (operator === "*" || operator === "×") {
    return "x";
  }

  if (operator === "/" || operator === "÷") {
    return ":";
  }

  if (["+", "-", "x", ":", "number", "before", "after", "sequence", "bigger", "smaller"].includes(operator)) {
    return operator;
  }

  return "";
}

function sanitizeMathChoices(values, answer) {
  const choices = new Set([String(answer)]);

  for (const value of values) {
    const number = Math.round(Number(value));

    if (!Number.isFinite(number) || number < 0 || number > 100) {
      continue;
    }

    choices.add(String(number));

    if (choices.size >= 5) {
      break;
    }
  }

  for (let offset = 1; choices.size < 3 && offset <= 6; offset += 1) {
    if (answer + offset <= 100) {
      choices.add(String(answer + offset));
    }

    if (answer - offset >= 0) {
      choices.add(String(answer - offset));
    }
  }

  return [...choices].slice(0, 5);
}

function computeMathAnswer(operator, operands) {
  if (!operator || operands.length === 0) {
    return null;
  }

  if (operator === "number") {
    return operands[0] ?? null;
  }

  if (operator === "before") {
    return operands[0] > 0 ? operands[0] - 1 : null;
  }

  if (operator === "after") {
    return operands[0] + 1;
  }

  if (operator === "sequence") {
    return null;
  }

  if (operator === "bigger" && operands.length >= 2) {
    return Math.max(operands[0], operands[1]);
  }

  if (operator === "smaller" && operands.length >= 2) {
    return Math.min(operands[0], operands[1]);
  }

  if (operands.length < 2) {
    return null;
  }

  if (operator === "+") {
    return operands[0] + operands[1];
  }

  if (operator === "-") {
    return operands[0] - operands[1] >= 0 ? operands[0] - operands[1] : null;
  }

  if (operator === "x") {
    return operands[0] * operands[1];
  }

  if (operator === ":" && operands[1] !== 0 && operands[0] % operands[1] === 0) {
    return operands[0] / operands[1];
  }

  return null;
}

function isMathModeCompatible(mode, operator, variant) {
  const allowed = {
    "hitung-angka": ["number", "before", "after"],
    "hitung-urut": ["sequence"],
    "hitung-banding": ["bigger", "smaller"],
    "hitung-tambah": ["+"],
    "hitung-kurang": ["-"],
    "hitung-campur": ["+", "-"],
    "hitung-kali": ["x"],
    "hitung-bagi": [":"],
    "hitung-kali-bagi": ["x", ":"],
    "hitung-cerita": ["+", "-"]
  };

  if (mode === "hitung-cerita" && variant !== "story") {
    return false;
  }

  return allowed[mode]?.includes(operator) === true;
}

async function readAiMathContent() {
  const items = await readJsonFile(aiMathContentFile, []);
  return Array.isArray(items) ? sanitizeCachedAiMathItems(items) : [];
}

function sanitizeCachedAiMathItems(items) {
  const results = [];
  const seen = new Set();

  for (const item of items) {
    const mode = sanitizeMathMode(item.mode);
    const sanitized = mode ? sanitizeAiMathItem(mode, item) : null;

    if (!sanitized || seen.has(sanitized.id)) {
      continue;
    }

    seen.add(sanitized.id);
    results.push(sanitized);
  }

  return results;
}

function mergeAiMathContent(cachedItems, generatedItems) {
  const itemMap = new Map();

  for (const item of [...cachedItems, ...generatedItems]) {
    itemMap.set(item.id, item);
  }

  return [...itemMap.values()];
}

function createAiMathItemId(mode, display, answer) {
  return `ai-math-${safeIdPart(mode)}-${hashText(`${display}:${answer}`).slice(0, 8)}`;
}

async function generateAiContent(levelId, count) {
  const prompt = createContentPrompt(levelId, count);
  const groqResponse = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: GROQ_CONTENT_MODEL,
      temperature: 0.9,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Kamu membuat materi latihan membaca anak bahasa Indonesia. Jawab hanya JSON valid, tanpa markdown."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!groqResponse.ok) {
    const message = await groqResponse.text();
    throw new Error(sanitizeExternalError(message));
  }

  const completion = await groqResponse.json();
  const rawContent = completion.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(rawContent);
  const items = Array.isArray(parsed.items) ? parsed.items : [];

  return sanitizeAiItems(levelId, items, count);
}

function createContentPrompt(levelId, count) {
  const rules = [
    `Buat ${count} item baru untuk level "${levelId}".`,
    "Gunakan kata bahasa Indonesia yang umum, ramah anak, dan aman.",
    "Jangan pakai nama merek, kekerasan, politik, agama, atau konten dewasa.",
    "Jangan ulangi contoh umum seperti bola, buku, baca jika bisa.",
    "label harus sama dengan bacaan pada display setelah spasi dan tanda baca dihapus. Jangan isi label dengan kategori seperti buah, hewan, benda.",
    "Format wajib: {\"items\":[{\"type\":\"kata\",\"label\":\"...\",\"display\":\"...\",\"example\":\"...\",\"aliases\":[\"...\"],\"difficulty\":1}]}",
    "Field id dan level tidak perlu dibuat."
  ];

  if (levelId === "4-6") {
    rules.push(
      "Untuk level 4-6, type harus huruf. label satu huruf kecil. display satu huruf besar. example satu kata benda sederhana yang diawali huruf itu."
    );
  }

  if (levelId === "7-9") {
    rules.push(
      "Untuk level 7-9, campur type sukuKata dan kata. Suku kata seperti ma, mi, po. Kata harus satu kata 2 suku kata, bukan frasa/kategori. display boleh dipisah suku kata seperti SU KA atau MA TA.",
      `Jika type sukuKata, label wajib salah satu dari: ${[...SYLLABLE_EXAMPLES.keys()].join(", ")}.`,
      `Jika type kata, label wajib salah satu dari: ${[...LEVEL_WORD_BANKS.get("7-9")].join(", ")}.`
    );
  }

  if (levelId === "10-plus") {
    rules.push(
      "Untuk level 10-plus, type harus kata. Gunakan satu kata 3-5 suku kata yang masih umum untuk anak, bukan frasa/kategori.",
      `Label wajib salah satu dari: ${[...LEVEL_WORD_BANKS.get("10-plus")].join(", ")}.`
    );
  }

  if (levelId === "kalimat") {
    rules.push(
      "Untuk level kalimat, type harus kalimat. label kalimat tanpa tanda baca dan huruf kecil. display satu kalimat pendek natural dengan titik, 3-5 kata.",
      "Jangan mengulang kalimat yang sama dan jangan membuat lebih dari satu kalimat."
    );
  }

  return rules.join("\n");
}

function sanitizeAiItems(levelId, items, count) {
  const results = [];
  const seen = new Set();

  for (const item of items) {
    const sanitized = sanitizeAiItem(levelId, item);

    if (!sanitized || seen.has(sanitized.label)) {
      continue;
    }

    seen.add(sanitized.label);
    results.push(sanitized);

    if (results.length >= count) {
      break;
    }
  }

  return results;
}

function sanitizeAiItem(levelId, item) {
  let type = sanitizeItemType(levelId, item.type);
  let display = sanitizeDisplay(type, item.display || item.label);
  const label = sanitizeLabel(type, item.label, display);

  if (!type || !label || label.length > 80 || BLOCKED_AI_LABELS.has(label)) {
    return null;
  }

  if ((levelId === "7-9" || levelId === "10-plus") && type === "kata" && label.split(" ").length > 1) {
    return null;
  }

  if (type === "huruf" && !/^[a-z]$/.test(label)) {
    return null;
  }

  if (type === "huruf") {
    display = label.toUpperCase();
  }

  if (type === "sukuKata" && label.length > 3) {
    type = "kata";
  }

  if (levelId === "7-9" && type === "sukuKata" && !SYLLABLE_EXAMPLES.has(label)) {
    return null;
  }

  if ((levelId === "7-9" || levelId === "10-plus") && type === "kata" && !isAllowedAiWord(levelId, label)) {
    return null;
  }

  if (type === "kalimat" && !isReadableSentence(label)) {
    return null;
  }

  if (type === "kata" && hasUnsupportedDisplayChunk(display)) {
    display = label.toUpperCase();
  }

  const aliases = sanitizeAliases([label, display]);
  const difficulty = sanitizeDifficulty(levelId, type, item.difficulty);
  const example = sanitizeExampleForItem(type, label, item.example || "");

  return {
    id: createAiItemId(levelId, type, label),
    level: levelId,
    type,
    label,
    display,
    example,
    aliases,
    difficulty,
    source: "ai"
  };
}

function sanitizeItemType(levelId, type) {
  const normalizedType = String(type || "").trim();

  if (levelId === "4-6") {
    return "huruf";
  }

  if (levelId === "7-9") {
    return normalizedType === "sukuKata" ? "sukuKata" : "kata";
  }

  if (levelId === "10-plus") {
    return "kata";
  }

  if (levelId === "kalimat") {
    return "kalimat";
  }

  return null;
}

function sanitizeDisplay(type, value) {
  const display = String(value || "").replace(/\s+/g, " ").trim();

  if (type === "kalimat") {
    const sentence = display.split(/[.!?]+/).map((part) => part.trim()).find(Boolean) || "";
    return sentence.endsWith(".") ? sentence : `${sentence}.`;
  }

  return display.toUpperCase();
}

function sanitizeLabel(type, labelValue, displayValue) {
  if (type === "huruf") {
    const displayLetter = normalizeText(displayValue).replace(/\s+/g, "").charAt(0);
    return displayLetter || normalizeText(labelValue).charAt(0);
  }

  if (type === "kalimat") {
    return normalizeText(displayValue || labelValue);
  }

  const normalizedDisplay = normalizeText(displayValue);

  if (type === "kata") {
    const parts = normalizedDisplay.split(/\s+/).filter(Boolean);

    if (parts.length > 1 && parts.every((part) => part.length <= 2)) {
      return parts.join("");
    }

    if (normalizedDisplay) {
      return normalizedDisplay;
    }
  }

  const displayLabel = normalizedDisplay.replace(/\s+/g, "");

  if (displayLabel) {
    return displayLabel;
  }

  return normalizeText(labelValue).replace(/\s+/g, "");
}

function sanitizeAliases(values) {
  return [...new Set(values.map(normalizeText).filter(Boolean))].slice(0, 6);
}

function sanitizeExample(value) {
  return String(value || "")
    .replace(/[^\p{L}\p{N}\s.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function sanitizeExampleForItem(type, label, value) {
  if (type === "sukuKata") {
    return SYLLABLE_EXAMPLES.get(label) || "";
  }

  const example = sanitizeExample(value);
  const words = normalizeText(example).split(/\s+/).filter(Boolean);

  if (type === "kata") {
    return words.includes(label) ? example : "";
  }

  if (type === "huruf") {
    return example;
  }

  return "";
}

function isAllowedAiWord(levelId, label) {
  const wordBank = LEVEL_WORD_BANKS.get(levelId);
  return !wordBank || wordBank.has(label);
}

function isReadableSentence(label) {
  const wordCount = normalizeText(label).split(/\s+/).filter(Boolean).length;
  return wordCount >= 3 && wordCount <= 7;
}

function defaultDifficulty(type) {
  if (type === "huruf" || type === "sukuKata") {
    return 1;
  }

  if (type === "kalimat") {
    return 3;
  }

  return 2;
}

function sanitizeDifficulty(levelId, type, value) {
  const fallback = defaultDifficulty(type);
  const difficulty = clampNumber(value, 1, 4, fallback);

  if (levelId === "4-6" || type === "sukuKata") {
    return 1;
  }

  if (levelId === "7-9") {
    return Math.min(3, Math.max(2, difficulty));
  }

  return difficulty;
}

function createAiItemId(levelId, type, label) {
  return `ai-${safeIdPart(levelId)}-${safeIdPart(type)}-${safeIdPart(label)}-${hashText(label).slice(0, 6)}`;
}

function safeIdPart(value) {
  return normalizeText(value).replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 36) || "item";
}

function hashText(value) {
  let hash = 0;

  for (const char of String(value)) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return hash.toString(16);
}

async function readAiContent() {
  const items = await readJsonFile(aiContentFile, []);
  return Array.isArray(items) ? sanitizeCachedAiItems(items) : [];
}

function sanitizeCachedAiItems(items) {
  const results = [];
  const seen = new Set();

  for (const item of items) {
    const levelId = sanitizeLevelId(item.level);
    const sanitized = levelId ? sanitizeAiItem(levelId, item) : null;

    if (!sanitized || seen.has(sanitized.id)) {
      continue;
    }

    seen.add(sanitized.id);
    results.push(sanitized);
  }

  return results;
}

function mergeAiContent(cachedItems, generatedItems) {
  const itemMap = new Map();

  for (const item of [...cachedItems, ...generatedItems]) {
    itemMap.set(item.id, item);
  }

  return [...itemMap.values()];
}

function sanitizeLevelId(value) {
  const levelId = String(value || "").trim();
  return ["4-6", "7-9", "10-plus", "kalimat"].includes(levelId) ? levelId : "";
}

function sanitizeMathMode(value) {
  const mode = String(value || "").trim();
  return MATH_MODES.has(mode) ? mode : "";
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(number)));
}

function resolveStaticFile(pathname) {
  if (pathname === "/") {
    return path.join(projectRoot, "index.html");
  }

  if (pathname === "/vendor/three.module.js") {
    return path.join(projectRoot, "node_modules", "three", "build", "three.module.js");
  }

  const staticRoots = [
    ["/src/", path.join(projectRoot, "src")],
    ["/styles/", path.join(projectRoot, "styles")],
    ["/data/", path.join(projectRoot, "data")],
    ["/assets/", path.join(projectRoot, "public", "assets")],
    ["/public/", path.join(projectRoot, "public")]
  ];

  for (const [prefix, root] of staticRoots) {
    if (pathname.startsWith(prefix)) {
      const relativePath = pathname.slice(prefix.length);
      return safeResolve(root, relativePath);
    }
  }

  return null;
}

function safeResolve(root, relativePath) {
  const filePath = path.resolve(root, relativePath);
  const relative = path.relative(root, filePath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }

  return filePath;
}

async function serveFile(response, filePath) {
  const fileStat = await stat(filePath).catch(() => null);

  if (!fileStat || !fileStat.isFile()) {
    sendText(response, 404, "Not found");
    return;
  }

  const contentType = MIME_TYPES.get(path.extname(filePath).toLowerCase()) || "application/octet-stream";
  response.writeHead(200, {
    "content-type": contentType,
    "content-length": fileStat.size,
    "cache-control": "no-store"
  });
  createReadStream(filePath).pipe(response);
}

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(body);
}

function sendText(response, statusCode, text) {
  response.writeHead(statusCode, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(text);
}

async function readJsonFile(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJsonFile(filePath, data) {
  const tempFile = `${filePath}.tmp`;
  await writeFile(tempFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(tempFile, filePath);
}

function normalizeProgress(progress) {
  return {
    version: 1,
    lastLevelId: progress.lastLevelId ?? null,
    scoreTotal: Number(progress.scoreTotal || 0),
    history: Array.isArray(progress.history) ? progress.history.slice(-25) : [],
    settings: {
      soundEnabled: progress.settings?.soundEnabled !== false,
      saveRecordings: progress.settings?.saveRecordings === true
    }
  };
}

function readRequestBody(request, maxBytes) {
  return new Promise((resolve, reject) => {
    let body = "";
    let received = 0;

    request.on("data", (chunk) => {
      received += chunk.length;

      if (received > maxBytes) {
        reject(new Error("Request body too large"));
        request.destroy();
        return;
      }

      body += chunk;
    });

    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function readRequestBuffer(request, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let received = 0;

    request.on("data", (chunk) => {
      received += chunk.length;

      if (received > maxBytes) {
        reject(new Error("Request body too large"));
        request.destroy();
        return;
      }

      chunks.push(chunk);
    });

    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function getRequestMimeType(contentType = "") {
  return String(contentType).split(";")[0].trim().toLowerCase() || "application/octet-stream";
}

function extensionFromMimeType(mimeType) {
  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  if (mimeType.includes("mpeg")) {
    return "mp3";
  }

  if (mimeType.includes("wav")) {
    return "wav";
  }

  return "webm";
}

function sanitizeExternalError(message) {
  return String(message || "Groq transcription failed").slice(0, 500);
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasUnsupportedDisplayChunk(value) {
  const chunks = normalizeText(value).split(/\s+/).filter(Boolean);
  return chunks.length > 1 && chunks.some((chunk) => !/^[bcdfghjklmnpqrstvwxyz]?[aiueo]$/.test(chunk));
}
