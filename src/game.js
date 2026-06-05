export function createSession({ levelId, mode, items, itemCount, categoryId = "membaca" }) {
  const queue = createItemQueue(items, itemCount);

  return {
    id: createSessionId(),
    categoryId,
    levelId,
    mode,
    startedAt: new Date().toISOString(),
    currentIndex: 0,
    itemCount: queue.length,
    items: queue,
    attempts: [],
    score: 0,
    stars: 0,
    choiceOptions: {}
  };
}

function createItemQueue(items, itemCount) {
  const aiItems = items.filter((item) => item.source === "ai");
  const localItems = items.filter((item) => item.source !== "ai");
  return [...shuffle(aiItems), ...shuffle(localItems)].slice(0, itemCount);
}

function shuffle(items) {
  const queue = [...items];

  for (let index = queue.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [queue[index], queue[swapIndex]] = [queue[swapIndex], queue[index]];
  }

  return queue;
}

export function getCurrentItem(session) {
  return session?.items[session.currentIndex] || null;
}

export function getChoiceOptions(session, item) {
  if (!session || !item) {
    return [];
  }

  if (!session.choiceOptions[item.id]) {
    session.choiceOptions[item.id] = createChoiceOptions(item, session.items);
  }

  return session.choiceOptions[item.id];
}

export function submitAttempt(session, { item, result, source, transcript, confidence }) {
  const score = calculateAttemptScore(result);
  const unlocked = result === "exact";
  const attempt = {
    itemId: item.id,
    target: item.label,
    transcript,
    result,
    source,
    confidence,
    explanation: item.explanation || item.example || "",
    score,
    unlocked,
    createdAt: new Date().toISOString()
  };

  session.attempts.push(attempt);

  if (unlocked) {
    session.score += score;
    session.currentIndex += 1;
  }

  session.stars = calculateStars(session);

  return attempt;
}

function createChoiceOptions(item, items) {
  const correct = createChoiceOption(getChoiceDisplayForItem(item), item.label, true);
  const options = new Map();
  const candidates = [
    ...getExplicitChoices(item),
    ...createSimilarDisplays(item),
    ...items
      .filter((candidate) => candidate.id !== item.id && candidate.type === item.type)
      .map(getChoiceDisplayForItem)
  ];

  for (const candidate of candidates) {
    const label = normalizeText(candidate);

    if (!label || label === item.label || options.has(label)) {
      continue;
    }

    options.set(label, createChoiceOption(candidate, label, false));

    if (options.size >= 6) {
      break;
    }
  }

  if (options.size < 2) {
    for (const fallback of createFallbackDisplays(item)) {
      const label = normalizeText(fallback);

      if (!label || label === item.label || options.has(label)) {
        continue;
      }

      options.set(label, createChoiceOption(fallback, label, false));

      if (options.size >= 6) {
        break;
      }
    }
  }

  return shuffle([correct, ...shuffle([...options.values()]).slice(0, 2)]);
}

function getExplicitChoices(item) {
  if (!Array.isArray(item.choices)) {
    return [];
  }

  return item.choices
    .map((choice) => String(choice ?? "").trim())
    .filter(Boolean);
}

function getChoiceDisplayForItem(item) {
  if (item.type === "math") {
    return item.label;
  }

  if (item.type === "huruf") {
    return String(item.label || item.display || "").trim().charAt(0).toUpperCase();
  }

  return item.display || item.label;
}

function createChoiceOption(display, value, correct) {
  return {
    display: normalizeDisplayForChoice(display),
    value,
    correct
  };
}

function createSimilarDisplays(item) {
  if (item.type === "math") {
    return createMathDistractors(item);
  }

  if (item.type === "huruf") {
    return createLetterDistractors(item.label).map((letter) => letter.toUpperCase());
  }

  if (item.type === "sukuKata") {
    return createSyllableDistractors(item.display || item.label);
  }

  if (item.type === "kalimat") {
    return createSentenceDistractors(item.display || item.label);
  }

  const display = String(item.display || item.label).toUpperCase();
  const chunks = display.split(/\s+/).filter(Boolean);

  if (chunks.length > 1 && chunks.every((chunk) => chunk.length <= 2)) {
    return createChunkDistractors(chunks);
  }

  return createWordDistractors(display);
}

function createSyllableDistractors(display) {
  const syllable = String(display || "").replace(/\s+/g, "").toUpperCase();
  const vowel = syllable.match(/[AIUEO]/)?.[0] || "A";
  const consonants = ["B", "D", "K", "M", "P", "S", "T", "L"];
  const results = [];

  for (const consonant of consonants) {
    const option = `${consonant}${vowel}`;

    if (option === syllable) {
      continue;
    }

    results.push(option);

    if (results.length >= 4) {
      break;
    }
  }

  return results;
}

