# Arsitektur Teknis

Tanggal: 2026-06-04
Produk: Aplikasi Belajar Baca 3D
Status: Draft MVP

## 1. Prinsip Arsitektur

Sumber kebenaran konsep gameplay ada di [Konsep Gameplay](./konsep-gameplay.md). Arsitektur harus menjaga aturan mic-gate: tidak ada jalur UI atau API game yang membuka kartu tanpa hasil STT match `exact`.

- Frontend memakai JavaScript biasa dan berjalan melalui server lokal Node.js.
- Modul kecil dengan tanggung jawab jelas.
- Data konten lokal dan mudah diedit.
- UI, game state, speech, recording, storage, dan scene 3D tidak saling bergantung langsung secara berlebihan.
- Browser API dibungkus agar error bisa ditampilkan jelas.
- Semua data pengguna tetap lokal di folder `cache/`, tanpa database.
- Core gameplay memakai mic-gate: kartu berikutnya hanya terbuka saat hasil speech cocok dengan target atau alias.

## 2. Stack Teknologi

- HTML untuk struktur utama.
- CSS untuk layout, HUD, responsive, dan state visual.
- JavaScript ES Modules untuk modularisasi.
- Node.js built-in HTTP server untuk static file dan API cache lokal.
- Three.js untuk scene 3D.
- MediaRecorder untuk merekam audio pendek dari browser.
- Groq Speech-to-Text untuk transkripsi audio.
- Model default Groq: `whisper-large-v3-turbo`.
- File JSON di `cache/` untuk progres ringkas.
- File audio di `cache/recordings/` untuk rekaman bila fitur recording penuh diaktifkan.
- Tidak memakai database.

## 3. Struktur Folder Rekomendasi

```text
belajar/
  index.html
  package.json
  server/
    server.js
  public/
    assets/
      images/
      audio/
  src/
    app.js
    scene.js
    content.js
    game.js
    speech.js
    recording.js
    storage.js
    ui.js
    utils/
      matching.js
      text.js
      ids.js
  data/
    levels.json
    content.json
  styles/
    main.css
  cache/
    progress.json
    recordings/
  docs/
    perencanaan.md
    prd.md
    arsitektur.md
    desain-ui-ux.md
    rencana-implementasi.md
```

## 4. Diagram Konseptual

```text
User
  |
  v
UI Layer (ui.js)
  |
  +--> Game State (game.js)
  |      |
  |      +--> Content Loader (content.js)
  |      +--> Storage (storage.js)
  |
  +--> Three.js Scene (scene.js)
  |
  +--> Speech Service (speech.js -> /api/speech/transcribe -> Groq Whisper)
  |
  +--> AI Content Service (content.js -> /api/content/ai/generate -> Groq Chat)
  |
  +--> Recording Service (recording.js)
  |
  +--> Cache API (storage.js -> server/server.js -> cache/)
```

## 5. Alur Data Utama

### Saat aplikasi dibuka

1. `app.js` melakukan bootstrap.
2. `storage.js` membaca preferensi dari endpoint cache lokal.
3. `content.js` memuat `levels.json` dan `content.json`.
4. `ui.js` menampilkan layar pilih level.
5. `scene.js` menyiapkan renderer, camera, lighting, dan object awal.

### Saat sesi dimulai

1. Pengguna memilih level dan mode.
2. `content.js` mengambil item lokal sesuai level.
3. Bila Groq tersedia, `content.js` meminta item AI acak ke `/api/content/ai/generate`.
4. Server menyimpan item AI di `cache/ai-content.json`.
5. `game.js` membuat session state dari gabungan item lokal dan AI.
6. `game.js` mengacak daftar item level aktif dan memilih item sesi.
7. `ui.js` memperbarui HUD.
8. `scene.js` menampilkan kartu 3D.

### Saat anak berbicara

1. `ui.js` menerima klik tombol `Baca Kartu`.
2. `recording.js` merekam audio pendek dengan MediaRecorder.
3. `speech.js` mengirim audio ke `/api/speech/transcribe`.
4. `server/server.js` mengirim audio ke Groq Whisper.
5. Transcript dari Groq dinormalisasi.
6. `game.js` mengevaluasi hasil dengan target item.
7. Jika hasil `exact`, `game.js` membuka item berikutnya dan menambah skor.
8. Jika hasil `close` atau `miss`, `game.js` tetap berada di item yang sama.
9. `ui.js` menampilkan feedback terbuka atau coba lagi.
10. `scene.js` menjalankan animasi reward hanya saat kartu terbuka.
11. `storage.js` menyimpan progres ringkas saat sesi selesai.

