export const MATH_MODES = [
  {
    id: "hitung-angka",
    token: "1",
    label: "Angka",
    symbol: "8",
    title: "Kenal angka",
    description: "Tebak angka, sebelum, dan sesudah.",
    action: "Mulai",
    ai: true
  },
  {
    id: "hitung-urut",
    token: "2",
    label: "Urut",
    symbol: "2 _ 4",
    title: "Urut angka",
    description: "Lengkapi angka yang hilang.",
    action: "Urut",
    ai: true
  },
  {
    id: "hitung-banding",
    token: "3",
    label: "Banding",
    symbol: "7 > 4",
    title: "Besar kecil",
    description: "Pilih angka yang lebih besar atau kecil.",
    action: "Pilih",
    ai: true
  },
  {
    id: "hitung-tambah",
    token: "4",
    label: "Tambah",
    symbol: "3 + 2",
    title: "Tambah angka",
    description: "Jumlahkan angka kecil dan pilih jawabannya.",
    action: "Tambah",
    ai: true
  },
  {
    id: "hitung-kurang",
    token: "5",
    label: "Kurang",
    symbol: "7 - 4",
    title: "Kurang angka",
    description: "Cari sisa angka, hasilnya tidak minus.",
    action: "Kurang",
    ai: true
  },
  {
    id: "hitung-campur",
    token: "6",
    label: "Campur",
    symbol: "+ / -",
    title: "Campur mudah",
    description: "Tambah dan kurang muncul bergantian.",
    action: "Coba",
    ai: true
  },
  {
    id: "hitung-kali",
    token: "7",
    label: "Kali",
    symbol: "2 x 3",
    title: "Perkalian",
    description: "Latihan kali dasar 1 sampai 6.",
    action: "Kali",
    ai: true
  },
  {
    id: "hitung-bagi",
    token: "8",
    label: "Bagi",
    symbol: "12 : 3",
    title: "Pembagian",
    description: "Bagi angka yang hasilnya bulat.",
    action: "Bagi",
    ai: true
  },
  {
    id: "hitung-kali-bagi",
    token: "9",
    label: "Kali/Bagi",
    symbol: "x / :",
    title: "Kali bagi",
    description: "Perkalian dan pembagian dasar tanpa koma.",
    action: "Gas",
    ai: true
  },
  {
    id: "hitung-cerita",
    token: "10",
    label: "Cerita",
    symbol: "+ -",
    title: "Cerita tambah kurang",
    description: "Dengar cerita, lalu pilih hasil tambah atau kurang.",
    action: "Dengar",
    ai: true
  }
];

const MODE_IDS = new Set(MATH_MODES.map((mode) => mode.id));
const STORY_NAMES = ["Ani", "Bima", "Cika", "Dina", "Eka", "Fani"];
const STORY_OBJECTS = ["pensil", "buku", "kue", "balok", "stiker", "kartu"];

export function isMathMode(mode) {
  return MODE_IDS.has(mode);
}

export function getMathModeById(modeId) {
  return MATH_MODES.find((mode) => mode.id === modeId) || MATH_MODES[0];
}

export async function loadAiMathItemsForMode(mode, count = 8) {
  try {
    const generated = await fetchJson("/api/math/ai/generate", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({ mode, count })
    });

    return normalizeAiMathItems(generated.items || [], mode);
  } catch (error) {
    console.warn(error);

    try {
      const cached = await fetchJson(`/api/math/ai/items?mode=${encodeURIComponent(mode)}`);
      return normalizeAiMathItems(cached.items || [], mode);
    } catch (cacheError) {
      console.warn(cacheError);
      return [];
    }
  }
}

export function createMathItems(mode, count = 8) {
  const items = [];
  const seen = new Set();
  let guard = 0;

  while (items.length < count && guard < count * 24) {
    guard += 1;
    const problem = createProblem(mode);

    if (!problem || seen.has(problem.display)) {
      continue;
    }

    seen.add(problem.display);
    items.push(toMathItem(problem, mode, items.length, "local"));
  }

  return items;
}

export function mergeMathItems(localItems, aiItems) {
  const itemMap = new Map();

  for (const item of [...localItems, ...aiItems]) {
    const key = `${item.mode}:${item.display}:${item.label}`;
    itemMap.set(key, item);
  }

  return [...itemMap.values()];
}

