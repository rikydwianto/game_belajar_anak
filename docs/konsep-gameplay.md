# Konsep Gameplay

Tanggal: 2026-06-04
Produk: Aplikasi Belajar Baca 3D
Status: Sumber kebenaran konsep MVP

## 1. Nama Konsep

**Petualangan Kartu Baca**

Anak bermain membuka rangkaian kartu/gerbang baca. Setiap kartu menampilkan satu target bacaan seperti `BA`, `BI`, `BA CA`, atau `BU KU`. Anak harus membaca target itu lewat mic. Jika hasil suara cocok, kartu terbuka dan anak maju. Jika belum cocok, kartu tetap terkunci dan anak mencoba lagi.

## 2. Kalimat Produk

Game belajar baca 3D tempat anak membuka kartu dengan suara: pilih level, lihat tulisan, tekan tombol baca, baca lewat mic, lalu kartu berikutnya terbuka hanya jika bacaan cocok.

## 3. Bukan Ini

- Bukan aplikasi flashcard bebas lanjut.
- Bukan kuis pilihan ganda.
- Bukan aplikasi rekam suara untuk dinilai manual.
- Bukan penilaian fonetik profesional.
- Bukan aplikasi yang membiarkan anak lanjut walau bacaan belum cocok.

## 4. Fantasi Permainan

Anak sedang menjalani misi kecil. Di depan anak ada kartu 3D yang terkunci. Tulisan di kartu adalah mantra baca. Anak menekan mic dan membaca mantra itu. Jika suaranya cocok, kartu terbuka, bintang bertambah, dan tantangan berikutnya muncul.

Contoh:

```text
Kartu tampil: BA CA
Anak membaca: "baca"
Groq mendengar: "baca"
Hasil: cocok
Kartu: terbuka
Lanjut: kartu berikutnya
```

Jika belum cocok:

```text
Kartu tampil: BA CA
Anak membaca: "bola"
Groq mendengar: "bola"
Hasil: belum cocok
Kartu: tetap terkunci
Lanjut: tidak
```

## 5. Core Loop

1. Anak melihat kartu baca.
2. Anak menekan tombol baca.
3. Browser merekam suara pendek.
4. Server lokal mengirim audio ke Groq Whisper.
5. Groq mengembalikan transcript.
6. Aplikasi mencocokkan transcript dengan target.
7. Jika cocok, kartu terbuka dan anak maju.
8. Jika belum cocok, kartu tetap terkunci dan anak mencoba lagi.

## 6. Aturan Lanjut

Aturan ini wajib dan tidak boleh dilanggar pada mode anak:

- `exact`: kartu terbuka, skor bertambah, lanjut ke kartu berikutnya.
- `close`: kartu tetap terkunci, tidak ada skor, anak mencoba lagi.
- `miss`: kartu tetap terkunci, tidak ada skor, anak mencoba lagi.
- Tidak ada tombol manual "benar" untuk membuka kartu.

`close` hanya feedback ramah, bukan izin lanjut.

## 7. Peran Groq

Groq bukan pengambil keputusan game. Groq hanya mengubah audio menjadi teks.

Alur keputusan:

```text
Audio anak
  -> Groq Whisper
  -> transcript
  -> normalize text
  -> match target/aliases
  -> exact/close/miss
  -> game membuka atau mengunci kartu
```

Model default:

```text
whisper-large-v3-turbo
```

Env:

```text
API_GROQ=...
GROQ_TRANSCRIPTION_MODEL=whisper-large-v3-turbo
```

## 7.1 Catatan TTS

Mode anak tidak menampilkan TTS. Aplikasi ini berfokus pada belajar membaca tulisan, bukan meniru suara contoh. Jika TTS dibutuhkan suatu saat nanti, posisinya hanya sebagai fitur pendamping terpisah, bukan bagian dari layar latihan anak.

## 8. Format Bacaan

Kartu boleh menampilkan kata dalam bentuk suku kata terpisah agar anak belajar pola baca.

Contoh:

| Display | Label | Alias |
| --- | --- | --- |
| `BA` | `ba` | `ba` |
| `BI` | `bi` | `bi` |
| `BA CA` | `baca` | `baca`, `ba ca` |
| `BU KU` | `buku` | `buku`, `bu ku` |
| `BO LA` | `bola` | `bola`, `bo la` |
| `Saya baca buku.` | `saya baca buku` | `saya baca buku` |

`display` adalah yang dilihat anak. `label` dan `aliases` adalah jawaban yang diterima sistem.

## 9. Level

### Level 1: Bunyi Huruf

Target:

- Anak mengenal huruf dan bunyi dasar.
- Kartu boleh menerima bunyi huruf atau kata contoh yang terlihat.