## 6. Modul dan Tanggung Jawab

### `app.js`

Tanggung jawab:

- Memulai aplikasi.
- Menghubungkan modul.
- Menyediakan event bus sederhana atau callback antar modul.
- Mengatur lifecycle global seperti resize dan cleanup.

API contoh:

```js
async function startApp() {}
function handleRouteChange(route) {}
function shutdownApp() {}
```

### `scene.js`

Tanggung jawab:

- Membuat scene, camera, renderer.
- Menampilkan kartu 3D.
- Mengatur animasi transisi item.
- Menampilkan reward particle atau konfeti sederhana.
- Menangani resize canvas.

API contoh:

```js
function createScene(canvas, options) {}
function showCard(item, state) {}
function playReward(type) {}
function setListeningState(isListening) {}
function resize(width, height) {}
function dispose() {}
```

Objek 3D MVP:

- Card plane dengan material terang.
- Text mesh atau texture canvas untuk label.
- Background sederhana.
- Particle reward instanced atau geometry ringan.

### `content.js`

Tanggung jawab:

- Memuat data level dan konten.
- Validasi minimal struktur JSON.
- Filter konten berdasarkan level dan mode.
- Menyediakan item berikutnya untuk game.

API contoh:

```js
async function loadContent() {}
function getLevels() {}
function getItemsByLevel(levelId) {}
function getItemById(itemId) {}
```

### `game.js`

Tanggung jawab:

- Mengatur state sesi.
- Memilih item.
- Mengacak item sesi dari bank materi level aktif.
- Menghitung skor.
- Menjaga aturan kunci kartu.
- Menghitung bintang.
- Menyusun ringkasan sesi.
- Menentukan kapan sesi selesai.

API contoh:

```js
function createSession({ levelId, mode, itemCount }) {}
function getCurrentItem(session) {}
function submitAttempt(session, result) {}
function getSessionSummary(session) {}
```

### `speech.js`

Tanggung jawab:

- Membaca status endpoint Groq lokal.
- Mengirim audio blob ke server lokal.
- Normalisasi hasil transcript Groq.
- Menghasilkan status match.

API contoh:

```js
async function loadSpeechStatus() {}
async function transcribeAudio(audioBlob) {}
function evaluateTranscript(transcript, target, options) {}
```

Status hasil:

- `exact`
- `close`
- `miss`
- `timeout`
- `permission-denied`
- `unsupported`
- `error`

### `recording.js`

Tanggung jawab:

- Deteksi dukungan MediaRecorder.
- Meminta izin mikrofon.
- Rekam audio.
- Stop recording.
- Membuat object URL untuk preview.
- Mengembalikan blob audio.

API contoh:

```js
function isRecordingSupported() {}
async function startRecording() {}
async function stopRecording() {}
function createPreviewUrl(blob) {}
function revokePreviewUrl(url) {}
```

### `storage.js`

Tanggung jawab:

- Client wrapper untuk endpoint `/api/cache/*`.
- Normalisasi data progress.
- Fallback memory bila cache server gagal dibaca.
- Fallback aman ketika storage gagal.

API contoh:

```js
function loadSettings() {}
function saveSettings(settings) {}
function saveSessionSummary(summary) {}
function loadHistory() {}
async function saveRecording(recording) {}
async function getRecording(id) {}
async function deleteOldRecordings(limit) {}
```

### `ui.js`

Tanggung jawab:

- Render screen level, mode, latihan mic-gate, mic unavailable, dan ringkasan.
- Mengelola tombol, HUD, progress, feedback, dan dialog izin mikrofon.
- Meneruskan event user ke `app.js` atau `game.js`.
- Menjaga layout mobile dan desktop.

API contoh:

```js
function mount(root, handlers) {}
function showLevelSelect(levels, selectedLevel) {}
function showModeSelect(level) {}
function showPracticeScreen(sessionViewModel) {}
function showFeedback(feedback) {}
function showSummary(summary) {}
```

## 7. State Aplikasi

### App state

```js
{
  route: "level-select",
  selectedLevelId: "4-6",
  selectedMode: null,
  capabilities: {
    speech: true,
    recording: true,
    cacheApi: true
  }
}
```

### Session state

```js
{
  id: "session-20260604-001",
  levelId: "7-9",
  mode: "misi-baca",
  startedAt: "2026-06-04T07:00:00.000Z",
  currentIndex: 0,
  itemIds: ["suku-ba", "suku-bi", "kata-bola"],
  attempts: [
    {
      itemId: "suku-ba",
      target: "ba",
      transcript: "ba",
      result: "exact",
      source: "speech",
      score: 10,
      createdAt: "2026-06-04T07:01:00.000Z"
    }
  ],
  score: 10,
  stars: 1
}
```

