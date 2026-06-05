import { loadAiItemsForLevel, loadContent, getItemsByLevel, getLevelById, mergeItems } from "./content.js";
import { createSession, getChoiceOptions, getCurrentItem, getSessionSummary, isSessionComplete, submitAttempt } from "./game.js";
import { isRecordingSupported, recordOnce } from "./recording.js";
import { createScene } from "./scene.js";
import { createMathItems, isMathMode, loadAiMathItemsForMode, MATH_MODES, mergeMathItems } from "./math.js";
import { isSpeechPlaybackSupported, speakReadingText, stopReadingSpeech } from "./speaker.js";
import { evaluateSpeech, loadSpeechStatus, transcribeAudio } from "./speech.js";
import { loadProgress, resetProgress, saveProgress } from "./storage.js";
import { setSoundtrackDucked, setSoundtrackEnabled, startSoundtrack } from "./soundtrack.js";
import { mount } from "./ui.js";

const canvas = document.querySelector("#scene-canvas");
const root = document.querySelector("#app");
const MATH_STORY_MODE = "hitung-cerita";

const scene = createScene(canvas);
const ui = mount(root, {
  onEnterApp,
  onSelectCategory,
  onSelectLevel,
  onStartMode,
  onBackToCategories,
  onBackToLevels,
  onBackToModes,
  onSpeechAttempt,
  onChoiceAttempt,
  onSpeakPrompt,
  onStartAgain,
  onResetProgress
});

const state = {
  content: null,
  progress: null,
  selectedCategoryId: "membaca",
  selectedLevelId: null,
  session: null,
  feedback: null,
  isListening: false,
  isSpeaking: false,
  speechPromptId: 0,
  speechStatus: null,
  speechSupported: false,
  speechPlaybackSupported: false,
  aiStatus: null
};

window.addEventListener("beforeunload", onBeforeUnload);

start();

async function start() {
  ui.renderLoading("Menyiapkan latihan...");

  try {
    const [content, progress, speechStatus] = await Promise.all([loadContent(), loadProgress(), loadSpeechStatus()]);
    state.content = content;
    state.progress = progress;
    state.speechStatus = speechStatus;
    state.speechSupported = Boolean(speechStatus.available && isRecordingSupported());
    state.speechPlaybackSupported = isSpeechPlaybackSupported();
    state.aiStatus = content.aiStatus;
    state.selectedLevelId = progress.lastLevelId || content.levels[0]?.id || null;

    const firstItem = content.items[0];
    if (firstItem) {
      scene.showCard(firstItem, "idle");
    }

    renderSplash();
  } catch (error) {
    ui.renderError("Aplikasi belum bisa dimuat.", getErrorMessage(error));
  }
}

function renderSplash() {
  ui.renderSplash({
    scoreTotal: state.progress.scoreTotal,
    selectedLevelId: state.selectedLevelId
  });
}

function onEnterApp() {
  activateSoundtrack();
  renderCategorySelect();
}

function renderCategorySelect() {
  ui.renderCategorySelect({
    categories: state.content.categories,
    selectedCategoryId: state.selectedCategoryId,
    scoreTotal: state.progress.scoreTotal
  });
}

function onSelectCategory(categoryId) {
  activateSoundtrack();
  state.selectedCategoryId = categoryId;

  if (categoryId === "membaca") {
    renderLevelSelect();
    return;
  }

  if (categoryId === "berhitung") {
    renderMathModeSelect();
    return;
  }

  const category = getCategoryById(categoryId);
  ui.renderCategoryPlaceholder({
    category,
    scoreTotal: state.progress.scoreTotal
  });
}

async function onBackToCategories() {
  const confirmed = await confirmExitSession();

  if (!confirmed) {
    return;
  }

  activateSoundtrack();
  clearSession();
  renderCategorySelect();
}

function renderLevelSelect() {
  ui.renderLevelSelect({
    levels: state.content.levels,
    selectedLevelId: state.selectedLevelId,
    scoreTotal: state.progress.scoreTotal,
    aiStatus: state.aiStatus
  });
}

function onSelectLevel(levelId) {
  activateSoundtrack();
  state.selectedLevelId = levelId;
  state.progress.lastLevelId = levelId;
  saveProgress(state.progress).catch(console.warn);
  renderModeSelect();
}

function renderModeSelect() {
  const level = getLevelById(state.content, state.selectedLevelId);
  ui.renderModeSelect({ level, aiStatus: state.aiStatus });
}

