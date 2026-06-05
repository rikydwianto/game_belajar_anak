# Product Requirements Document

Tanggal: 2026-06-04
Produk: Aplikasi Belajar Baca 3D
Status: Draft MVP

## 1. Latar Belakang

Belajar membaca untuk anak membutuhkan pengulangan, umpan balik, dan suasana yang tidak menekan. Produk ini dibuat seperti game: anak masuk lewat splash screen pendek, memilih level sendiri, melihat target bacaan di kartu 3D, misalnya `BA CA` atau `Saya baca buku.`, lalu membaca tulisan lewat mic. Server lokal menyalurkan audio anak ke Groq Whisper untuk STT. Kartu berikutnya hanya terbuka jika suara cocok dengan target.

Fase awal dibuat sebagai aplikasi web lokal dengan server Node.js minimal. Server hanya melayani frontend dan menyimpan cache berbasis file, tanpa database dan tanpa sinkronisasi cloud.

Konsep gameplay yang menjadi acuan utama ada di [Konsep Gameplay](./konsep-gameplay.md). Jika ada konflik antar dokumen, aturan mic-gate di dokumen konsep harus diikuti.

## 2. Tujuan Produk

- Membantu anak mengenali huruf, suku kata, dan kata sederhana.
- Memberi latihan membaca dengan feedback cepat.
- Mencatat progres latihan di perangkat pengguna.
- Membuat progres latihan terasa seperti membuka tantangan.
- Memberikan pengalaman visual 3D yang menyenangkan namun tetap fokus.

## 3. Non-Tujuan

- Tidak membuat akun pengguna pada MVP.
- Tidak memakai database atau backend aplikasi eksternal; pengecualian hanya Groq untuk STT.
- Tidak melakukan penilaian fonetik profesional.
- Tidak menggantikan pendampingan orang tua atau guru.
- Tidak menyediakan dashboard guru pada fase awal.

## 4. Target Pengguna

### Anak usia 4-6 tahun

Kebutuhan:

- Mengenal huruf A-Z.
- Melihat bentuk huruf besar dengan jelas.
- Belajar bunyi dasar secara bertahap dengan kata contoh seperti `A` dan `ayam`.
- Tombol besar dan instruksi sangat singkat.

### Anak usia 7-9 tahun

Kebutuhan:

- Berlatih suku kata seperti `ba`, `bi`, `bu`, `be`, `bo`.
- Menggabungkan 2-3 suku kata menjadi kata.
- Mendapat tantangan ringan melalui skor dan bintang.

### Anak usia 10+ tahun

Kebutuhan:

- Berlatih kata yang sedikit lebih kompleks.
- Mengenal konsonan rangkap dan kata majemuk sederhana.
- Menerima feedback yang tidak terasa kekanak-kanakan.

### Orang tua atau pendamping

Kebutuhan:

- Memahami apa yang sedang dilatih anak.
- Bisa memahami mengapa kartu belum terbuka saat transkripsi suara gagal atau belum cocok.
- Bisa melihat ringkasan sesi.
- Mendapat informasi izin mikrofon dan privasi dengan jelas.

## 5. Persona Ringkas

### Rani, 5 tahun

Rani baru mengenal huruf. Ia mudah bosan jika terlalu banyak teks. Ia membutuhkan kartu besar, animasi lembut, dan feedback visual yang cepat.

### Dimas, 8 tahun

Dimas sudah mengenal huruf, tetapi masih perlu latihan suku kata dan kata pendek. Ia suka tantangan, skor, dan target bintang.

### Ibu Maya, orang tua

Ibu Maya ingin aplikasi yang mudah dipakai tanpa registrasi. Ia peduli privasi mikrofon dan ingin tahu progres anak setelah latihan.

## 6. Masalah yang Diselesaikan

- Anak membutuhkan latihan membaca yang berulang tetapi tidak membosankan.
- Orang tua membutuhkan alat bantu latihan yang sederhana.
- Perekaman mic dan layanan STT bisa gagal atau tidak tersedia.
- Banyak aplikasi menyimpan data di server online, sementara fase awal produk ini mengutamakan cache lokal di perangkat/proyek.

## 7. Proposisi Nilai

Anak dapat berlatih membaca dalam sesi pendek dengan kartu 3D, mic STT, dan reward bintang. Setiap kartu adalah tantangan: baca target dengan benar untuk membuka kartu berikutnya. Data progres tetap lokal.

