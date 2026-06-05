# Rencana Implementasi

Tanggal: 2026-06-04
Produk: Aplikasi Belajar Baca 3D
Status: Draft MVP

## 1. Strategi Pengerjaan

Sumber kebenaran konsep ada di [Konsep Gameplay](./konsep-gameplay.md). Implementasi harus menjaga aturan utama: kartu berikutnya hanya terbuka dari hasil mic/STT yang cocok, bukan dari tombol lanjut/manual atau suara contoh.

Bangun dari alur paling kecil yang bisa dipakai:

1. Aplikasi bisa dibuka.
2. Pengguna memilih level sendiri sejak awal.
3. Kartu 3D menampilkan satu item.
4. Pengguna membaca lewat mic.
5. Item berikutnya hanya terbuka jika hasil STT cocok.
6. Audio dikirim ke Groq Whisper untuk transkripsi.
7. Skor dan ringkasan berjalan.
8. Penyimpanan file cache lokal diperkuat.
9. UI dipoles dan diuji di berbagai viewport.

## 2. Milestone

### Milestone 1: Fondasi proyek

Tujuan:

- Struktur file siap.
- Three.js berjalan.
- UI dasar bisa berpindah layar.

Deliverables:

- `index.html`
- `package.json`
- `server/server.js`
- `src/app.js`
- `src/scene.js`
- `src/ui.js`
- `styles/main.css`
- Scene 3D nonblank.
- Layar pilih level dan mode statis.

Acceptance criteria:

- Aplikasi dapat dijalankan di browser.
- Server lokal berjalan pada port `5959`.
- Canvas muncul dan resize mengikuti viewport.
- Tidak ada error console pada load awal.

### Milestone 2: Konten dan misi baca

Tujuan:

- Data konten lokal bisa dimuat.
- Kartu 3D menampilkan target bacaan.
- Item berikutnya terkunci sampai bacaan cocok.
- Item sesi dipilih acak dari bank materi level aktif.

Deliverables:

- `data/levels.json`
- `data/content.json`
- `src/content.js`
- Integrasi item ke `scene.js`.

Acceptance criteria:

- Level memfilter konten yang benar.
- Kartu menampilkan `display`.
- Setiap sesi dapat menghasilkan urutan item berbeda.
- Sesi dapat membuka minimal 5 item lewat hasil mic yang cocok.

### Milestone 3: Game state, skor, dan ringkasan

Tujuan:

- Latihan memiliki state yang jelas.
- Skor dan bintang dihitung.
- Ringkasan muncul di akhir sesi.

Deliverables:

- `src/game.js`
- Ringkasan sesi.
- HUD skor, progress, dan bintang.

Acceptance criteria:

- Setiap attempt tercatat.
- Skor bertambah sesuai hasil.
- Bintang dihitung dari performa.
- Ringkasan menampilkan data benar.

### Milestone 4: Groq speech-to-text

Tujuan:

- Anak bisa membaca target dan mendapat feedback otomatis dari transkripsi Groq.

Deliverables:

- `src/speech.js`
- Endpoint `/api/speech/transcribe`
- `src/utils/text.js`
- `src/utils/matching.js`
- UI tombol utama `Baca Kartu`.
- UI status merekam dan mengecek suara.

Acceptance criteria:

- Audio direkam dengan MediaRecorder.
- Server mengirim audio ke Groq `whisper-large-v3-turbo`.
- Transkripsi memakai bahasa `id`.
- Exact match terdeteksi.
- Close match terdeteksi dengan threshold.
- Error API key, permission mic, dan Groq error ditangani.

### Milestone 5: Mic-gate polish

Tujuan:

- Pengalaman coba lagi terasa jelas dan ramah.

Deliverables:

- UI locked/unlocked.
- Feedback hampir dan belum terbuka.
- Reward hanya saat kartu terbuka.

Acceptance criteria:

- Hasil exact membuka kartu.
- Hasil close tidak membuka kartu.
- Hasil miss tidak membuka kartu.
- Tidak ada tombol manual untuk membuka kartu di mode anak.

### Milestone 6: Penyimpanan lokal tanpa database

Tujuan:

