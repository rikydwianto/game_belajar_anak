const BASE_GAIN = 0.06;
const DUCKED_GAIN = 0.016;
const MUTED_GAIN = 0;
const LOOKAHEAD_MS = 90;
const SCHEDULE_AHEAD_SECONDS = 0.34;
const STEP_SECONDS = 0.24;

const MELODY = [
  523.25,
  659.25,
  783.99,
  659.25,
  587.33,
  739.99,
  880,
  739.99,
  523.25,
  659.25,
  783.99,
  987.77,
  880,
  783.99,
  659.25,
  587.33
];

const BASS = [261.63, null, 392, null, 329.63, null, 392, null];

let audioContext = null;
let masterGain = null;
let musicGain = null;
let filterNode = null;
let schedulerId = 0;
let nextNoteTime = 0;
let stepIndex = 0;
let enabled = true;
let ducked = false;
let targetGain = BASE_GAIN;

export async function startSoundtrack(options = {}) {
  enabled = options.enabled !== false;

  if (!enabled || !isSoundtrackSupported()) {
    setGainTarget(MUTED_GAIN);
    return false;
  }

  ensureAudioGraph();

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  if (!schedulerId) {
    nextNoteTime = audioContext.currentTime + 0.08;
    schedulerId = window.setInterval(scheduleMusic, LOOKAHEAD_MS);
    scheduleMusic();
  }

  setGainTarget(ducked ? DUCKED_GAIN : BASE_GAIN);
  return true;
}

export function setSoundtrackDucked(value) {
  ducked = Boolean(value);
  setGainTarget(enabled ? (ducked ? DUCKED_GAIN : BASE_GAIN) : MUTED_GAIN);
}

export function setSoundtrackEnabled(value) {
  enabled = Boolean(value);
  setGainTarget(enabled ? (ducked ? DUCKED_GAIN : BASE_GAIN) : MUTED_GAIN);
}

export function getSoundtrackState() {
  return {
    supported: isSoundtrackSupported(),
    started: Boolean(audioContext && schedulerId),
    enabled,
    ducked,
    targetGain,
    contextState: audioContext?.state || "none"
  };
}

function isSoundtrackSupported() {
  return "AudioContext" in window || "webkitAudioContext" in window;
}

function ensureAudioGraph() {
  if (audioContext) {
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  audioContext = new AudioContextConstructor();
  masterGain = audioContext.createGain();
  musicGain = audioContext.createGain();
  filterNode = audioContext.createBiquadFilter();

  masterGain.gain.value = 0.95;
  musicGain.gain.value = 0;
  filterNode.type = "lowpass";
  filterNode.frequency.value = 5200;
  filterNode.Q.value = 0.42;

  musicGain.connect(filterNode);
  filterNode.connect(masterGain);
  masterGain.connect(audioContext.destination);
}

function scheduleMusic() {
  if (!audioContext || !enabled) {
    return;
  }

  while (nextNoteTime < audioContext.currentTime + SCHEDULE_AHEAD_SECONDS) {
    scheduleStep(stepIndex, nextNoteTime);
    nextNoteTime += STEP_SECONDS;
    stepIndex += 1;
  }
}

function scheduleStep(index, time) {
  const melodyNote = MELODY[index % MELODY.length];
  const bassNote = BASS[index % BASS.length];
  const strongBeat = index % 4 === 0;

  playTone(melodyNote, time, 0.16, strongBeat ? 0.12 : 0.085, "triangle");

  if (index % 2 === 1) {
    playTone(melodyNote * 1.5, time + 0.07, 0.08, 0.035, "sine");
  }

  if (bassNote && index % 4 === 0) {
    playTone(bassNote, time, 0.22, 0.035, "sine");
  }
}

function playTone(frequency, startTime, duration, gainValue, type) {
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  const stopTime = startTime + duration + 0.04;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);

  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.linearRampToValueAtTime(gainValue, startTime + 0.014);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(envelope);
  envelope.connect(musicGain);
  oscillator.start(startTime);
  oscillator.stop(stopTime);
}

function setGainTarget(value) {
  targetGain = value;

  if (!musicGain || !audioContext) {
    return;
  }

  musicGain.gain.setTargetAtTime(targetGain, audioContext.currentTime, 0.12);
}