function createLetterDistractors(label) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const current = String(label || "").toUpperCase();
  const startIndex = Math.max(0, alphabet.indexOf(current));
  return [
    alphabet[(startIndex + 1) % alphabet.length],
    alphabet[(startIndex + 3) % alphabet.length],
    alphabet[(startIndex + 5) % alphabet.length]
  ];
}

function createChunkDistractors(chunks) {
  const consonants = ["B", "D", "K", "M", "P", "S", "T", "L"];
  const results = [];
  const lastIndex = chunks.length - 1;
  const last = chunks[lastIndex];
  const vowel = last.match(/[AIUEO]/)?.[0] || "A";

  for (const consonant of consonants) {
    const replacement = `${consonant}${vowel}`;

    if (replacement === last) {
      continue;
    }

    const nextChunks = [...chunks];
    nextChunks[lastIndex] = replacement;
    results.push(nextChunks.join(" "));

    if (results.length >= 4) {
      break;
    }
  }

  if (chunks.length > 1) {
    const repeated = [...chunks];
    repeated[lastIndex] = chunks[0];
    results.push(repeated.join(" "));
  }

  return results;
}

function createWordDistractors(display) {
  const letters = String(display).replace(/\s+/g, "").toUpperCase().split("");
  const results = [];

  if (letters.length <= 1) {
    return [];
  }

  const replacements = ["B", "D", "K", "M", "P", "S", "T"];
  const lastIndex = letters.length - 1;

  for (const replacement of replacements) {
    if (letters[lastIndex] === replacement) {
      continue;
    }

    const next = [...letters];
    next[lastIndex] = replacement;
    results.push(next.join(""));

    if (results.length >= 4) {
      break;
    }
  }

  return results;
}

function createSentenceDistractors(display) {
  const sentence = String(display || "").replace(/[.!?]+$/g, "").trim();
  const words = sentence.split(/\s+/).filter(Boolean);

  if (words.length < 2) {
    return [];
  }

  const replacements = ["buku", "bola", "pagi", "taman", "rumah", "sekolah"];
  const results = [];
  const lastIndex = words.length - 1;

  for (const replacement of replacements) {
    if (normalizeText(words[lastIndex]) === replacement) {
      continue;
    }

    const nextWords = [...words];
    nextWords[lastIndex] = replacement;
    results.push(`${nextWords.join(" ")}.`);

    if (results.length >= 4) {
      break;
    }
  }

  return results;
}

function createMathDistractors(item) {
  const answer = Number(item.label);

  if (!Number.isFinite(answer)) {
    return [];
  }

  const offsets = shuffle([-3, -2, -1, 1, 2, 3, 4, 5]);
  const results = [];

  for (const offset of offsets) {
    const candidate = answer + offset;

    if (candidate < 0 || candidate === answer) {
      continue;
    }

    results.push(String(candidate));

    if (results.length >= 6) {
      break;
    }
  }

  return results;
}

function createFallbackDisplays(item) {
  if (item.type === "math") {
    return ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
  }

  if (item.type === "huruf") {
    return ["A", "B", "C", "D", "E"];
  }

  if (item.type === "kalimat") {
    return ["Saya baca buku.", "Ibu masak nasi.", "Aku pergi pagi."];
  }

  return ["BA BA", "BA DA", "BA KA", "MA MA", "SA SA", "TA TA"];
}

function normalizeDisplayForChoice(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+/g, "");
}

export function isSessionComplete(session) {
  return !session || session.currentIndex >= session.items.length;
}

export function getSessionSummary(session) {
  const correctCount = session.attempts.filter((attempt) => attempt.result === "exact").length;
  const closeCount = session.attempts.filter((attempt) => attempt.result === "close").length;
  const missCount = session.attempts.filter((attempt) => attempt.result === "miss").length;

  return {
    id: session.id,
    categoryId: session.categoryId,
    levelId: session.levelId,
    mode: session.mode,
    startedAt: session.startedAt,
    endedAt: new Date().toISOString(),
    itemCount: session.items.length,
    correctCount,
    closeCount,
    missCount,
    score: session.score,
    stars: calculateStars(session),
    attempts: session.attempts
  };
}

function calculateAttemptScore(result) {
  if (result === "exact") {
    return 10;
  }

  return 0;
}

function calculateStars(session) {
  const maxScore = Math.max(1, session.items.length * 10);
  const ratio = session.score / maxScore;

  if (ratio >= 0.8) {
    return 3;
  }

  if (ratio >= 0.55) {
    return 2;
  }

  if (ratio > 0) {
    return 1;
  }

  return 0;
}

function createSessionId() {
  return `session-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}
