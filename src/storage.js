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

export async function loadProgress() {
  try {
    const response = await fetch("/api/cache/progress");

    if (!response.ok) {
      throw new Error("Cache progress belum bisa dibaca.");
    }

    return normalizeProgress(await response.json());
  } catch (error) {
    console.warn(error);
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export async function saveProgress(progress) {
  const response = await fetch("/api/cache/progress", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(normalizeProgress(progress))
  });

  if (!response.ok) {
    throw new Error("Cache progress belum bisa disimpan.");
  }

  return normalizeProgress(await response.json());
}

export async function resetProgress() {
  const response = await fetch("/api/cache/reset", {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error("Cache progress belum bisa direset.");
  }

  return normalizeProgress(await response.json());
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
