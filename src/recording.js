export function isRecordingSupported() {
  return Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
}

export async function recordOnce({ durationMs = 3200 } = {}) {
  const recorder = createRecorder();
  await recorder.start();

  await wait(durationMs);
  return recorder.stop();
}

export function createRecorder() {
  let mediaRecorder = null;
  let chunks = [];
  let stream = null;

  return {
    async start() {
      if (!isRecordingSupported()) {
        throw new Error("Recording belum didukung browser ini.");
      }

      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      const mimeType = getBestMimeType();
      mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      });

      mediaRecorder.start();
    },

    stop() {
      return new Promise((resolve, reject) => {
        if (!mediaRecorder) {
          reject(new Error("Recording belum dimulai."));
          return;
        }

        mediaRecorder.addEventListener(
          "stop",
          () => {
            const blob = new Blob(chunks, { type: mediaRecorder.mimeType || "audio/webm" });
            cleanupStream(stream);
            mediaRecorder = null;
            stream = null;
            chunks = [];
            resolve(blob);
          },
          { once: true }
        );

        mediaRecorder.stop();
      });
    },

    createPreviewUrl(blob) {
      return URL.createObjectURL(blob);
    },

    revokePreviewUrl(url) {
      URL.revokeObjectURL(url);
    }
  };
}

function cleanupStream(stream) {
  for (const track of stream?.getTracks?.() || []) {
    track.stop();
  }
}

function getBestMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
    "audio/mp4"
  ];

  return candidates.find((mimeType) => MediaRecorder.isTypeSupported?.(mimeType)) || "";
}

function wait(durationMs) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, durationMs);
  });
}
