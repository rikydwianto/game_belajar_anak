export function isSpeechPlaybackSupported() {
  return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function speakReadingText(text) {
  return new Promise((resolve, reject) => {
    if (!isSpeechPlaybackSupported()) {
      reject(new Error("Suara belum tersedia di browser ini."));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(formatSpokenText(text));
    const timeoutMs = getSpeechTimeout(text);
    let settled = false;
    let timeoutId = 0;

    utterance.lang = "id-ID";
    utterance.rate = 0.78;
    utterance.pitch = 1.08;
    utterance.volume = 1;
    utterance.voice = getIndonesianVoice();

    const settle = (callback) => {
      if (settled) {
        return;
      }

      settled = true;
      window.clearTimeout(timeoutId);
      callback();
    };

    utterance.onend = () => settle(resolve);
    utterance.onerror = () => settle(() => reject(new Error("Suara belum berhasil diputar.")));

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);

    timeoutId = window.setTimeout(() => {
      window.speechSynthesis.cancel();
      settle(resolve);
    }, timeoutMs);
  });
}

export function stopReadingSpeech() {
  if (isSpeechPlaybackSupported()) {
    window.speechSynthesis.cancel();
  }
}

function getIndonesianVoice() {
  const voices = window.speechSynthesis.getVoices?.() || [];
  return voices.find((voice) => voice.lang?.toLowerCase().startsWith("id")) || null;
}

function formatSpokenText(text) {
  return String(text || "")
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSpeechTimeout(text) {
  const wordCount = formatSpokenText(text).split(/\s+/).filter(Boolean).length;
  return Math.min(14000, Math.max(2600, wordCount * 850));
}