## 7.1 Gameplay Promise

Janji pengalaman MVP:

- Anak merasa sedang membuka kartu/gerbang baca, bukan mengisi latihan biasa.
- Satu layar hanya punya satu tantangan baca.
- Ada satu aksi utama yang mudah dipahami: `Baca Kartu`.
- Kartu berikutnya tidak muncul sebelum bacaan cocok.
- Feedback selalu memberi alasan singkat kenapa kartu terbuka atau belum terbuka.

## 8. Scope MVP

### Fitur masuk MVP

- Pilih level usia.
- Splash screen pembuka sebelum pilihan level.
- Pilih mode latihan: misi baca atau kejar bintang.
- Tampilkan item belajar dalam kartu 3D.
- Pilih item latihan secara acak dari bank materi level aktif.
- Tambahkan materi acak dari Groq AI bila API tersedia.
- Tombol `Baca Kartu` untuk merekam bacaan.
- Rekam suara browser dan transkripsi Groq Whisper bahasa Indonesia.
- Normalisasi hasil speech to text.
- Fuzzy matching sederhana.
- Feedback terbuka, hampir, atau belum terbuka.
- Kartu tidak bisa lanjut jika hasil mic belum cocok.
- Tidak ada tombol `next`, `skip`, atau `benar manual` di mode anak.
- Skor, combo sederhana, bintang.
- Ringkasan sesi.
- Simpan progres lokal.

### Fitur setelah MVP

- Paket konten bertema.
- Profil lokal lebih dari satu anak.
- Pengaturan durasi sesi.
- Statistik progres mingguan.
- Export progres untuk orang tua.
- Mode pendamping terpisah untuk kondisi tanpa mikrofon.

## 9. User Journey Utama

1. Pengguna membuka aplikasi.
2. Pengguna menekan tombol mulai pada splash screen.
3. Pengguna memilih level usia.
4. Pengguna memilih mode misi baca atau kejar bintang.
5. Aplikasi memuat daftar konten sesuai level.
6. Kartu 3D tampil dengan target bacaan.
7. Anak menekan tombol `Baca Kartu`.
8. Anak membaca target.
9. Server mentranskrip audio dengan Groq.
10. Sistem mencocokkan transcript dengan target dan alias.
11. Sistem memberi feedback dan reward.
12. Jika cocok, aplikasi membuka item berikutnya.
13. Jika belum cocok, anak tetap di item yang sama dan mencoba lagi.
14. Setelah semua kartu terbuka, aplikasi menampilkan ringkasan.
15. Progres disimpan secara lokal.

## 10. User Stories

### Anak

- Sebagai anak, saya ingin melihat huruf besar dan jelas agar mudah dibaca.
- Sebagai anak, saya ingin membaca tulisan lewat mic dan membuka kartu berikutnya jika benar.
- Sebagai anak, saya ingin mendapat bintang saat berhasil agar saya termotivasi.
- Sebagai anak, saya ingin tombol yang mudah ditekan agar tidak bingung.

### Orang tua

- Sebagai orang tua, saya ingin memilih level usia agar materi sesuai kemampuan anak.
- Sebagai orang tua, saya ingin melihat ringkasan latihan agar tahu progres anak.
- Sebagai orang tua, saya ingin aturan lanjut jelas: anak belum maju sebelum bacaan cocok.
- Sebagai orang tua, saya ingin data anak tersimpan lokal saja.

### Pengembang

- Sebagai pengembang, saya ingin konten disimpan dalam JSON agar mudah ditambah.
- Sebagai pengembang, saya ingin modul speech, recording, storage, dan game terpisah agar mudah diuji.
- Sebagai pengembang, saya ingin backend MVP hanya berupa server lokal sederhana agar implementasi fokus pada pengalaman belajar.

## 11. Functional Requirements

### FR-001 Pilih level

Pengguna dapat memilih level usia sebelum memulai latihan.

Acceptance criteria:

- Level tersedia minimal: 4-6, 7-9, 10+, dan Kalimat.
- Level terakhir tersimpan dan otomatis dipilih saat pengguna kembali.
- Konten yang muncul sesuai level aktif.

### FR-002 Pilih mode misi

Pengguna dapat memilih misi baca atau kejar bintang.

Acceptance criteria:

- Mode misi baca menampilkan kartu terkunci secara berurutan.
- Mode kejar bintang memakai aturan yang sama dengan reward lebih menonjol.
- Pengguna dapat kembali ke pemilihan mode.