## 8. State Machine Latihan

```text
idle
  -> loading-content
  -> level-select
  -> mode-select
  -> session-ready
  -> locked-card
  -> listening
  -> evaluating
  -> unlocked-feedback
  -> locked-card
  -> summary
```

Retry branch:

```text
listening
  -> evaluating
  -> retry-feedback
  -> locked-card
```

## 9. Data Konten

### `levels.json`

```json
[
  {
    "id": "4-6",
    "label": "4-6 Tahun",
    "title": "Kenal Huruf",
    "description": "Huruf A-Z dan bunyi dasar",
    "defaultItemCount": 8
  },
  {
    "id": "7-9",
    "label": "7-9 Tahun",
    "title": "Suku Kata",
    "description": "Suku kata dan kata pendek",
    "defaultItemCount": 10
  },
  {
    "id": "10-plus",
    "label": "10+ Tahun",
    "title": "Kata Lanjutan",
    "description": "Kata lebih panjang dan gabungan bunyi",
    "defaultItemCount": 12
  }
]
```

### `content.json`

```json
[
  {
    "id": "huruf-a",
    "level": "4-6",
    "type": "huruf",
    "label": "a",
    "display": "A",
    "example": "ayam",
    "aliases": ["a"],
    "difficulty": 1
  },
  {
    "id": "suku-ba",
    "level": "7-9",
    "type": "sukuKata",
    "label": "ba",
    "display": "BA",
    "example": "baju",
    "aliases": ["ba"],
    "difficulty": 1
  },
  {
    "id": "kalimat-saya-baca-buku",
    "level": "kalimat",
    "type": "kalimat",
    "label": "saya baca buku",
    "display": "Saya baca buku.",
    "example": "",
    "aliases": ["saya baca buku"],
    "difficulty": 1
  }
]
```

## 10. Matching Pelafalan

### Normalisasi

Langkah:

1. Ubah ke lowercase.
2. Hapus tanda baca.
3. Hilangkan spasi ganda.
4. Trim.
5. Ubah beberapa variasi umum bila diperlukan.

Contoh:

```js
normalizeText("  BO-la! ") === "bo la"
```

### Scoring

Pendekatan MVP:

- Exact match untuk hasil yang sama.
- Alias match untuk variasi target.
- Levenshtein ratio hanya untuk feedback hampir.
- Hanya exact match atau alias match yang membuka kartu berikutnya.

Contoh threshold:

```js
{
  exact: 1,
  close: 0.75,
  miss: 0
}
```

Untuk konsep mic-gate, fuzzy match tidak boleh membuka kartu. Fuzzy hanya membantu memilih pesan "hampir" atau "coba lagi".

## 11. Storage

Storage MVP memakai file cache lokal, bukan database. Browser tidak dapat menulis folder proyek secara langsung, jadi `storage.js` memanggil endpoint server lokal. Server menulis JSON ke `cache/progress.json`.

### Endpoint cache

```text
GET  /api/cache/progress
POST /api/cache/progress
POST /api/cache/reset
```

### Endpoint speech

```text
GET  /api/speech/status
POST /api/speech/transcribe
```

`POST /api/speech/transcribe` menerima body audio seperti `audio/webm`, lalu server membuat multipart request ke Groq:

```text
POST https://api.groq.com/openai/v1/audio/transcriptions
model=whisper-large-v3-turbo
language=id
response_format=json
```

API key dibaca dari `.env` dengan prioritas `GROQ_API_KEY`, lalu `API_GROQ`.

### Endpoint AI content

```text
GET  /api/content/ai/status
GET  /api/content/ai/items?levelId=...
POST /api/content/ai/generate
```

`POST /api/content/ai/generate` meminta bank kata atau kalimat baru dari Groq chat model, menormalkan hasilnya menjadi format `content.json`, lalu menyimpan cache lokal di `cache/ai-content.json`.

### Settings

```json
{
  "version": 1,
  "soundEnabled": true,
  "saveRecordings": false,
  "lastLevelId": "4-6"
}
```

### Session summary

```json
{
  "id": "session-20260604-001",
  "levelId": "7-9",
  "mode": "misi-baca",
  "startedAt": "2026-06-04T07:00:00.000Z",
  "endedAt": "2026-06-04T07:08:00.000Z",
  "itemCount": 10,
  "correctCount": 7,
  "closeCount": 2,
  "missCount": 1,
  "score": 80,
  "stars": 3
}
```