- Progres bertahan setelah reload.
- Rekaman dapat disimpan sebagai file cache bila setting mengizinkan.

Deliverables:

- `src/storage.js`
- Endpoint `/api/cache/progress`.
- File `cache/progress.json`.
- Folder `cache/recordings/`.

Acceptance criteria:

- Level terakhir tersimpan.
- Skor total tersimpan.
- Riwayat latihan tersimpan.
- Tidak ada database.
- Storage error tidak menghentikan latihan.

### Milestone 7: Polish UI dan testing

Tujuan:

- Pengalaman MVP nyaman di desktop dan mobile.

Deliverables:

- Responsive layout final.
- Empty, loading, dan error state.
- Testing manual terdokumentasi.
- Optimasi performa scene.

Acceptance criteria:

- Tidak ada overlap elemen pada viewport umum.
- Tombol utama mudah ditekan.
- Scene tetap terlihat saat resize.
- Alur utama lulus di Chrome dan Edge.

## 3. Backlog Prioritas

### P0

- Bootstrap aplikasi.
- Scene Three.js dasar.
- Data level dan konten.
- Randomisasi item sesi.
- Level kalimat pendek.
- Misi baca 3D.
- Session state.
- Skor dan ringkasan.
- Groq speech-to-text.
- Mic-gate exact unlock.
- File cache progres.
- Layout mobile dasar.

### P1

- State mic unavailable.
- Fuzzy matching lebih rapi.
- Reward particle.
- Toggle suara.
- Riwayat sesi sederhana.
- Error state lengkap.
- Testing browser matrix.

### P2

- Profil lokal per anak.
- Statistik item sering salah.
- Adaptive difficulty.
- Import/export konten.
- PWA offline.

## 4. Urutan Implementasi Teknis

### Langkah 1: Setup minimal

- Buat `index.html`.
- Tambahkan canvas dan root UI.
- Tambahkan CSS baseline.
- Pasang Three.js.
- Jalankan dev server di port `5959`.

### Langkah 2: Scene dasar

- Buat renderer.
- Buat camera.
- Tambahkan light.
- Buat object kartu.
- Render loop.
- Handle resize.

### Langkah 3: Konten lokal

- Buat `levels.json`.
- Buat `content.json`.
- Buat loader.
- Validasi field wajib.
- Tampilkan level dari data.

### Langkah 4: UI flow

- Level select.
- Mode select.
- Practice screen.
- Summary screen.
- Event handler untuk mic, unlock, retry, dan ganti mode.

### Langkah 5: Game logic

- Buat session.
- Pilih item.
- Submit attempt.
- Hitung skor.
- Hitung bintang.
- Buat summary.

### Langkah 6: Groq speech

- Deteksi status Groq.
- Rekam audio pendek.
- Kirim audio ke `/api/speech/transcribe`.
- Ambil transcript Groq.
- Normalize.
- Match.
- Submit result ke game.

### Langkah 7: Mic-gate

- Deteksi MediaRecorder.
- Start recording.
- Stop recording.
- Preview audio.
- Tampilkan state recording dan processing.
- Pastikan close/miss tetap di kartu yang sama.
- Pastikan exact membuka kartu berikutnya.

### Langkah 8: Storage

- Simpan settings ke `cache/progress.json`.
- Simpan level terakhir ke `cache/progress.json`.
- Simpan skor total ke `cache/progress.json`.
- Simpan history ke `cache/progress.json`.
- Siapkan folder `cache/recordings/`.
- Tambahkan limit rekaman lama.

### Langkah 9: Polish

- Tambahkan reward.
- Rapikan microcopy.
- Perbaiki responsive.
- Periksa aksesibilitas dasar.
- Uji browser.

## 5. Estimasi Waktu

Estimasi kasar untuk satu pengembang:

| Area | Estimasi |
| --- | --- |
| Setup proyek dan scene dasar | 0.5-1 hari |
| Konten lokal dan UI flow | 1-2 hari |
| Game state dan scoring | 1 hari |
| Groq STT dan matching | 1-2 hari |
| Mic-gate polish | 1 hari |
| Storage lokal | 1 hari |
| Responsive polish dan testing | 2-3 hari |

