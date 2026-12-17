# Chord Transposer — paket dokumen perancangan

Aplikasi web (dipakai di HP) untuk mengganti kunci lagu gitar secara instan saat mengiringi
penyanyi, dengan **Mode Mudah** yang mengganti chord sulit dengan chord yang lebih mudah
tapi tetap masuk dengan lagunya. Dimainkan **tanpa capo**.

## Menjalankan

Butuh Node.js (versi LTS terbaru).

```bash
npm install            # pasang dependency
npm run dev            # server lokal di http://localhost:5173
npm run dev -- --host  # buka dari HP di jaringan Wi-Fi yang sama
npm test               # jalankan semua test sekali (Vitest)
npm run test:watch     # test ulang otomatis saat file berubah
npm run build          # build produksi ke dist/
npm run preview        # coba hasil build secara lokal
```

## Isi paket

| File | Untuk apa |
|---|---|
| `CLAUDE.md` | Dibaca otomatis oleh Claude Code: ringkasan project + aturan kerja |
| `PROMPTS.md` | Prompt siap salin untuk tiap fase pengerjaan |
| `docs/01-PRD.md` | Apa yang dibangun & kriteria selesai |
| `docs/02-ARSITEKTUR.md` | Struktur folder, modul, tipe data |
| `docs/03-ATURAN-MUSIK.md` | Aturan transpose, deteksi chord, Mode Mudah |
| `docs/04-DATA-VOICING.md` | Bentuk chord gitar + level kesulitan |
| `docs/05-UI-UX.md` | Layar & interaksi di HP |
| `docs/06-TEST-CASES.md` | Kasus uji dengan hasil yang diharapkan |
| `docs/07-ROADMAP.md` | Urutan fase + checklist |
| `docs/contoh-lagu.txt` | Lagu contoh (lirik karangan sendiri) untuk uji |

## Mulai

1. Taruh semua file ini di root folder project kosong, buka di VS Code.
2. `git init` dan commit awal.
3. Buka Claude Code, jalankan **Prompt 0** dari `PROMPTS.md`.
4. Lanjut satu fase per sesi, commit setiap fase selesai.

Bentuk chord di `04-DATA-VOICING.md` dan hasil di `06-TEST-CASES.md` sudah diperiksa
dengan script. Tetap coba bentuk-bentuk mini di gitarmu sendiri; ganti levelnya kalau
menurutmu lebih mudah atau lebih sulit.
