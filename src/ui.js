export function mount(root, handlers) {
  root.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
      return;
    }

    const { action, value } = button.dataset;

    if (action === "enter-app") {
      handlers.onEnterApp();
    }

    if (action === "select-category") {
      handlers.onSelectCategory(value);
    }

    if (action === "select-level") {
      handlers.onSelectLevel(value);
    }

    if (action === "start-mode") {
      handlers.onStartMode(value);
    }

    if (action === "back-categories") {
      handlers.onBackToCategories();
    }

    if (action === "back-levels") {
      handlers.onBackToLevels();
    }

    if (action === "back-modes") {
      handlers.onBackToModes();
    }

    if (action === "speech-attempt") {
      handlers.onSpeechAttempt();
    }

    if (action === "choice-attempt") {
      handlers.onChoiceAttempt(value);
    }

    if (action === "speak-prompt") {
      handlers.onSpeakPrompt();
    }

    if (action === "start-again") {
      handlers.onStartAgain();
    }

    if (action === "reset-progress") {
      handlers.onResetProgress();
    }
  });

  return {
    confirmAction(options) {
      return renderConfirmDialog(options);
    },

    renderLoading(message) {
      root.innerHTML = `
        <div class="screen">
          <div class="loading">
            <span class="loading-text">${escapeHtml(message)}</span>
            <span class="loading-cards" aria-hidden="true">
              <span>A</span>
              <span>BA</span>
              <span>CA</span>
            </span>
          </div>
        </div>
      `;
    },

    renderError(title, detail) {
      root.innerHTML = `
        <div class="screen">
          <h1 class="screen-title">${escapeHtml(title)}</h1>
          <p class="screen-copy">${escapeHtml(detail)}</p>
        </div>
      `;
    },

    renderSplash({ scoreTotal }) {
      root.innerHTML = `
        <div class="screen splash-screen">
          <div class="splash-kicker">Petualangan Belajar</div>
          <h1 class="splash-title">Pilih. Main. Menang.</h1>
          <p class="splash-copy">Membaca dan berhitung siap dimainkan. Skor kamu: ${Number(scoreTotal || 0)}</p>
          <div class="splash-runway" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div class="splash-path" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div class="splash-cards" aria-hidden="true">
            <span>A</span>
            <span>BA</span>
            <span>Aku baca.</span>
          </div>
          <div class="splash-actions">
            <button class="start-button" type="button" data-action="enter-app">
              Mulai Petualangan
            </button>
            <button class="reset-button" type="button" data-action="reset-progress">
              Reset Skor
            </button>
          </div>
        </div>
      `;
    },

    renderCategorySelect({ categories, selectedCategoryId, scoreTotal }) {
      root.innerHTML = `
        <div class="screen category-screen">
          <div class="menu-board">
            <div class="menu-head">
              <div>
                <span class="menu-kicker">Menu Utama</span>
                <h1 class="screen-title">Mau main apa?</h1>
                <p class="screen-copy">Pilih petualangan belajar hari ini.</p>
              </div>
              <div class="score-panel">
                <span>Total skor</span>
                <strong>${Number(scoreTotal || 0)}</strong>
                <button class="reset-button small-reset" type="button" data-action="reset-progress">Reset</button>
              </div>
            </div>
          </div>
          <div class="category-grid">
            ${categories.map((category, index) => renderCategoryButton(category, category.id === selectedCategoryId, index)).join("")}
          </div>
        </div>
      `;
    },

    renderCategoryPlaceholder({ category, scoreTotal }) {
      root.innerHTML = `
        <div class="screen category-stage-screen">
          <div class="menu-board">
            <div class="menu-head">
              <div>
                <span class="menu-kicker">${escapeHtml(category?.label || "MENU")}</span>
                <h1 class="screen-title">${escapeHtml(category?.title || "Menu baru")}</h1>
                <p class="screen-copy">${escapeHtml(category?.description || "Ruang belajar baru sedang disiapkan.")}</p>
              </div>
              <div class="score-panel">
                <span>Total skor</span>
                <strong>${Number(scoreTotal || 0)}</strong>
                <button class="reset-button small-reset" type="button" data-action="reset-progress">Reset</button>
              </div>
            </div>
          </div>
          <div class="future-grid">
            ${renderFutureTile("Angka", ["1", "2", "3"], "Kenal angka")}
            ${renderFutureTile("Jumlah", ["3", "+", "2"], "Hitung benda")}
            ${renderFutureTile("Tambah", ["1", "+", "1"], "Operasi mudah")}
          </div>
          <div class="actions">
            <button class="plain-button" type="button" data-action="back-categories">Kembali ke menu</button>
          </div>
        </div>
      `;
    },

    renderLevelSelect({ levels, selectedLevelId, scoreTotal, aiStatus }) {
      root.innerHTML = `
        <div class="screen level-screen">
          <div class="menu-board">
            <div class="menu-head">
              <div>
                <span class="menu-kicker">MEMBACA</span>
                <h1 class="screen-title">Mau baca yang mana?</h1>
                <p class="screen-copy">Pilih sendiri level bacaanmu hari ini.</p>
              </div>
              <div class="score-panel">
                <span>Total skor</span>
                <strong>${Number(scoreTotal || 0)}</strong>
                <button class="reset-button small-reset" type="button" data-action="reset-progress">Reset</button>
              </div>
            </div>
            ${renderAiBadge(aiStatus)}
          </div>
          <div class="level-map">
            ${levels.map((level, index) => renderLevelButton(level, level.id === selectedLevelId, index)).join("")}
          </div>
          <div class="actions">
            <button class="plain-button" type="button" data-action="back-categories">Kembali ke menu</button>
          </div>
        </div>
      `;
    },

    renderModeSelect({ level, aiStatus }) {
      root.innerHTML = `
        <div class="screen mode-screen">
          <div class="mode-hero">
            <div class="mode-hero-copy">
              <span class="menu-kicker">MEMBACA</span>
              <h1 class="screen-title">${escapeHtml(level?.title || "Pilih permainan")}</h1>
              <p class="screen-copy">${escapeHtml(level?.description || "Pilih cara main membaca.")}</p>
              ${renderAiBadge(aiStatus)}
            </div>
            <div class="mode-hero-stack" aria-hidden="true">
              <span>${escapeHtml(levelIcon(level?.id))}</span>
              <span>BA</span>
              <span>BACA</span>
            </div>
          </div>
          <div class="mode-grid">
            ${renderModeButton({
              value: "misi-baca",
              token: "1",
              label: "Mic",
              symbol: "MIC",
              title: "Baca kartu",
              description: "Tekan, baca tulisan, lalu buka kartunya.",
              action: "Mulai"
            })}
            ${renderModeButton({
              value: "kejar-bintang",
              token: "2",
              label: "Skor",
              symbol: "10x",
              title: "Kejar skor",
              description: "Baca banyak kartu dan kumpulkan bintang.",
              action: "Gas"
            })}
            ${renderModeButton({
              value: "pilih-kata",
              token: "3",
              label: "Pilih",
              symbol: "A=B",
              title: "Cocokkan kata",
              description: "Lihat tulisan besar, pilih kartu yang sama.",
              action: "Pilih"
            })}
            ${renderModeButton({
              value: "dengar-kata",
              token: "4",
              label: "Suara",
              symbol: "SU",
              title: "Dengar kata",
              description: "Dengar suara, pilih jawaban A, B, atau C.",
              action: "Dengar"
            })}
          </div>
          <div class="actions mode-actions">
            <button class="plain-button mode-back-button" type="button" data-action="back-levels">Pilih level membaca</button>
          </div>
        </div>
      `;
    },

    renderMathModeSelect({ modes, scoreTotal, aiStatus }) {
      root.innerHTML = `
        <div class="screen mode-screen math-menu-screen">
          <div class="mode-hero mode-hero-math">
            <div class="mode-hero-copy">
              <span class="menu-kicker">BERHITUNG</span>
              <h1 class="screen-title">Pilih arena angka</h1>
              <p class="screen-copy">Tantangan angka, urutan, operasi, dan cerita pendek siap dimainkan.</p>
              ${renderAiBadge(aiStatus, {
                on: "AI soal acak aktif",
                off: "AI soal acak belum aktif"
              })}
            </div>
            <div class="mode-hero-stack math-hero-stack" aria-hidden="true">
              <span>AI</span>
              <span>7 - ?</span>
              <span>2 x 3</span>
            </div>
          </div>
          <div class="math-score-ribbon" aria-label="Total skor berhitung">
            <span>Total skor</span>
            <strong>${Number(scoreTotal || 0)}</strong>
            <button class="reset-button small-reset" type="button" data-action="reset-progress">Reset</button>
          </div>
          <div class="mode-grid math-mode-grid">
            ${(modes || []).map((mode) => renderModeButton(mode)).join("")}
          </div>
          <div class="actions mode-actions">
            <button class="plain-button mode-back-button" type="button" data-action="back-categories">Kembali ke menu</button>
          </div>
        </div>
      `;
    },

    renderPractice({
      item,
      session,
      choices,
      feedback,
      isListening,
      isSpeaking,
      speechSupported,
      speechPlaybackSupported,
      speechStatus,
      scoreTotal
    }) {
      const progress = `${Math.min(session.currentIndex + 1, session.itemCount)} / ${session.itemCount}`;
      const attemptCount = session.attempts.filter((attempt) => attempt.itemId === item.id).length;
      const mathMode = item.type === "math" || session.categoryId === "berhitung";
      const mathStory = mathMode && item.variant === "story";
      const audioChoiceMode = session.mode === "dengar-kata";
      const storyAudioMode = session.mode === "hitung-cerita" && mathStory;
      const promptAudioMode = audioChoiceMode || storyAudioMode;
      const choiceMode = session.mode === "pilih-kata" || audioChoiceMode || mathMode;
      root.innerHTML = `
        <div class="screen">
          <div class="hud" aria-label="Status sesi">
            <div class="hud-item">
              <span class="hud-label">Sesi</span>
              <span class="hud-value">${session.score}</span>
            </div>
            <div class="hud-item">
              <span class="hud-label">Total</span>
              <span class="hud-value">${Number(scoreTotal || 0)}</span>
            </div>
            <div class="hud-item">
              <span class="hud-label">${mathMode ? "Soal" : "Kartu"}</span>
              <span class="hud-value">${progress}</span>
            </div>
            <div class="hud-item">
              <span class="hud-label">Bintang</span>
              <span class="hud-value">${session.stars} / 3</span>
            </div>
          </div>
          ${renderReadingPath(session)}

          <div class="practice-target ${typeClass(item.type)} ${mathStory ? "is-math-story" : ""} ${audioChoiceMode ? "is-audio-choice" : ""}">
            ${renderSourceBadge(item)}
            <span class="target-type">${storyAudioMode ? "Cerita" : mathMode ? "Soal" : audioChoiceMode ? "Suara" : escapeHtml(typeLabel(item.type))}</span>
            <span class="target-display">${audioChoiceMode ? "?" : escapeHtml(item.display)}</span>
            <span class="target-example">${storyAudioMode ? "Dengarkan cerita, lalu pilih angka." : mathMode ? "Hitung pelan-pelan, lalu pilih angka." : audioChoiceMode ? "Dengarkan kata, lalu pilih tulisan." : escapeHtml(exampleLabel(item))}</span>
          </div>

          ${renderFeedback(feedback, speechSupported, speechStatus, choiceMode, audioChoiceMode, mathMode, storyAudioMode)}

          ${promptAudioMode ? renderAudioPromptAction(isSpeaking, speechPlaybackSupported, storyAudioMode ? {
            step: "Cerita",
            title: "Dengar cerita",
            speakingTitle: "Memutar cerita...",
            caption: "Tekan untuk ulang cerita",
            unsupportedCaption: "Suara belum tersedia"
          } : {}) : ""}
          ${choiceMode ? renderChoiceOptions(choices, {
            letterLabels: audioChoiceMode,
            audioChoiceMode,
            itemType: item.type,
            disabled: promptAudioMode && isSpeaking
          }) : renderSpeechAction(isListening)}
          <div class="actions compact-actions">
            <button class="plain-button" type="button" data-action="back-modes">${mathMode ? "Ganti game" : "Ganti mode"}</button>
          </div>
          <div class="lock-note" aria-label="Aturan lanjut">
            ${attemptCount > 0 ? `Percobaan ${mathMode ? "soal" : "kartu"} ini: ${attemptCount}. ` : ""}${mathMode ? "Lanjut kalau jawabanmu benar." : audioChoiceMode ? "Kartu terbuka kalau pilihanmu cocok dengan suara." : choiceMode ? "Kartu terbuka kalau pilihanmu cocok." : "Kartu terbuka kalau bacaanmu cocok."}
          </div>
        </div>
      `;
    },

    renderSummary({ summary, progress }) {
      const mathSummary = summary?.categoryId === "berhitung" || String(summary?.mode || "").startsWith("hitung-");
      root.innerHTML = `
        <div class="screen">
          <div class="summary-hero">
            <div class="summary-stars" aria-label="Bintang ${summary.stars} dari 3">
              ${renderStars(summary.stars)}
            </div>
            <h1 class="screen-title">${mathSummary ? "Kuis selesai" : "Misi selesai"}</h1>
          </div>
          <p class="screen-copy">Skor petualangan: ${progress.scoreTotal}</p>
          <ul class="summary-list">
            <li><span>Skor sesi</span><strong>${summary.score}</strong></li>
            <li><span>Bintang</span><strong>${summary.stars} / 3</strong></li>
            <li><span>Benar</span><strong>${summary.correctCount}</strong></li>
            <li><span>Hampir</span><strong>${summary.closeCount}</strong></li>
            <li><span>Belum pas</span><strong>${summary.missCount}</strong></li>
          </ul>
          <div class="actions">
            <button class="primary-button" type="button" data-action="start-again">Main lagi</button>
            <button class="plain-button" type="button" data-action="back-levels">${mathSummary ? "Pilih game" : "Pilih level"}</button>
          </div>
        </div>
      `;
    }
  };
}

