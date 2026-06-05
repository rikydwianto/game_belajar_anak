import { evaluateMatch } from "./utils/matching.js";
import { normalizeText } from "./utils/text.js";

export async function loadSpeechStatus() {
  try {
    const response = await fetch("/api/speech/status");

    if (!response.ok) {
      throw new Error("Status speech belum bisa dibaca.");
    }

    return response.json();
  } catch (error) {
    console.warn(error);
    return {
      available: false,
      provider: "groq",
      model: null,
      recordingRequired: true
    };
  }
}

export async function transcribeAudio(audioBlob) {
  const response = await fetch("/api/speech/transcribe", {
    method: "POST",
    headers: {
      "content-type": audioBlob.type || "audio/webm"
    },
    body: audioBlob
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Groq belum bisa membaca suara.");
  }

  return payload.text || "";
}

export function evaluateSpeech(transcript, item) {
  const candidates = getAcceptedCandidates(item).map(normalizeText);
  const normalizedTranscript = normalizeText(transcript);
  const best = candidates
    .map((candidate) => evaluateMatch(normalizedTranscript, candidate))
    .sort((a, b) => b.confidence - a.confidence)[0];

  return {
    transcript,
    normalizedTranscript,
    result: best.result,
    confidence: best.confidence
  };
}

function getAcceptedCandidates(item) {
  const candidates = [item.label, ...(item.aliases || [])];

  if (item.type === "huruf" && item.example) {
    candidates.push(item.example);
  }

  return [...new Set(candidates.filter(Boolean))];
}