function createProblem(mode) {
  if (mode === "hitung-angka") {
    return createNumberProblem();
  }

  if (mode === "hitung-urut") {
    return createSequenceProblem();
  }

  if (mode === "hitung-banding") {
    return createCompareProblem();
  }

  if (mode === "hitung-tambah") {
    return createAdditionProblem();
  }

  if (mode === "hitung-kurang") {
    return createSubtractionProblem();
  }

  if (mode === "hitung-campur") {
    return randomItem([createAdditionProblem, createSubtractionProblem])();
  }

  if (mode === "hitung-kali") {
    return createMultiplicationProblem();
  }

  if (mode === "hitung-bagi") {
    return createDivisionProblem();
  }

  if (mode === "hitung-kali-bagi") {
    return randomItem([createMultiplicationProblem, createDivisionProblem])();
  }

  if (mode === "hitung-cerita") {
    return createStoryProblem();
  }

  return createAdditionProblem();
}

function createNumberProblem() {
  const pattern = randomInt(1, 3);
  const number = randomInt(1, 20);

  if (pattern === 1) {
    return {
      variant: "number",
      operands: [number],
      operator: "number",
      answer: number,
      display: `Angka berapa ini? ${number}`,
      explanation: `Itu angka ${number}.`
    };
  }

  if (pattern === 2) {
    const before = randomInt(2, 20);
    return {
      variant: "number",
      operands: [before],
      operator: "before",
      answer: before - 1,
      display: `Sebelum ${before} = ?`,
      explanation: `Angka sebelum ${before} adalah ${before - 1}.`
    };
  }

  const after = randomInt(1, 19);
  return {
    variant: "number",
    operands: [after],
    operator: "after",
    answer: after + 1,
    display: `Sesudah ${after} = ?`,
    explanation: `Angka sesudah ${after} adalah ${after + 1}.`
  };
}

function createSequenceProblem() {
  const start = randomInt(1, 16);
  const missingIndex = randomInt(0, 2);
  const numbers = [start, start + 1, start + 2];
  const answer = numbers[missingIndex];
  const displayNumbers = numbers.map((number, index) => (index === missingIndex ? "?" : number));

  return {
    variant: "sequence",
    operands: numbers,
    operator: "sequence",
    answer,
    display: `${displayNumbers.join("  ")}`,
    explanation: `Urutannya adalah ${numbers.join(", ")}.`
  };
}

function createCompareProblem() {
  let left = randomInt(1, 20);
  let right = randomInt(1, 20);

  while (left === right) {
    right = randomInt(1, 20);
  }

  const findBig = Math.random() > 0.45;
  const answer = findBig ? Math.max(left, right) : Math.min(left, right);

  return {
    variant: "compare",
    operands: [left, right],
    operator: findBig ? "bigger" : "smaller",
    answer,
    display: `${findBig ? "Lebih besar" : "Lebih kecil"}: ${left} atau ${right}?`,
    explanation: `${answer} adalah angka yang ${findBig ? "lebih besar" : "lebih kecil"}.`,
    choices: shuffle([String(answer), String(left), String(right), String(answer + randomInt(1, 3))])
  };
}

function createAdditionProblem() {
  const left = randomInt(1, 12);
  const right = randomInt(1, 12);
  return {
    variant: "equation",
    operands: [left, right],
    operator: "+",
    answer: left + right,
    display: `${left} + ${right} = ?`,
    explanation: `${left} ditambah ${right} sama dengan ${left + right}.`
  };
}

function createSubtractionProblem() {
  const answer = randomInt(0, 12);
  const right = randomInt(1, 12);
  const left = answer + right;
  return {
    variant: "equation",
    operands: [left, right],
    operator: "-",
    answer,
    display: `${left} - ${right} = ?`,
    explanation: `${left} dikurangi ${right} sama dengan ${answer}.`
  };
}

function createMultiplicationProblem() {
  const left = randomInt(1, 6);
  const right = randomInt(1, 6);
  return {
    variant: "equation",
    operands: [left, right],
    operator: "x",
    answer: left * right,
    display: `${left} x ${right} = ?`,
    explanation: `${left} kali ${right} sama dengan ${left * right}.`
  };
}