### FR-003 Kartu 3D

Aplikasi menampilkan target bacaan pada kartu 3D.

Acceptance criteria:

- Kartu berada di tengah scene.
- Teks target mudah dibaca dan boleh berupa huruf, suku kata, kata, atau satu kalimat pendek.
- Item sesi diambil acak dari bank materi level aktif.
- Kartu memiliki animasi masuk dan keluar.
- Scene tetap responsif di mobile dan desktop.

### FR-004 Groq speech-to-text

Aplikasi dapat merekam suara pengguna dan mentranskripnya melalui Groq Whisper dari server lokal.

Acceptance criteria:

- Bahasa transkripsi disetel ke `id`.
- Model default `whisper-large-v3-turbo`.
- UI menunjukkan status merekam dan mengecek suara.
- Hasil transkripsi dipakai untuk feedback.
- Error permission mic, API key, dan Groq error ditangani.

### FR-005 Level kalimat

Aplikasi menyediakan level khusus untuk membaca satu kalimat pendek.

Acceptance criteria:

- Level `Kalimat` muncul pada layar awal.
- Item kalimat memiliki `type: "kalimat"`.
- Kartu kalimat menampilkan satu kalimat pendek, misalnya `Saya baca buku.`
- Durasi rekaman kalimat lebih panjang daripada huruf atau kata.
- Matching kalimat tetap memakai normalisasi teks dan alias.

### FR-006 Pencocokan pelafalan

Aplikasi mencocokkan hasil speech to text dengan target.

Acceptance criteria:

- Teks dinormalisasi sebelum dibandingkan.
- Cocok persis dengan target atau alias menghasilkan status terbuka.
- Untuk kartu `huruf`, kata contoh yang terlihat juga dapat diterima, misalnya `A` menerima `a` atau `ayam`.
- Selisih kecil menghasilkan status hampir, tetapi tidak membuka kartu.
- Selisih besar menghasilkan status belum terbuka.
- Ambang fuzzy match hanya dipakai untuk feedback, bukan untuk lanjut.

### FR-007 Aturan kartu terkunci

Aplikasi tidak mengizinkan pengguna lanjut ke kartu berikutnya sebelum mic cocok dengan target.

Acceptance criteria:

- Hasil `exact` membuka kartu berikutnya.
- Hasil `close` tetap di kartu yang sama.
- Hasil `miss` tetap di kartu yang sama.
- Tombol TTS contoh tidak tampil pada mode anak.
- Tombol manual untuk menandai benar tidak tampil pada mode anak.
- Tombol `next` dan `skip` tidak tampil pada mode anak.
- Browser tanpa perekaman mic atau server tanpa API Groq menampilkan pesan bahwa mic game belum tersedia.

### FR-008 Skor dan reward

Aplikasi memberi skor dan bintang selama sesi.

Acceptance criteria:

- Jawaban benar menambah skor.
- Total skor tersimpan saat kartu terbuka, tidak menunggu sesi selesai.
- Jawaban hampir benar tidak memberi skor dan tidak membuka kartu.
- Bintang dihitung dari performa sesi.
- Reward visual muncul saat jawaban benar.

### FR-009 Ringkasan sesi

Aplikasi menampilkan ringkasan setelah sesi selesai.

Acceptance criteria:

- Ringkasan menampilkan jumlah kartu terbuka, percobaan hampir, percobaan belum pas, skor, dan bintang.
- Ringkasan menyimpan hasil ke riwayat lokal.
- Pengguna dapat mulai sesi baru.

### FR-010 Penyimpanan lokal tanpa database

Aplikasi menyimpan progres ringkas di folder `cache/` melalui server lokal.

Acceptance criteria:

- `levelTerakhir` tersimpan di `cache/progress.json`.
- `skorTotal` tersimpan di `cache/progress.json`.
- `riwayatLatihan` tersimpan di `cache/progress.json`.
- Rekaman audio tersimpan di `cache/recordings/` bila fitur recording penuh dipakai.
- Tidak ada database relasional, NoSQL, atau IndexedDB.

## 12. Non-Functional Requirements

### Performance

- Initial load MVP ditargetkan ringan karena backend hanya server lokal static/cache.
- Scene 3D harus berjalan lancar di perangkat mid-range.
- Animasi reward dibatasi agar tidak mengganggu frame rate.
- Asset gambar dan audio opsional harus dioptimalkan.