Contoh kartu:

- `A` dengan contoh `ayam`, menerima `a` atau `ayam`.
- `B` dengan contoh `bola`, menerima `b`, `be`, atau `bola`.
- `C` dengan contoh `cicak`, menerima `c`, `ce`, atau `cicak`.
- `D` dengan contoh `dadu`, menerima `d`, `de`, atau `dadu`.

Catatan:

- Level ini rawan salah transkripsi karena target terlalu pendek.
- Karena itu, MVP menerima kata contoh pada kartu huruf agar anak tidak gagal saat membaca kata yang terlihat.
- Gameplay paling stabil tetap dimulai dari suku kata.

### Level 2: Suku Kata dan Kata Pendek

Target:

- Anak membaca suku kata dan kata 2 suku kata.

Contoh kartu:

- `BA`
- `BI`
- `BU`
- `BA CA`
- `BU KU`
- `BO LA`

Ini level utama untuk MVP.

### Level 3: Kata Lebih Panjang

Target:

- Anak membaca kata 3+ suku kata.

Contoh kartu:

- `SE KO LAH`
- `KE RE TA`
- `BEN DE RA`
- `BE LA JAR`

### Level 4: Kalimat Pendek

Target:

- Anak membaca satu kalimat pendek.
- Kalimat tampil dalam bentuk natural seperti `Saya baca buku.`
- Durasi rekaman lebih panjang daripada kartu huruf atau kata.

Contoh kartu:

- `Saya baca buku.`
- `Ibu makan nasi.`
- `Rina pergi ke sekolah.`

## 10. Mode MVP

### Misi Baca

Mode utama. Anak membuka kartu satu per satu tanpa timer.

Tujuan:

- Fokus belajar.
- Cocok untuk anak yang baru mulai.

### Kejar Bintang

Mode game. Aturannya sama, tetapi reward lebih terasa.

Tujuan:

- Memberi motivasi untuk mengulang.
- Cocok untuk anak yang sudah memahami alur.

Catatan:

- Mode ini tetap tidak boleh memberi tombol skip/manual.
- Timer bisa ditambahkan setelah MVP, bukan wajib.

## 11. Skor dan Reward

MVP:

- Kartu terbuka: `+10`.
- Hampir: `0`, tetap dicatat.
- Belum cocok: `0`, tetap dicatat.
- Bintang dihitung dari jumlah kartu terbuka dibanding total kartu.

Fase lanjut:

- Bonus first try.
- Combo jika beberapa kartu terbuka berurutan.
- Badge untuk menyelesaikan level.

## 12. Feedback

Feedback harus pendek dan tidak terasa menghukum.

| Status | Pesan | Efek |
| --- | --- | --- |
| Terbuka | `Terbuka.` | Reward, lanjut |
| Hampir | `Hampir. Ulangi sampai sama.` | Tetap di kartu |
| Belum cocok | `Belum terbuka. Coba lagi.` | Tetap di kartu |
| Mic error | `Mic belum siap.` | Tetap di kartu |

## 13. Error State

### API Groq belum tersedia

Tampilkan:

```text
Mic game belum siap di server lokal.
```

Tidak boleh lanjut otomatis.

### Izin mic ditolak

Tampilkan:

```text
Mikrofon belum diizinkan.
```

Tidak boleh lanjut otomatis.

### Transcript kosong

Tampilkan:

```text
Belum terdengar. Coba lagi.
```

Tidak boleh lanjut otomatis.

## 14. Sesi MVP

Sesi default:

- Level 1: 6 kartu.
- Level 2: 8 kartu.
- Level 3: 8 kartu.
- Level 4: 6 kartu.

Sesi selesai hanya jika semua kartu terbuka.

Jika anak berhenti di tengah sesi:

- MVP boleh kembali ke pemilihan mode.
- Riwayat lengkap hanya disimpan setelah sesi selesai.

## 15. Prinsip UI

- Kartu 3D adalah pusat layar.
- Ada satu aksi utama yang jelas: `Baca Kartu`.
- Tidak ada tombol next.
- Tidak ada tombol benar manual.
- Tidak ada tombol TTS contoh pada mode anak.
- Progress harus terlihat sebagai kartu terbuka, bukan halaman materi.
- Anak harus paham bahwa kartu belum terbuka karena bacaan belum cocok.

## 16. Definisi MVP Benar

MVP benar jika anak bisa:

1. Pilih level.
2. Mulai misi baca.
3. Lihat kartu `BA CA`.
4. Tekan `Baca Kartu`.
5. Baca "baca".
6. Kartu terbuka jika transcript cocok.
7. Tetap di kartu jika transcript belum cocok.
8. Selesaikan semua kartu dan melihat ringkasan.