Total MVP awal: sekitar 8-12 hari kerja, tergantung tingkat polish visual dan jumlah konten.

## 6. Testing Checklist

### Smoke test

- Aplikasi terbuka tanpa error.
- Level bisa dipilih.
- Mode bisa dipilih.
- Kartu 3D tampil.
- Mic exact mengganti item.
- Mic close/miss tidak mengganti item.
- Ringkasan muncul.

### Groq speech test

- Browser mendukung MediaRecorder.
- Permission prompt muncul setelah klik mic.
- Audio terkirim ke endpoint server.
- Transcript Groq diterima.
- Jawaban benar terdeteksi.
- Jawaban kurang tepat mendapat feedback close atau miss.
- Timeout tidak membuat UI macet.

### Mic-gate test

- Transcript exact membuka kartu berikutnya.
- Transcript close tetap di kartu yang sama.
- Transcript miss tetap di kartu yang sama.
- Tombol manual pembuka kartu tidak muncul di mode anak.
- Tombol next/skip tidak muncul di mode anak.
- Browser tanpa MediaRecorder atau server tanpa API Groq menampilkan mic unavailable.

### Storage test

- Level terakhir tetap ada setelah reload.
- Skor total bertambah.
- Riwayat sesi tersimpan.
- Data lama tidak rusak saat schema version sama.

### Responsive test

- Mobile 360 x 640.
- Mobile 390 x 844.
- Tablet 768 x 1024.
- Desktop 1366 x 768.
- Desktop 1920 x 1080.

### Accessibility test

- Fokus keyboard terlihat.
- Tombol dapat dicapai dengan keyboard.
- Kontras teks cukup.
- Status tidak hanya mengandalkan warna.
- Target sentuh cukup besar.

## 7. Risiko Implementasi

### Groq STT gagal atau lambat

Dampak:

- Feedback otomatis terasa tidak akurat.

Mitigasi:

- Pesan coba lagi.
- Durasi rekaman pendek.
- Fuzzy matching.
- Pesan error ramah dan kartu tetap terkunci.

### MediaRecorder atau Groq tidak tersedia

Dampak:

- Kartu tidak bisa dibuka otomatis.

Mitigasi:

- Tampilkan state mic unavailable.
- Prioritaskan Chrome dan Edge untuk MVP.
- Mode pendamping dipertimbangkan setelah konsep inti stabil.

### Three.js terlalu berat

Dampak:

- Perangkat low-end terasa lambat.

Mitigasi:

- Geometry sederhana.
- Batasi particle.
- Batasi pixel ratio.
- Hindari shadow berat.

### UI terlalu ramai

Dampak:

- Anak kehilangan fokus.

Mitigasi:

- Satu tugas per layar.
- Kartu menjadi pusat.
- Reward singkat.
- HUD ringkas.

## 8. Definition of Done Teknis

Satu fitur dianggap selesai bila:

- Alur sukses berjalan.
- Error state utama ditangani.
- UI responsive pada mobile dan desktop.
- Tidak ada error console yang jelas.
- State tersimpan bila fitur membutuhkan storage.
- Testing manual minimal sudah dilakukan.
- Kode mengikuti struktur modul yang disepakati.

## 9. Rekomendasi Urutan Commit

Jika proyek nanti memakai Git, urutan commit yang rapi:

1. `docs: expand product planning`
2. `chore: scaffold app structure`
3. `feat: add threejs reading card scene`
4. `feat: add local content and level selection`
5. `feat: add session state and scoring`
6. `feat: add groq speech transcription matching`
7. `feat: enforce mic-gated reading flow`
8. `feat: persist progress locally`
9. `style: polish responsive learning UI`
10. `test: document manual mvp checks`

## 10. Catatan untuk Fase Setelah MVP

Setelah MVP stabil, fokus berikutnya sebaiknya:

- Konten lebih banyak dan lebih terstruktur.
- Analisis item yang sulit untuk anak.
- Profil lokal lebih dari satu anak.
- PWA agar bisa dipakai offline.
- Mode orang tua untuk mengatur sesi.