function renderMathModeSelect() {
  ui.renderMathModeSelect({
    modes: MATH_MODES,
    scoreTotal: state.progress.scoreTotal,
    aiStatus: state.aiStatus
  });
}

async function onStartMode(mode) {
  const confirmed = await confirmStartMode(mode);

  if (!confirmed) {
    return;
  }

  activateSoundtrack();
  stopPromptPlayback();

  if (isMathMode(mode)) {
    await startMathMode(mode);
    return;
  }

  state.selectedCategoryId = "membaca";
  const level = getLevelById(state.content, state.selectedLevelId);
  const localItems = getItemsByLevel(state.content, state.selectedLevelId);
  let items = localItems;

  if (state.aiStatus?.available) {
    ui.renderLoading("Mengambil kartu acak dari AI...");
    const aiItems = await loadAiItemsForLevel(state.selectedLevelId, getAiItemCount(state.selectedLevelId));
    items = mergeItems(localItems, aiItems);
  }

  state.session = createSession({
    categoryId: "membaca",
    levelId: state.selectedLevelId,
    mode,
    items,
    itemCount: level?.defaultItemCount || 8
  });
  state.feedback = null;

  renderPractice();

  if (mode === "dengar-kata") {
    playCurrentPrompt();
  }
}

function confirmStartMode(mode) {
  const confirmation = getStartConfirmation(mode);

  return ui.confirmAction({
    title: `Mulai ${confirmation.title}?`,
    detail: confirmation.detail,
    confirmText: "Mulai",
    cancelText: "Batal",
    variant: "start",
    badgeText: "GO"
  });
}

function getStartConfirmation(mode) {
  if (isMathMode(mode)) {
    const mathMode = MATH_MODES.find((item) => item.id === mode);
    return {
      title: mathMode?.title || "game berhitung",
      detail: state.aiStatus?.available
        ? "Soal akan diacak, bisa dari AI atau fallback lokal."
        : "Soal akan diacak dari latihan lokal."
    };
  }

  const readingModes = {
    "misi-baca": {
      title: "Baca kartu",
      detail: "Mic akan dipakai untuk mengecek bacaanmu."
    },
    "kejar-bintang": {
      title: "Kejar skor",
      detail: "Baca beberapa kartu dan kumpulkan bintang."
    },
    "pilih-kata": {
      title: "Cocokkan kata",
      detail: "Pilih tulisan yang sama dengan kartu besar."
    },
    "dengar-kata": {
      title: "Dengar kata",
      detail: "Dengarkan suara, lalu pilih tulisan yang cocok."
    }
  };

  return readingModes[mode] || {
    title: "permainan",
    detail: "Permainan akan dimulai setelah tombol Mulai ditekan."
  };
}

async function startMathMode(mode) {
  state.selectedCategoryId = "berhitung";
  const itemCount = getMathItemCount(mode);
  const localItems = createMathItems(mode, itemCount);
  let items = localItems;

  if (state.aiStatus?.available) {
    ui.renderLoading("Mengambil soal berhitung dari AI...");
    const aiItems = await loadAiMathItemsForMode(mode, itemCount);
    items = mergeMathItems(localItems, aiItems);
  }

  state.session = createSession({
    categoryId: "berhitung",
    levelId: "math-dasar",
    mode,
    items,
    itemCount
  });
  state.feedback = null;
  renderPractice();

  if (mode === MATH_STORY_MODE) {
    playCurrentStoryPrompt();
  }
}

function renderPractice() {
  const item = getCurrentItem(state.session);

  if (!item) {
    finishSession();
    return;
  }

  const hiddenAudioItem = state.session.mode === "dengar-kata"
    ? { ...item, display: "?", example: "" }
    : item;

  scene.showCard(hiddenAudioItem, state.isListening || state.isSpeaking ? "listening" : "idle");
  ui.renderPractice({
    item,
    session: state.session,
    choices: isChoiceMode(state.session.mode) ? getChoiceOptions(state.session, item) : [],
    feedback: state.feedback,
    isListening: state.isListening,
    isSpeaking: state.isSpeaking,
    speechSupported: state.speechSupported,
    speechPlaybackSupported: state.speechPlaybackSupported,
    speechStatus: state.speechStatus,
    scoreTotal: state.progress.scoreTotal
  });
}

async function onBackToLevels() {
  const confirmed = await confirmExitSession();

  if (!confirmed) {
    return;
  }

  clearSession();

  if (state.selectedCategoryId === "berhitung") {
    renderMathModeSelect();
    return;
  }

  renderLevelSelect();
}

