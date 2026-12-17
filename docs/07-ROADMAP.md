# 07 — Roadmap

Kerjakan **berurutan**, satu fase per sesi Claude Code. Fase dianggap selesai jika semua
checklist tercentang dan `npm test` lulus. Commit git di akhir setiap fase.

## Fase 0 — Setup project
- [ ] Vite + TypeScript (vanilla), `strict: true`
- [ ] Vitest terpasang, `npm test` jalan
- [ ] Struktur folder sesuai `02-ARSITEKTUR.md` (file kosong/placeholder boleh)
- [ ] `index.html` dengan meta viewport, `lang="id"`, judul "Chord Transposer"
- [ ] `.gitignore`, `README` singkat cara menjalankan

## Fase 1 — Inti musik: nada, kunci, chord
- [ ] `notes.ts`: pitch class, tabel SHARP/FLAT, `noteToPc`, `pcToName`
- [ ] `keys.ts`: daftar 24 kunci, normalisasi, aturan kres/mol, hitung & normalisasi offset
- [ ] `chord.ts`: `parseChord`, `isChordToken`, `transposeChord`
- [ ] `quality.ts`: `analyzeQuality` (third, fifth, extensions, coreQuality)
- [ ] Test A, B, C, D di `06-TEST-CASES.md` lulus

## Fase 2 — Parser & transposer lagu
- [ ] `parser.ts`: deteksi format, klasifikasi token (chord/simbol/label/lainnya), deteksi baris chord
- [ ] Konversi format inline → pasangan baris chord + lirik
- [ ] `transposer.ts`: `transposeSong` + perataan kolom
- [ ] Test E dan F lulus
- [ ] `docs/contoh-lagu.txt` terbaca benar (cek manual lewat test snapshot)

## Fase 3 — UI dasar (tanpa simpan)
- [ ] Layar editor + tampilan lagu dengan tombol −½ / +½ dan dropdown kunci
- [ ] Info "Asli C → Sekarang D (+2)"
- [ ] Chord berwarna, monospace, tanpa wrap
- [ ] Router hash sederhana
- [ ] Dicoba di HP lewat `npm run dev -- --host`

## Fase 4 — Penyimpanan & perpustakaan
- [ ] `store.ts`: load/save dengan `try/catch`, skema berversi
- [ ] CRUD lagu, pencarian, urut terakhir dibuka
- [ ] Simpan `lastOffset` per lagu
- [ ] Draft editor otomatis
- [ ] Dialog konfirmasi hapus buatan sendiri

## Fase 5 — Data voicing
- [ ] `fretboard.ts`: nada dari fret
- [ ] `voicings.ts`: tabel `VOICINGS`, `COLOR_SUBS`, generator barre & power chord, lookup per pitch class
- [ ] `voicings.test.ts`: validasi nada semua bentuk tabel + semua hasil generator (12 root)
- [ ] Komponen diagram chord SVG

## Fase 6 — Mode Mudah
- [ ] `simplifier.ts`: tangga step 0–5, aturan pengaman, pemilihan kandidat, cache
- [ ] Test G lulus
- [ ] UI: pilihan level, chord pengganti + chord asli kecil, ketuk chord → bottom sheet diagram
- [ ] Simpan `lastEasyLevel` per lagu

## Fase 7 — Lencana kesulitan kunci
- [ ] `key-difficulty.ts` + test H lulus
- [ ] Lencana tampil di dropdown kunci, dihitung ulang hanya saat lagu/level berubah

## Fase 8 — Mode panggung
- [ ] Ketuk untuk sembunyikan/tampilkan kontrol
- [ ] Ukuran font A−/A+ dan Pas layar
- [ ] Wake Lock (+ minta ulang saat kembali ke tab)
- [ ] Auto-scroll dengan kecepatan diatur, berhenti saat disentuh
- [ ] Tema gelap/terang, layar pengaturan

## Fase 9 — Setlist
- [ ] CRUD setlist, tambah lagu, urutkan ↑↓
- [ ] Kunci & level per item setlist
- [ ] Mode panggung dalam setlist: ◀ ▶, swipe, posisi `2/8`

## Fase 10 — Export/import, PWA, deploy
- [ ] Export & import JSON (validasi + ringkasan + konfirmasi + gabung per id)
- [ ] PWA: manifest, ikon, service worker (offline setelah kunjungan pertama)
- [ ] Deploy ke hosting HTTPS (GitHub Pages / Netlify / Vercel)
- [ ] Wake Lock & "Tambahkan ke layar utama" dicoba di HP

## Fase 11 — Uji lapangan & perbaikan
- [ ] Masukkan 5–10 lagu nyata, coba semua kunci
- [ ] Catat chord yang terasa sulit / salah → perbaiki data voicing atau aturan
- [ ] Uji di cahaya redup, satu tangan, sambil memegang gitar
