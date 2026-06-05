# Desain UI/UX

Tanggal: 2026-06-04
Produk: Aplikasi Belajar Baca 3D
Status: Draft MVP

## 1. Tujuan Desain

Desain harus membantu anak fokus pada satu bacaan dalam satu waktu. UI perlu terasa seperti permainan anak, bukan dashboard profesional: cerah, hangat, sederhana, dan penuh isyarat visual yang ramah. Anak masuk dari splash screen pendek, memilih level sendiri, melihat target seperti `BA CA` atau `Saya baca buku.`, lalu menekan tombol baca dan membaca lewat mic. Kartu berikutnya hanya terbuka jika hasil STT cocok. Elemen 3D dipakai untuk membuat latihan terasa hidup, tetapi tidak boleh mengurangi keterbacaan target.

Konsep gameplay utama dijelaskan di [Konsep Gameplay](./konsep-gameplay.md). Desain layar harus mendukung konsep itu: satu kartu, satu tombol baca, dan satu aturan kunci.

## 2. Prinsip Desain

- Fokus utama selalu target bacaan.
- Tombol utama besar dan mudah dikenali.
- Feedback singkat, ramah, dan tidak menghukum.
- Status lanjut harus jelas: terbuka atau masih terkunci.
- Warna cerah dipakai untuk membangun suasana bermain, tetapi tetap menjaga keterbacaan.
- Animasi lembut dan pendek.
- Orang tua dapat memahami status tanpa membaca instruksi panjang.

## 3. Information Architecture

```text
Start
  |
  v
Splash
  |
  v
Pilih Level
  |
  v
Pilih Mode
  |
  +--> Misi Baca
  |
  +--> Kejar Bintang
  |
  v
Latihan
  |
  +--> STT cocok: kartu terbuka
  |
  +--> STT belum cocok: coba lagi di kartu yang sama
  |
  v
Ringkasan Sesi
```

## 4. Daftar Layar

### Splash screen

Tujuan:

- Memberi pembuka yang terasa seperti pintu masuk game.

Konten:

- Nama game.
- Skor petualangan.
- Tombol mulai.

Perilaku:

- Menekan mulai membuka pilihan level.
- Tidak meminta izin mikrofon pada layar ini.

### Layar pilih level

Tujuan:

- Memilih level usia dan tingkat materi.

Konten:

- Judul aplikasi.
- Pilihan level: 4-6, 7-9, 10+, Kalimat.
- Ringkasan singkat tiap level.

Perilaku:

- Level terakhir otomatis terseleksi.
- Kartu level yang aktif terlihat jelas.
- Menekan kartu level langsung membuka layar pilih misi.

### Layar pilih misi

Tujuan:

- Memilih gaya permainan baca.

Konten:

- Misi baca.
- Kejar bintang.
- Indikasi jumlah item sesi.
- Tombol kembali ke level.

Perilaku:

- Misi baca menjadi pilihan default untuk MVP.
- Kejar bintang memakai aturan kunci yang sama dengan reward lebih menonjol.

### Layar latihan

Tujuan:

- Anak membaca target lewat mic dan membuka kartu jika cocok.

Konten:

- Canvas Three.js full area utama.
- Kartu 3D di tengah.
- HUD atas: skor, bintang, progress.
- Kontrol bawah: `Baca Kartu` dan ganti mode.
- Feedback ringkas setelah percobaan.

Perilaku:

- Kartu tampil saat item aktif.
- Tombol baca berubah status saat mendengarkan.
- Saat berhasil, kartu memberi respons visual dan otomatis berpindah ke kartu berikutnya.
- Saat belum cocok, kartu tidak berubah dan anak mencoba lagi.

### State mic belum tersedia

Tujuan:

- Menjelaskan bahwa game ini membutuhkan mic dan transkripsi suara.

Konten:

- Target bacaan tetap terlihat.
- Pesan browser belum mendukung cek suara otomatis.
- Tombol kembali pilih mode atau pilih level.

Perilaku:

- Tidak ada tombol manual untuk membuka kartu pada mode anak.

### Layar ringkasan

Tujuan:

- Menampilkan hasil sesi dan pilihan lanjut.

Konten:

- Jumlah bintang.
- Skor.
- Total item.
- Jumlah kartu terbuka, hampir, dan belum pas.
- Daftar item yang perlu diulang.
- Tombol latihan lagi.
- Tombol pilih level.

Perilaku:

- Ringkasan disimpan ke riwayat lokal.
- Item yang salah dapat diprioritaskan di sesi berikutnya pada fase lanjutan.

## 5. Layout Layar Latihan

### Desktop

```text
+--------------------------------------------------+
| Skor                 Progress              Stars |
|                                                  |
|                 Three.js Scene                   |
|                 [3D Reading Card]                |
|                                                  |
| Feedback: menunggu / terbuka / coba lagi         |
|                                                  |
|                    [Baca Kartu]                  |
|                    [Ganti Mode]                  |
+--------------------------------------------------+
```

### Mobile

```text
+-----------------------------+
| Skor      Progress    Stars |
|                             |
|        Three.js Scene       |
|        [3D Card]            |
|                             |
| Feedback                    |
|                             |
| [Baca Kartu]                |
| [Ganti Mode]                |
+-----------------------------+
```

## 6. Komponen UI

### Level card

Fungsi:

- Memilih level usia.

State:

- Default.
- Hover/focus.
- Selected.
- Disabled bila belum ada konten.

Isi:

- Label usia.
- Nama level.
- Ringkasan materi.
- Jumlah item tersedia.

### Mode button

Fungsi:

- Memilih misi baca atau kejar bintang.

State:

- Default.
- Selected.
- Focus.

Isi:

- Ikon mode.
- Nama mode.
- Ringkasan pendek.

### Reading card 3D

Fungsi:

- Menampilkan target bacaan.

State:

- Entering.
- Idle.
- Recording.
- Processing.
- Unlocked.
- Close.
- Miss.
- Exiting.

Isi:

- Display target sangat besar untuk huruf/kata dan lebih kecil untuk kalimat.
- Petunjuk kecil opsional.
- Gambar opsional pada fase berikutnya.

Catatan:

- Display kata boleh dipisah suku kata seperti `BA CA`.
- Display kalimat memakai teks natural, misalnya `Saya baca buku.`
- Kartu tidak berubah ke item berikutnya sebelum status `Unlocked`.

### Baca button

Fungsi:

- Mulai rekam mic untuk transkripsi.

State:

- Ready.
- Listening.
- Processing.
- Disabled.
- Error.

Perilaku:

- Ready: tekan untuk mulai.
- Recording: visual aktif selama audio direkam.
- Processing: tombol nonaktif sebentar.
- Error: tampilkan feedback mic dan tetap di kartu yang sama.

### Feedback banner

Fungsi:

- Memberi respons setelah percobaan.

Jenis pesan:

- Terbuka: "Terbuka. Lanjut."
- Hampir: "Hampir. Ulangi sampai sama."
- Belum terbuka: "Coba baca lagi."
- Mic belum tersedia: "Mic game belum tersedia."

Catatan:

- Pesan pendek.
- Tidak memakai kata yang membuat anak merasa gagal.
- Status harus didukung ikon atau bentuk, bukan warna saja.

## 7. Visual Direction

### Karakter visual

- Cerah.
- Ramah anak.
- Hangat.
- Playful.
- Tidak seperti dashboard kantor.
- Tidak terlalu ramai.
- Lebih seperti permainan belajar daripada aplikasi administrasi.

### Palet awal

Gunakan palet seimbang, bukan satu hue dominan.

- Background utama: `#FFF7DA`
- Surface: `#FFFEF7`
- Text utama: `#263043`
- Text sekunder: `#667085`
- Aksen hijau benar: `#24A86F`
- Aksen kuning reward: `#FFD166`
- Aksen biru aksi: `#2F80ED`
- Aksen koral aksi utama: `#FF7A59`
- Aksen pink/purple reward: `#F05F9B`, `#7667E8`
- Error lembut: `#E85D5D`

### Tipografi

- Gunakan font rounded/sans-serif yang mudah dibaca dan terasa ramah anak.
- Target bacaan memakai ukuran sangat besar.
- UI label memakai ukuran sedang dan jelas.
- Hindari letter spacing negatif.
- Jangan memakai ukuran font yang bergantung langsung pada viewport width.

### Bentuk

- Radius kartu dan panel maksimal 8px kecuali kebutuhan khusus Three.js.
- Tombol memiliki area sentuh besar.
- Hindari terlalu banyak card bertumpuk.
- Gunakan bayangan sederhana seperti mainan untuk tombol dan kartu.

## 8. Interaksi 3D

### Kartu masuk

- Kartu bergerak lembut dari belakang atau sedikit bawah.
- Durasi 300-500 ms.
- Tidak membuat teks sulit dibaca.

### Status listening