function renderReadingPath(session) {
  const nodes = [];

  for (let index = 0; index < session.itemCount; index += 1) {
    const className = index < session.currentIndex
      ? "is-done"
      : index === session.currentIndex
        ? "is-current"
        : "is-next";

    nodes.push(`<span class="${className}">${index + 1}</span>`);
  }

  return `
    <div class="reading-path" aria-label="Jalur kartu">
      ${nodes.join("")}
    </div>
  `;
}

function renderStars(stars) {
  return [0, 1, 2]
    .map((index) => `<span class="summary-star ${index < stars ? "is-earned" : ""}"></span>`)
    .join("");
}

function renderSpeechAction(isListening) {
  return `
    <div class="practice-actions" aria-label="Aksi membaca">
      <button class="voice-button voice-button-stt" type="button" data-action="speech-attempt" ${isListening ? "disabled" : ""}>
        <span class="voice-step">Baca</span>
        <span class="voice-copy">
          <span class="voice-title">${isListening ? "Merekam..." : "Baca Kartu"}</span>
          <span class="voice-caption">${isListening ? "Baca sekarang" : "Tekan, lalu baca tulisan"}</span>
        </span>
      </button>
    </div>
  `;
}

function renderAudioPromptAction(isSpeaking, supported, copy = {}) {
  const step = copy.step || "Suara";
  const title = isSpeaking
    ? copy.speakingTitle || "Memutar suara..."
    : copy.title || "Dengar lagi";
  const caption = supported
    ? copy.caption || "Tekan untuk ulang suara"
    : copy.unsupportedCaption || "Suara belum tersedia";

  return `
    <div class="audio-actions" aria-label="Aksi suara">
      <button class="voice-button voice-button-audio" type="button" data-action="speak-prompt" ${isSpeaking || !supported ? "disabled" : ""}>
        <span class="voice-step">${escapeHtml(step)}</span>
        <span class="voice-copy">
          <span class="voice-title">${escapeHtml(title)}</span>
          <span class="voice-caption">${escapeHtml(caption)}</span>
        </span>
      </button>
    </div>
  `;
}