async function onBackToModes() {
  const confirmed = await confirmExitSession();

  if (!confirmed) {
    return;
  }

  clearSession();

  if (state.selectedCategoryId === "berhitung") {
    renderMathModeSelect();
    return;
  }

  renderModeSelect();
}

async function onChoiceAttempt(value) {
  const item = getCurrentItem(state.session);

  if (!item || !isChoiceMode(state.session?.mode)) {
    return;
  }

  if (isPromptSpeechMode(state.session.mode) && state.isSpeaking) {
    state.feedback = {
      type: "info",
      title: "Dengarkan dulu.",
      detail: state.session.mode === MATH_STORY_MODE
        ? "Pilih jawaban setelah cerita selesai."
        : "Pilih jawaban setelah suara selesai."
    };
    renderPractice();
    return;
  }

  const result = value === item.label ? "exact" : "miss";
  await handleAttempt(result, {
    source: isMathMode(state.session.mode)
      ? "math-choice"
      : state.session.mode === "dengar-kata" ? "audio-choice" : "choice",
    transcript: value
  });
}

async function onSpeakPrompt() {
  if (state.session?.mode === MATH_STORY_MODE) {
    await playCurrentStoryPrompt();
    return;
  }

  await playCurrentPrompt();
}

async function playCurrentPrompt() {
  const item = getCurrentItem(state.session);

  if (!item || state.session?.mode !== "dengar-kata" || state.isSpeaking) {
    return;
  }

  const sessionId = state.session.id;
  const itemId = item.id;
  const promptId = state.speechPromptId + 1;
  state.speechPromptId = promptId;

  if (!state.speechPlaybackSupported) {
    state.feedback = {
      type: "warning",
      title: "Suara belum tersedia.",
      detail: "Browser ini belum bisa memutar suara kata."
    };
    renderPractice();
    return;
  }

  state.isSpeaking = true;
  updateSoundtrackDucking();
  state.feedback = {
    type: "info",
    title: "Dengarkan.",
    detail: "Pilih kartu yang cocok dengan suara."
  };
  scene.setListeningState(true);
  renderPractice();

  try {
    await speakReadingText(getPromptText(item));
  } catch (error) {
    if (state.speechPromptId !== promptId) {
      return;
    }

    state.feedback = {
      type: "warning",
      title: "Suara belum berhasil.",
      detail: getErrorMessage(error)
    };
  } finally {
    if (
      state.speechPromptId !== promptId ||
      !state.session ||
      state.session.id !== sessionId ||
      getCurrentItem(state.session)?.id !== itemId
    ) {
      return;
    }

    state.isSpeaking = false;
    updateSoundtrackDucking();
    scene.setListeningState(false);

    if (state.session && state.session.mode === "dengar-kata" && !isSessionComplete(state.session)) {
      renderPractice();
    }
  }
}

async function playCurrentStoryPrompt() {
  const item = getCurrentItem(state.session);

  if (!item || state.session?.mode !== MATH_STORY_MODE || state.isSpeaking) {
    return;
  }

  const sessionId = state.session.id;
  const itemId = item.id;
  const promptId = state.speechPromptId + 1;
  state.speechPromptId = promptId;

  if (!state.speechPlaybackSupported) {
    state.feedback = {
      type: "warning",
      title: "Suara belum tersedia.",
      detail: "Browser ini belum bisa membacakan soal cerita."
    };
    renderPractice();
    return;
  }

  state.isSpeaking = true;
  updateSoundtrackDucking();
  state.feedback = {
    type: "info",
    title: "Dengarkan cerita.",
    detail: "Setelah suara selesai, pilih angka yang benar."
  };
  scene.setListeningState(true);
  renderPractice();

  try {
    await speakReadingText(getMathStoryPromptText(item));
  } catch (error) {
    if (state.speechPromptId !== promptId) {
      return;
    }

    state.feedback = {
      type: "warning",
      title: "Cerita belum berhasil dibacakan.",
      detail: getErrorMessage(error)
    };
  } finally {
    if (
      state.speechPromptId !== promptId ||
      !state.session ||
      state.session.id !== sessionId ||
      getCurrentItem(state.session)?.id !== itemId
    ) {
      return;
    }

    state.isSpeaking = false;
    updateSoundtrackDucking();
    scene.setListeningState(false);

    if (state.session && state.session.mode === MATH_STORY_MODE && !isSessionComplete(state.session)) {
      renderPractice();
    }
  }
}