- Kartu bisa memiliki outline atau pulse halus.
- Tombol mic menunjukkan status aktif.
- Hindari animasi terlalu cepat.

### Feedback terbuka

- Kartu sedikit membesar lalu kembali normal.
- Particle reward muncul 600-900 ms.
- Bintang bertambah di HUD.

### Feedback hampir

- Kartu memberi gerakan ringan, bukan getaran keras.
- Feedback mendorong anak mencoba lagi di kartu yang sama.

### Feedback salah

- Tidak memakai animasi yang terasa menghukum.
- Kartu tetap stabil dan tidak maju.
- Tombol coba lagi menjadi jelas.

## 9. Audio Interaction

### Groq speech-to-text

- Rekaman dimulai hanya setelah klik mic.
- Tampilkan status "Merekam" lalu "Mengecek suara".
- Durasi rekaman kalimat lebih panjang daripada huruf, suku kata, dan kata.
- Jika timeout, tawarkan coba lagi.

### Mic unavailable

- Tampilkan status mic game belum tersedia.
- Jangan tampilkan tombol pembuka manual pada mode anak.

### Sound effects

Opsional untuk MVP:

- Bunyi lembut saat benar.
- Bunyi lembut saat bintang bertambah.
- Toggle suara tersedia.

## 10. Aksesibilitas

- Target sentuh minimal 44 x 44 px.
- Fokus keyboard terlihat.
- Kontras teks memadai.
- Status benar, hampir benar, dan coba lagi memakai ikon atau label.
- Jangan bergantung pada suara saja.
- Jangan autoplay audio tanpa aksi pengguna.
- Gunakan teks sederhana.

## 11. Responsive Behavior

### Mobile

- Kontrol utama berada di bawah.
- Kartu 3D tetap dominan.
- HUD ringkas.
- Hindari teks panjang pada tombol.
- Gunakan satu kolom untuk pilih level dan mode.

### Tablet

- Kartu 3D lebih besar.
- Kontrol bawah tetap.
- Pilihan level bisa dua kolom.

### Desktop

- Canvas dapat mengambil area utama.
- HUD lebih lapang.
- Ringkasan dapat memakai layout dua kolom.

## 12. Empty, Loading, dan Error State

### Loading konten

Pesan:

- "Menyiapkan latihan..."

Perilaku:

- Tampilkan spinner sederhana.
- Jangan memulai scene sebelum canvas siap.

### Konten kosong

Pesan:

- "Materi level ini belum tersedia."

Perilaku:

- Beri tombol kembali pilih level.

### Speech unsupported

Pesan:

- "Browser ini belum mendukung cek suara otomatis."

Perilaku:

- Tampilkan pesan mic game belum tersedia.

### Permission denied

Pesan:

- "Mikrofon belum diizinkan."

Perilaku:

- Tampilkan instruksi izin mikrofon dan tombol kembali.

### Storage failed

Pesan:

- "Latihan tetap berjalan, tetapi progres belum bisa disimpan."

Perilaku:

- Jangan hentikan sesi.

## 13. Microcopy

Gunakan kalimat pendek.

Contoh:

- "Pilih level."
- "Mulai latihan."
- "Baca kartu."
- "Merekam..."
- "Mengecek suara..."
- "Terbuka."
- "Hampir. Ulangi sampai sama."
- "Belum terbuka. Coba lagi."
- "Kartu berikutnya masih terkunci."
- "Sesi selesai."

## 14. Design Acceptance Criteria

- Target bacaan terlihat jelas pada mobile dan desktop.
- Tombol `Baca Kartu` terlihat sebagai aksi utama.
- Tombol utama dapat ditekan mudah oleh anak.
- Tidak ada teks yang keluar dari tombol atau panel.
- HUD tidak menutupi kartu.
- Feedback terlihat dalam waktu kurang dari 1 detik setelah evaluasi.
- Aturan kartu terkunci dapat dipahami tanpa instruksi panjang.
- Scene 3D tidak kosong dan tetap ter-frame saat resize.

## 15. Catatan Asset

MVP dapat dimulai tanpa gambar ilustrasi. Jika gambar ditambahkan:

- Gunakan gambar yang jelas dan literal.
- Hindari gambar gelap atau terlalu dekoratif.
- Gambar harus membantu memahami kata.
- Asset dikompresi dalam format web seperti WebP.

Jika audio referensi ditambahkan:

- Format MP3 atau OGG.
- Durasi pendek.
- Nama file mengikuti `id` konten.
