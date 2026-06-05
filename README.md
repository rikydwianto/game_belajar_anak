# Belajar Baca 3D

Aplikasi web belajar baca berbasis Three.js dan JavaScript biasa. MVP awal memakai server lokal Node.js di port `5959` dan penyimpanan file-based di folder `cache/`, tanpa database.

Mic game memakai Groq Speech-to-Text dari server lokal. Simpan API key di `.env`:

```text
API_GROQ=...
```

Opsional:

```text
GROQ_TRANSCRIPTION_MODEL=whisper-large-v3-turbo
```

## Jalankan

```bash
npm install
npm run dev
```

Buka:

```text
http://localhost:5959
```

## Struktur Awal

- `server/server.js`: server lokal, static file, endpoint cache, dan endpoint Groq transcription.
- `src/`: frontend JavaScript modules.
- `data/`: level dan konten lokal.
- `styles/`: CSS aplikasi.
- `cache/`: progres lokal berbasis file.
- `docs/`: PRD, arsitektur, desain, dan rencana implementasi.