async function onSpeechAttempt() {
  const item = getCurrentItem(state.session);

  if (!item || state.isListening) {
    return;
  }

  if (!state.speechSupported) {
    state.feedback = {
      type: "warning",
      title: "Mic game belum tersedia.",
      detail: getSpeechUnavailableMessage()
    };
    renderPractice();
    return;
  }

  state.isListening = true;
  updateSoundtrackDucking();
  state.feedback = {
    type: "info",
    title: "Merekam suara...",
    detail: "Baca tulisan di kartu."
  };
  scene.setListeningState(true);
  renderPractice();

  try {
    const audioBlob = await recordOnce({ durationMs: getRecordingDuration(item) });
    state.feedback = {
      type: "info",
      title: "Membuka kartu...",
      detail: "Sebentar ya."
    };
    renderPractice();

    const transcript = await transcribeAudio(audioBlob);
    const evaluation = evaluateSpeech(transcript, item);
    await handleAttempt(evaluation.result, {
      source: "groq-whisper",
      transcript,
      confidence: evaluation.confidence
    });
  } catch (error) {
    state.feedback = {
      type: "warning",
      title: "Cek suara belum berhasil.",
      detail: getErrorMessage(error)
    };
  } finally {
    state.isListening = false;
    updateSoundtrackDucking();
    scene.setListeningState(false);

    if (state.session && !isSessionComplete(state.session)) {
      renderPractice();
    }
  }
}

async function handleAttempt(result, options = {}) {
  if (!state.session) {
    return;
  }

  const item = getCurrentItem(state.session);
  const attempt = submitAttempt(state.session, {
    item,
    result,
    source: options.source || "speech",
    transcript: options.transcript || "",
    confidence: options.confidence || null
  });

  state.feedback = createFeedback(attempt);

  if (attempt.result === "exact") {
    state.progress.scoreTotal += attempt.score;
    try {
      state.progress = await saveProgress(state.progress);
    } catch (error) {
      console.warn(error);
    }

    scene.playReward("success");
  } else if (attempt.source === "choice" || attempt.source === "audio-choice" || attempt.source === "math-choice") {
    scene.playReward("close");
  }

  if (isSessionComplete(state.session)) {
    await finishSession();
    return;
  }

  const shouldPlayNextPrompt = attempt.result === "exact" && isPromptSpeechMode(state.session?.mode);
  renderPractice();

  if (shouldPlayNextPrompt) {
    if (state.session?.mode === MATH_STORY_MODE) {
      playCurrentStoryPrompt();
    } else {
      playCurrentPrompt();
    }
  }
}

async function finishSession() {
  stopPromptPlayback();
  const summary = getSessionSummary(state.session);
  state.progress.history = [...state.progress.history, summary].slice(-25);

  try {
    state.progress = await saveProgress(state.progress);
  } catch (error) {
    console.warn(error);
  }

  state.session = null;
  ui.renderSummary({ summary, progress: state.progress });
}

function onStartAgain() {
  activateSoundtrack();

  if (state.selectedCategoryId === "berhitung") {
    renderMathModeSelect();
    return;
  }

  renderModeSelect();
}

async function onResetProgress() {
  const confirmed = await ui.confirmAction({
    title: "Reset skor?",
    detail: "Skor dan riwayat petualangan akan diulang dari awal.",
    confirmText: "Reset",
    cancelText: "Batal"
  });

  if (!confirmed) {
    return;
  }

  stopPromptPlayback();
  ui.renderLoading("Mengulang petualangan...");

  try {
    state.progress = await resetProgress();
    state.selectedCategoryId = "membaca";
    state.selectedLevelId = state.content.levels[0]?.id || null;
    state.session = null;
    state.feedback = null;
    renderSplash();
  } catch (error) {
    ui.renderError("Reset belum berhasil.", getErrorMessage(error));
  }
}