function renderChoiceOptions(choices = [], options = {}) {
  const labels = ["A", "B", "C"];
  const letterLabels = Boolean(options.letterLabels);

  return `
    <div class="choice-grid" aria-label="Pilihan kata">
      ${choices.map((choice, index) => `
        <button class="choice-button" type="button" data-action="choice-attempt" data-value="${escapeHtml(choice.value)}" ${options.disabled ? "disabled" : ""}>
          <span class="choice-number">${letterLabels ? labels[index] || index + 1 : index + 1}</span>
          <span class="choice-text">${escapeHtml(formatChoiceDisplay(choice, options))}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function formatChoiceDisplay(choice, options) {
  if (!options.audioChoiceMode) {
    return choice.display;
  }

  if (options.itemType === "kalimat") {
    return choice.display;
  }

  return String(choice.value || choice.display || "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

function renderModeButton(mode) {
  const value = mode.value || mode.id;

  return `
    <button class="mode-button" type="button" data-action="start-mode" data-value="${escapeHtml(value)}">
      <span class="mode-card-top">
        <span class="mode-token">${escapeHtml(mode.token)}</span>
        <span class="mode-label">${escapeHtml(mode.label)}</span>
      </span>
      <span class="mode-symbol" aria-hidden="true">${escapeHtml(mode.symbol)}</span>
      <span class="mode-copy">
        <span class="item-title">${escapeHtml(mode.title)}</span>
        <span class="item-desc">${escapeHtml(mode.description)}</span>
      </span>
      <span class="mode-footer">
        <span class="mode-cta">${escapeHtml(mode.action)}</span>
        <span class="mode-trail" aria-hidden="true"><span></span><span></span><span></span></span>
      </span>
    </button>
  `;
}

function renderCategoryButton(category, selected, index) {
  const previewItems = Array.isArray(category.preview) ? category.preview.slice(0, 4) : [];
  const statusLabel = category.status === "ready" ? "Main sekarang" : "Siap diisi";

  return `
    <button class="category-button ${selected ? "is-selected" : ""} is-${escapeHtml(category.status)}" type="button" data-action="select-category" data-value="${escapeHtml(category.id)}">
      <span class="category-mark">${escapeHtml(categorySymbol(category.id, index))}</span>
      <span class="eyebrow">${escapeHtml(category.label)}</span>
      <span class="item-title">${escapeHtml(category.title)}</span>
      <span class="item-desc">${escapeHtml(category.description)}</span>
      <span class="category-preview" aria-hidden="true">
        ${previewItems.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}
      </span>
      <span class="category-status">${statusLabel}</span>
    </button>
  `;
}

function renderFutureTile(title, previewItems, caption) {
  return `
    <div class="future-tile">
      <span class="future-preview" aria-hidden="true">
        ${previewItems.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}
      </span>
      <span class="item-title">${escapeHtml(title)}</span>
      <span class="item-desc">${escapeHtml(caption)}</span>
      <span class="category-status">Berikutnya</span>
    </div>
  `;
}

function renderLevelButton(level, selected, index) {
  return `
    <button class="level-button ${selected ? "is-selected" : ""}" type="button" data-action="select-level" data-value="${escapeHtml(level.id)}">
      <span class="level-mark">${index + 1}</span>
      <span class="level-bubble" aria-hidden="true">${escapeHtml(levelIcon(level.id))}</span>
      <span class="eyebrow">${escapeHtml(level.label)}</span>
      <span class="item-title">${escapeHtml(level.title)}</span>
      <span class="item-desc">${escapeHtml(level.description)}</span>
      <span class="level-preview" aria-hidden="true">${renderLevelPreview(level.id)}</span>
    </button>
  `;
}

function categorySymbol(categoryId, index) {
  const symbols = {
    membaca: "A",
    berhitung: "123"
  };

  return symbols[categoryId] || index + 1;
}

function levelIcon(levelId) {
  const icons = {
    "4-6": "A",
    "7-9": "BA",
    "10-plus": "KA",
    kalimat: "Aku"
  };

  return icons[levelId] || "A";
}

function renderLevelPreview(levelId) {
  const previews = {
    "4-6": ["A", "B", "C"],
    "7-9": ["BA", "BI", "BU"],
    "10-plus": ["KATA", "BACA"],
    kalimat: ["Aku bisa baca."]
  };
  const previewItems = previews[levelId] || ["BA", "CA"];

  return previewItems.map((item) => `<span>${escapeHtml(item)}</span>`).join("");
}

function renderAiBadge(aiStatus, labels = {}) {
  const available = Boolean(aiStatus?.available);
  const onText = labels.on || "AI kata acak aktif";
  const offText = labels.off || "AI kata acak belum aktif";

  return `
    <div class="ai-badge ${available ? "is-on" : "is-off"}">
      <span>${available ? escapeHtml(onText) : escapeHtml(offText)}</span>
    </div>
  `;
}

function renderSourceBadge(item) {
  if (item?.type === "math") {
    const label = item.source === "ai"
      ? "Soal AI"
      : item.variant === "story" ? "Soal cerita" : "Soal angka";
    return `<span class="source-badge is-math ${item.source === "ai" ? "is-ai" : ""}">${escapeHtml(label)}</span>`;
  }

  const isAi = item?.source === "ai";

  return `
    <span class="source-badge ${isAi ? "is-ai" : "is-local"}">${isAi ? "Kartu AI" : "Kartu lokal"}</span>
  `;
}

function renderFeedback(feedback, speechSupported, speechStatus, choiceMode = false, audioChoiceMode = false, mathMode = false, storyAudioMode = false) {
  if (feedback) {
    return `
      <div class="feedback is-${escapeHtml(feedback.type)}">
        <strong>${escapeHtml(feedback.title)}</strong><br>
        <span>${escapeHtml(feedback.detail)}</span>
      </div>
    `;
  }

  if (storyAudioMode) {
    return `
      <div class="feedback">
        <strong>Dengarkan cerita.</strong><br>
        <span>Ceritanya hanya tambah atau kurang, lalu pilih angka yang benar.</span>
      </div>
    `;
  }

  if (mathMode) {
    return `
      <div class="feedback">
        <strong>Pilih jawaban.</strong><br>
        <span>Hitung soalnya, lalu tekan angka yang benar.</span>
      </div>
    `;
  }

  if (audioChoiceMode) {
    return `
      <div class="feedback">
        <strong>Dengarkan suara.</strong><br>
        <span>Pilih kartu yang tulisannya cocok.</span>
      </div>
    `;
  }

  if (choiceMode) {
    return `
      <div class="feedback">
        <strong>Pilih kartu yang sama.</strong><br>
        <span>Lihat tulisan besar, lalu pilih jawaban yang cocok.</span>
      </div>
    `;
  }

  if (!speechSupported) {
    return `
      <div class="feedback is-warning">
        <strong>Mic game belum tersedia.</strong><br>
        <span>${escapeHtml(getSpeechUnavailableMessage(speechStatus))}</span>
      </div>
    `;
  }

  return `
    <div class="feedback">
      <strong>Kartu menunggu suaramu.</strong><br>
      <span>Tekan tombol baca, lalu baca tulisan di kartu.</span>
    </div>
  `;
}

function getSpeechUnavailableMessage(speechStatus) {
  if (!speechStatus?.available) {
    return "Mic game belum siap di server lokal.";
  }

  return "Browser ini belum mendukung perekaman mic.";
}

function renderConfirmDialog({
  title,
  detail,
  confirmText = "Ya",
  cancelText = "Batal",
  variant = "danger",
  badgeText = "?"
} = {}) {
  return new Promise((resolve) => {
    document.querySelector(".dialog-backdrop")?.remove();

    const previousActiveElement = document.activeElement;
    const startVariant = variant === "start";
    const variantClass = startVariant ? "is-start" : "is-danger";
    const confirmClass = startVariant ? "primary-button dialog-confirm is-start" : "danger-button dialog-confirm is-danger";
    const backdrop = document.createElement("div");
    backdrop.className = "dialog-backdrop";
    backdrop.innerHTML = `
      <div class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-detail">
        <div class="dialog-badge ${variantClass}" aria-hidden="true">${escapeHtml(badgeText)}</div>
        <h2 id="confirm-title">${escapeHtml(title || "Lanjutkan?")}</h2>
        <p id="confirm-detail">${escapeHtml(detail || "Pilih tombol di bawah untuk melanjutkan.")}</p>
        <div class="dialog-actions">
          <button class="plain-button dialog-cancel" type="button" data-confirm-choice="cancel">${escapeHtml(cancelText)}</button>
          <button class="${confirmClass}" type="button" data-confirm-choice="confirm">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;

    const cleanup = (value) => {
      backdrop.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
      backdrop.remove();

      if (previousActiveElement instanceof HTMLElement) {
        previousActiveElement.focus();
      }

      resolve(value);
    };

    const onClick = (event) => {
      const button = event.target.closest("[data-confirm-choice]");

      if (button) {
        cleanup(button.dataset.confirmChoice === "confirm");
        return;
      }

      if (event.target === backdrop) {
        cleanup(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        cleanup(false);
      }
    };

    backdrop.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    document.body.append(backdrop);
    backdrop.querySelector("[data-confirm-choice='cancel']")?.focus();
  });
}

function typeLabel(type) {
  if (type === "math") {
    return "Berhitung";
  }

  if (type === "huruf") {
    return "Huruf";
  }

  if (type === "sukuKata") {
    return "Suku kata";
  }

  if (type === "kalimat") {
    return "Kalimat";
  }

  return "Kata";
}

function exampleLabel(item) {
  if (!item.example) {
    return "";
  }

  if (item.type === "huruf") {
    return `boleh baca: ${item.example}`;
  }

  if (item.type === "kalimat") {
    return "baca kalimatnya";
  }

  return `contoh: ${item.example}`;
}

function typeClass(type) {
  if (type === "math") {
    return "is-math";
  }

  if (type === "kalimat") {
    return "is-kalimat";
  }

  if (type === "sukuKata") {
    return "is-suku-kata";
  }

  return `is-${escapeHtml(type)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