### Recording cache fase lanjut

Folder: `cache/recordings/`

Pada scaffold awal, folder ini disiapkan dulu. Upload dan pengelolaan file rekaman dapat ditambahkan setelah UI recording selesai, tetapi rekaman bukan mekanisme utama untuk membuka kartu.

```js
{
  id: "recording-session-001-item-003",
  sessionId: "session-20260604-001",
  itemId: "kata-bola",
  mimeType: "audio/webm",
  fileName: "recording-session-001-item-003.webm",
  createdAt: "2026-06-04T07:05:00.000Z"
}
```

## 12. Error Handling

### Groq transcription

- API key kosong: tampilkan mic game belum siap.
- Groq error: tampilkan coba lagi dan tetap di kartu yang sama.
- Audio terlalu pendek: tampilkan coba lagi.
- Transcript kosong: tampilkan coba lagi.
- `not-allowed`: tampilkan pesan izin mikrofon.

### Recording fase lanjut

- `unsupported`: fitur rekam tidak ditampilkan.
- `not-allowed`: tampilkan instruksi izin mikrofon.
- `not-readable`: mikrofon sedang dipakai aplikasi lain.
- `storage-failed`: tetap lanjutkan sesi tanpa menyimpan blob.

### Storage

- Cache JSON gagal ditulis: sesi tetap selesai di UI dan error dicatat di console.
- Folder recording gagal ditulis: recording preview tetap dapat dipakai selama object URL tersedia.

## 13. Three.js Architecture

### Scene MVP

- Camera: perspective camera statis.
- Lighting: ambient light dan directional light lembut.
- Card: rounded rectangle geometry atau plane dengan texture canvas.
- Text: canvas texture agar lebih sederhana untuk font besar dan jelas.
- Reward: particle kecil dengan lifetime singkat.

### Render loop

Render loop hanya melakukan pekerjaan yang diperlukan:

- Update animasi kartu.
- Update reward particle.
- Render scene.

Saat tidak ada animasi aktif, aplikasi dapat tetap render ringan atau memakai invalidation sederhana.

### Resize

`scene.js` harus:

- Mengikuti ukuran container.
- Memperbarui aspect camera.
- Memperbarui pixel ratio dengan batas maksimal, misalnya `Math.min(window.devicePixelRatio, 2)`.

## 14. Security dan Privacy

- Tidak menyimpan progres anak di server eksternal.
- Server lokal hanya menulis file cache di folder proyek.
- Tidak meminta mikrofon saat halaman pertama dibuka.
- Izin mikrofon diminta hanya setelah tindakan pengguna.
- Rekaman tidak disimpan otomatis kecuali setting mengaktifkannya.
- Beri opsi hapus riwayat lokal pada fase setelah MVP.

## 15. Performance Budget

Target awal:

- Konten JSON kecil, kurang dari 100 KB.
- Asset gambar opsional dikompresi.
- Audio referensi opsional lazy loaded.
- Particle reward maksimal ratusan particle ringan, bukan ribuan.
- Geometry 3D sederhana.
- Tidak ada shadow berat pada MVP.

## 16. Testing Strategy

### Unit test kandidat

- `normalizeText`
- `levenshteinDistance`
- `evaluateTranscript`
- `calculateScore`
- `calculateStars`
- Storage serializer

### Integration test manual

- Mulai sesi misi baca.
- Rekam audio dan transkripsi Groq sukses.
- Transcript close/miss tidak membuka kartu berikutnya.
- Transcript exact membuka kartu berikutnya.
- Reload halaman dan cek progres.
- Resize mobile dan desktop.

### Browser test matrix

| Platform | Browser | STT | Recording | Priority |
| --- | --- | --- | --- | --- |
| Windows | Chrome | Ya | Ya | Tinggi |
| Windows | Edge | Ya | Ya | Tinggi |
| Android | Chrome | Perlu uji | Ya | Tinggi |
| iOS | Safari | Terbatas | Perlu uji | Sedang |
| Desktop | Firefox | Tidak konsisten | Ya | Sedang |

## 17. Migration Plan

Karena struktur file cache dapat berubah, simpan versi schema.

```js
const STORAGE_VERSION = 1;
```

Saat versi naik:

1. Baca data lama.
2. Transform ke bentuk baru.
3. Simpan versi baru.
4. Jika gagal, backup data lama dengan key terpisah.

## 18. Ekstensi Masa Depan

- Profil lokal per anak.
- Statistik item yang sering salah.
- Adaptive difficulty.
- Import/export paket konten.
- PWA offline.
- Sinkronisasi opsional bila nanti backend ditambahkan.