function createFeedback(attempt) {
  if (attempt.result === "exact") {
    if (attempt.source === "math-choice") {
      return {
        type: "success",
        title: "Benar.",
        detail: attempt.explanation || "Jawabanmu pas. Lanjut ke soal berikutnya."
      };
    }

    if (attempt.source === "audio-choice") {
      return {
        type: "success",
        title: "Benar.",
        detail: "Pilihanmu cocok dengan suara. Lanjut ke tantangan berikutnya."
      };
    }

    if (attempt.source === "choice") {
      return {
        type: "success",
        title: "Benar.",
        detail: "Kartu yang kamu pilih cocok. Lanjut ke tantangan berikutnya."
      };
    }

    return {
      type: "success",
      title: "Kartu terbuka.",
      detail: attempt.transcript ? `Terdengar: "${attempt.transcript}". Lanjut ke tantangan berikutnya.` : "Lanjut ke tantangan berikutnya."
    };
  }

  if (attempt.result === "close") {
    return {
      type: "warning",
      title: "Hampir.",
      detail: attempt.transcript ? `Terdengar: "${attempt.transcript}". Coba baca lagi.` : "Coba baca lagi."
    };
  }

  return {
    type: "danger",
    title: attempt.source === "math-choice"
      ? "Coba lagi."
      : attempt.source === "choice" || attempt.source === "audio-choice" ? "Belum cocok." : "Belum terbuka.",
    detail: attempt.source === "math-choice"
      ? attempt.explanation
        ? `Belum pas. Coba cek: ${attempt.explanation}`
        : `Jawaban ${attempt.transcript || "itu"} belum pas. Hitung sekali lagi.`
      : attempt.source === "audio-choice"
      ? "Dengarkan lagi, lalu pilih tulisan yang cocok."
      : attempt.source === "choice"
        ? "Pilih kartu yang tulisannya sama."
        : attempt.transcript ? `Terdengar: "${attempt.transcript}". Coba baca lagi.` : "Coba baca lagi."
  };
}

function isChoiceMode(mode) {
  return mode === "pilih-kata" || mode === "dengar-kata" || isMathMode(mode);
}

function isPromptSpeechMode(mode) {
  return mode === "dengar-kata" || mode === MATH_STORY_MODE;
}

function hasActiveSession() {
  return Boolean(state.session && !isSessionComplete(state.session));
}

async function confirmExitSession() {
  if (!hasActiveSession()) {
    return true;
  }

  return ui.confirmAction({
    title: "Keluar dari game?",
    detail: "Sesi yang belum selesai akan ditutup. Skor yang sudah benar tetap tersimpan.",
    confirmText: "Keluar",
    cancelText: "Lanjut main",
    badgeText: "!"
  });
}

function clearSession() {
  stopPromptPlayback();
  state.session = null;
  state.feedback = null;
}

function onBeforeUnload(event) {
  if (!hasActiveSession()) {
    return;
  }

  event.preventDefault();
  event.returnValue = "";
}

function stopPromptPlayback() {
  state.speechPromptId += 1;
  state.isSpeaking = false;
  scene.setListeningState(false);
  stopReadingSpeech();
  updateSoundtrackDucking();
}

function activateSoundtrack() {
  const enabled = state.progress?.settings?.soundEnabled !== false;
  setSoundtrackEnabled(enabled);
  startSoundtrack({ enabled }).catch(console.warn);
  updateSoundtrackDucking();
}

function updateSoundtrackDucking() {
  setSoundtrackDucked(Boolean(state.isSpeaking || state.isListening));
}

function getPromptText(item) {
  if (item.type === "kalimat") {
    return item.display || item.label;
  }

  if (item.type === "huruf") {
    const letter = String(item.label || item.display || "").trim().charAt(0).toUpperCase();
    return `Huruf ${letter}`;
  }

  return item.label || item.display;
}

function getMathStoryPromptText(item) {
  const display = String(item.display || "").replace(/\s+/g, " ").trim();

  if (!display) {
    return "Dengarkan soal cerita. Pilih jawaban yang benar.";
  }

  return `${display} Pilih jawaban yang benar.`;
}

function getErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan tidak dikenal.";
}

function getSpeechUnavailableMessage() {
  if (!state.speechStatus?.available) {
    return "Mic game belum siap di server lokal.";
  }

  if (!isRecordingSupported()) {
    return "Browser ini belum mendukung perekaman mic.";
  }

  return "Mic game belum siap.";
}

function getRecordingDuration(item) {
  if (item.type === "kalimat") {
    return 6500;
  }

  if (item.type === "kata") {
    return 4200;
  }

  return 3200;
}

function getAiItemCount(levelId) {
  if (levelId === "kalimat") {
    return 6;
  }

  return 8;
}

function getMathItemCount(mode) {
  if (mode === "hitung-cerita") {
    return 6;
  }

  return 8;
}

function getCategoryById(categoryId) {
  return state.content.categories.find((category) => category.id === categoryId) || null;
}
