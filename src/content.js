const REQUIRED_CATEGORY_FIELDS = ["id", "label", "title", "description", "status", "preview"];
const REQUIRED_LEVEL_FIELDS = ["id", "label", "title", "description", "defaultItemCount"];
const REQUIRED_ITEM_FIELDS = ["id", "level", "type", "label", "display", "aliases", "difficulty"];

export async function loadContent() {
  const [categories, levels, items, aiStatus] = await Promise.all([
    fetchJson("/data/categories.json"),
    fetchJson("/data/levels.json"),
    fetchJson("/data/content.json"),
    loadAiContentStatus()
  ]);

  validateList("categories", categories, REQUIRED_CATEGORY_FIELDS);
  validateList("levels", levels, REQUIRED_LEVEL_FIELDS);
  validateList("content", items, REQUIRED_ITEM_FIELDS);

  return { categories, levels, items, aiStatus };
}

export function getLevelById(content, levelId) {
  return content.levels.find((level) => level.id === levelId) || null;
}

export function getItemsByLevel(content, levelId) {
  return content.items
    .filter((item) => item.level === levelId)
    .sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id));
}

export async function loadAiItemsForLevel(levelId, count = 8) {
  try {
    const generated = await fetchJson("/api/content/ai/generate", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({ levelId, count })
    });

    validateList("ai-content", generated.items || [], REQUIRED_ITEM_FIELDS);
    return generated.items || [];
  } catch (error) {
    console.warn(error);

    try {
      const cached = await fetchJson(`/api/content/ai/items?levelId=${encodeURIComponent(levelId)}`);
      validateList("ai-content-cache", cached.items || [], REQUIRED_ITEM_FIELDS);
      return cached.items || [];
    } catch (cacheError) {
      console.warn(cacheError);
      return [];
    }
  }
}

export function mergeItems(localItems, aiItems) {
  const itemMap = new Map();

  for (const item of [...localItems, ...aiItems]) {
    itemMap.set(item.id, item);
  }

  return [...itemMap.values()];
}

async function loadAiContentStatus() {
  try {
    return await fetchJson("/api/content/ai/status");
  } catch (error) {
    console.warn(error);
    return {
      available: false,
      provider: "groq",
      model: null
    };
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || `Gagal memuat ${url}`);
  }

  return payload;
}

function validateList(name, value, fields) {
  if (!Array.isArray(value)) {
    throw new Error(`${name} harus berupa array.`);
  }

  for (const entry of value) {
    for (const field of fields) {
      if (!(field in entry)) {
        throw new Error(`${name}.${entry.id || "unknown"} belum punya field ${field}.`);
      }
    }
  }
}
