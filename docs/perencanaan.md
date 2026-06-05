# Perencanaan Aplikasi Belajar Baca 3D

Tanggal: 2026-06-04
Status: Draft awal terperinci

## Ringkasan

Aplikasi ini adalah web app game belajar baca untuk anak-anak berbasis Three.js dan JavaScript biasa. Pengalaman utama berupa kartu/tantangan 3D yang menampilkan target bacaan seperti `BA CA` atau satu kalimat pendek. Anak membaca tulisan lewat mic. Audio anak direkam di browser, dikirim ke server lokal, lalu ditranskrip memakai Groq Whisper sebagai STT. Jika suara belum cocok dengan target, kartu berikutnya tetap terkunci. Aplikasi berjalan lewat server lokal Node.js pada port `5959`, tanpa akun, tanpa database, dan menyimpan data di folder `cache/`.

Dokumen ini menjadi pintu masuk perencanaan. Detailnya dipisah agar mudah dipakai saat implementasi.

## Dokumen Detail

- [Konsep Gameplay](./konsep-gameplay.md): sumber kebenaran konsep game, core loop, aturan kunci, level, reward, dan error state.
- [PRD](./prd.md): tujuan produk, pengguna, kebutuhan, scope, metrik sukses, user story, dan acceptance criteria.
- [Arsitektur Teknis](./arsitektur.md): modul JavaScript, alur data, state aplikasi, storage, Groq STT, recording, dan integrasi Three.js.
- [Desain UI/UX](./desain-ui-ux.md): struktur layar, komponen, prinsip visual, interaksi 3D, aksesibilitas, dan responsive behavior.
- [Rencana Implementasi](./rencana-implementasi.md): milestone, urutan pengerjaan, strategi testing, risiko, dan prioritas backlog.

## Visi Produk

Membuat aplikasi belajar baca yang terasa seperti bermain membuka tantangan. Anak masuk lewat splash screen pendek, memilih sendiri level, lalu melihat target huruf, suku kata, kata, atau kalimat pendek. Materi sesi diambil dari bank lokal dan, bila Groq tersedia, ditambah kata/kalimat acak dari AI yang disimpan di cache lokal. Anak membaca tulisan lewat mic. Jika cocok, kartu terbuka, skor bertambah, reward muncul, dan anak maju ke tantangan berikutnya. Jika belum cocok, anak mendapat feedback ramah dan mencoba lagi pada kartu yang sama.

## Konsep Inti

Nama konsep MVP adalah **Petualangan Kartu Baca**.

Aturan utamanya sederhana:

```text
splash -> pilih level -> lihat kartu -> tekan tombol baca -> baca tulisan -> Groq STT -> cocokkan -> terbuka atau tetap terkunci
```

Mode anak tidak punya tombol `next`, `skip`, `benar manual`, atau tombol TTS contoh. Kartu berikutnya hanya terbuka dari hasil STT mic yang cocok dengan target atau alias.

## Prinsip Utama

- Sederhana untuk anak: layar fokus pada satu tugas dalam satu waktu.
- Aman secara privasi: mikrofon hanya aktif saat dibutuhkan dan data tetap lokal di folder proyek.
- Aturan lanjut jelas: hanya bacaan yang cocok dengan target atau alias yang membuka kartu berikutnya.
- Ringan secara teknis: backend hanya server lokal minimal untuk static file dan cache folder.
- Menyenangkan namun tenang: reward visual cukup memberi motivasi tanpa mengganggu proses belajar.

## Scope MVP

MVP harus mencakup:

- Pemilihan level usia.
- Splash screen pembuka sebelum pilihan level.
- Mode misi baca 3D.
- Mode kejar bintang berbasis rangkaian kartu terkunci.
- Konten huruf, suku kata, kata sederhana, kata lanjutan, dan kalimat pendek dalam JSON lokal.
- Bank materi yang lebih besar dan dipilih acak setiap sesi.
- Materi tambahan acak dari Groq AI, disimpan di folder `cache/`, tanpa database.
- Rekam mic dan transkripsi Groq Whisper bahasa Indonesia.
- Feedback coba lagi bila pelafalan belum cocok.
- Skor, bintang, progres sesi, dan penyimpanan file cache lokal.
- Ringkasan sesi latihan.

Di luar MVP:

- Akun pengguna.
- Sinkronisasi cloud.
- Konten dinamis dari server online.
- Dashboard guru atau kelas.
- Multiplayer.
- AI pronunciation scoring lanjutan.

## Modul Awal

- `app.js`: bootstrap, inisialisasi aplikasi, routing sederhana.
- `scene.js`: Three.js scene, camera, renderer, object kartu, reward particle.
- `content.js`: load dan validasi konten lokal.
- `game.js`: state latihan, skor, bintang, pemilihan item.
- `speech.js`: status Groq STT, transkripsi audio, normalisasi teks, fuzzy matching.
- `recording.js`: perekaman mic pendek untuk jalur STT.
- `storage.js`: client wrapper untuk endpoint cache lokal.
- `ui.js`: HUD, event handler, tampilan layar, feedback.
- `server/server.js`: server lokal, static file, dan API cache folder.

## Keputusan Awal

- Teknologi: HTML, CSS, JavaScript biasa, Node.js, Three.js.
- Port lokal: `5959`.
- Data konten: file JSON lokal.
- Penyimpanan ringkas: `cache/progress.json`.
- Penyimpanan rekaman: opsional fase lanjut di `cache/recordings/`.
- Database: tidak dipakai.
- Speech-to-text utama: Groq `whisper-large-v3-turbo`.
- AI materi acak: Groq chat model, default `llama-3.1-8b-instant`.
- Bahasa transkripsi: `id`.
- Env API key: `API_GROQ` atau `GROQ_API_KEY`.
- Target browser utama: Chrome dan Edge desktop/mobile.

## Definisi Selesai MVP

MVP dianggap selesai jika:

- Pengguna bisa memilih level, menjalankan latihan, mendapat feedback, dan melihat ringkasan.
- Minimal satu paket konten tersedia untuk tiap level.
- Level kalimat tersedia dan menampilkan satu kalimat pendek per kartu.
- Transkripsi Groq berjalan dari rekaman mic browser.
- Kartu berikutnya hanya terbuka jika hasil mic cocok dengan target.
- Progres tetap tersimpan setelah reload melalui file cache lokal.
- UI dapat dipakai di desktop dan mobile tanpa elemen saling menumpuk.
- Pengujian manual utama terdokumentasi.