### Privacy

- Selain audio STT yang dikirim ke Groq Whisper, data progres tetap lokal.
- Mikrofon hanya aktif saat pengguna menekan tombol latihan.
- Pengguna mendapat informasi singkat sebelum izin mikrofon.
- Rekaman dapat dibatasi jumlahnya.

### Reliability

- Aplikasi menampilkan state jelas jika perekaman mic atau Groq STT tidak tersedia.
- Storage error tidak boleh membuat latihan berhenti total.
- Reload halaman tidak menghapus progres utama.

### Accessibility

- Teks besar dan kontras tinggi.
- Target sentuh minimal 44 x 44 px.
- Status tidak hanya mengandalkan warna.
- Mode utama membutuhkan perekaman mic dan Groq STT agar aturan kunci berjalan.

### Compatibility

- Target utama: Chrome dan Edge.
- Mobile browser perlu diuji untuk MediaRecorder.
- Browser yang tidak mendukung perekaman mic menampilkan state tidak tersedia.

## 13. Content Requirements

### Struktur level

- Level 1, usia 4-6: huruf A-Z dan bunyi dasar.
- Level 2, usia 7-9: suku kata terbuka dan kata 2-3 suku kata.
- Level 3, usia 10+: kata lebih panjang, konsonan rangkap, kata majemuk sederhana.
- Level 4, Kalimat: satu kalimat pendek per kartu.

### Format item konten

```json
{
  "id": "kata-bola",
  "level": "7-9",
  "type": "kata",
  "label": "bola",
  "display": "BOLA",
  "example": "Bola merah",
  "aliases": ["bola"],
  "difficulty": 1,
  "image": "assets/images/bola.webp",
  "audio": "assets/audio/bola.mp3"
}
```

### Aturan konten

- `id` unik.
- `label` dipakai untuk matching.
- `display` dipakai di UI dan boleh berupa suku kata terpisah seperti `BA CA`.
- Untuk tipe `kalimat`, `display` memakai kalimat natural seperti `Saya baca buku.`
- `aliases` membantu variasi hasil transkripsi seperti `baca` dan `ba ca`.
- `image` dan `audio` opsional pada MVP.
- `difficulty` membantu pemilihan item di masa depan.

## 14. Success Metrics

### Produk

- Anak dapat menyelesaikan satu sesi tanpa bantuan teknis.
- Orang tua memahami hasil sesi.
- Pengguna dapat kembali dan progres masih tersedia.

### Teknis

- Tidak ada error fatal pada alur utama.
- FPS scene 3D tetap nyaman pada perangkat target.
- Kartu hanya terbuka setelah hasil mic cocok.

### Pembelajaran

- Anak menyelesaikan minimal 5 item dalam satu sesi.
- Anak mendapat feedback jelas untuk setiap percobaan.
- Riwayat latihan menunjukkan item yang perlu diulang.

## 15. Analytic Events Lokal

Karena MVP tanpa database dan tanpa backend aplikasi eksternal, event hanya disimpan di cache lokal bila dibutuhkan untuk ringkasan.

- `session_started`
- `level_selected`
- `mode_selected`
- `item_shown`
- `speech_started`
- `speech_result`
- `card_unlocked`
- `card_retry_required`
- `session_completed`

## 16. Risiko Produk

- Anak frustrasi jika transkripsi sering salah.
- Orang tua kurang paham kapan harus membantu.
- Visual 3D terlalu ramai dan mengganggu fokus membaca.
- Browser mobile memiliki dukungan API yang berbeda-beda.

## 17. Mitigasi

- Gunakan pesan feedback yang ramah dan tidak menghukum.
- Buat feedback retry yang ramah agar anak mau mencoba lagi.
- Batasi efek visual pada momen reward saja.
- Tampilkan state mic unavailable yang jelas saat API tidak didukung.
- Buat testing matrix untuk Chrome, Edge, desktop, dan mobile.

## 18. Open Questions

- Apakah sesi default berisi 5, 10, atau 15 item?
- Apakah konten perlu fokus pada bahasa Indonesia baku saja?
- Apakah perlu mode pendamping terpisah setelah MVP?
- Apakah rekaman audio perlu ditambahkan sebagai fitur latihan ulang, bukan untuk membuka kartu?
- Apakah reward memakai bintang saja atau juga badge sederhana?