function createDivisionProblem() {
  const answer = randomInt(1, 6);
  const right = randomInt(1, 6);
  const left = answer * right;
  return {
    variant: "equation",
    operands: [left, right],
    operator: ":",
    answer,
    display: `${left} : ${right} = ?`,
    explanation: `${left} dibagi ${right} sama dengan ${answer}.`
  };
}

function createStoryProblem() {
  const name = randomItem(STORY_NAMES);
  const object = randomItem(STORY_OBJECTS);
  const addition = Math.random() > 0.35;

  if (addition) {
    const left = randomInt(2, 9);
    const right = randomInt(1, 8);
    return {
      variant: "story",
      operands: [left, right],
      operator: "+",
      answer: left + right,
      display: `${name} punya ${left} ${object}. Ia mendapat ${right} lagi. Jadi berapa?`,
      explanation: `${left} + ${right} = ${left + right}.`
    };
  }

  const answer = randomInt(1, 8);
  const right = randomInt(1, 7);
  const left = answer + right;
  return {
    variant: "story",
    operands: [left, right],
    operator: "-",
    answer,
    display: `${name} punya ${left} ${object}. ${right} dipakai. Sisa berapa?`,
    explanation: `${left} - ${right} = ${answer}.`
  };
}

function toMathItem(problem, mode, index, source) {
  return {
    id: `${source}-math-${mode}-${index + 1}-${Math.random().toString(16).slice(2, 7)}`,
    categoryId: "berhitung",
    level: "dasar",
    type: "math",
    variant: problem.variant || "equation",
    mode,
    label: String(problem.answer),
    display: problem.display,
    example: problem.explanation || "Pilih jawaban yang benar.",
    explanation: problem.explanation || "",
    answer: Number(problem.answer),
    operator: problem.operator,
    operands: Array.isArray(problem.operands) ? problem.operands : [],
    choices: createChoices(problem),
    source
  };
}

function createChoices(problem) {
  const answer = Number(problem.answer);
  const explicitChoices = Array.isArray(problem.choices)
    ? problem.choices.map((choice) => String(choice)).filter(Boolean)
    : [];
  const choices = new Set([String(answer), ...explicitChoices]);
  const offsets = shuffle([-4, -3, -2, -1, 1, 2, 3, 4, 5]);

  for (const offset of offsets) {
    const candidate = answer + offset;

    if (candidate < 0) {
      continue;
    }

    choices.add(String(candidate));

    if (choices.size >= 5) {
      break;
    }
  }

  const wrongChoices = [...choices].filter((choice) => choice !== String(answer));
  return shuffle([String(answer), ...shuffle(wrongChoices).slice(0, 4)]);
}

function normalizeAiMathItems(items, mode) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item, index) => normalizeAiMathItem(item, mode, index))
    .filter(Boolean);
}

function normalizeAiMathItem(item, mode, index) {
  const answer = Number(item.answer ?? item.label);
  const display = String(item.display || "").replace(/\s+/g, " ").trim();

  if (!Number.isFinite(answer) || !display) {
    return null;
  }

  return {
    id: String(item.id || `ai-math-${mode}-${index + 1}-${Math.random().toString(16).slice(2, 7)}`),
    categoryId: "berhitung",
    level: "dasar",
    type: "math",
    variant: item.variant === "story" ? "story" : item.variant || "equation",
    mode: isMathMode(item.mode) ? item.mode : mode,
    label: String(Math.round(answer)),
    display,
    example: String(item.explanation || item.example || "Pilih jawaban yang benar.").slice(0, 120),
    explanation: String(item.explanation || item.example || "").slice(0, 120),
    answer: Math.round(answer),
    operator: String(item.operator || ""),
    operands: Array.isArray(item.operands) ? item.operands.map(Number).filter(Number.isFinite) : [],
    choices: Array.isArray(item.choices) ? item.choices.map((choice) => String(choice)).filter(Boolean).slice(0, 5) : [],
    source: "ai"
  };
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || `Gagal memuat ${url}`);
  }

  return payload;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const queue = [...items];

  for (let index = queue.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [queue[index], queue[swapIndex]] = [queue[swapIndex], queue[index]];
  }

  return queue;
}
