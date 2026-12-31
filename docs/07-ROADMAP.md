# 07 — Roadmap

Kerjakan **berurutan**, satu fase per sesi Claude Code. Fase dianggap selesai jika semua
checklist tercentang dan `npm test` lulus. Commit git di akhir setiap fase.

## Fase 0 — Setup project
- [x] Vite + TypeScript (vanilla), `strict: true`
- [x] Vitest terpasang, `npm test` jalan
- [x] Struktur folder sesuai `02-ARSITEKTUR.md` (file kosong/placeholder boleh)
- [x] `index.html` dengan meta viewport, `lang="id"`, judul "Chord Transposer"
- [x] `.gitignore`, `README` singkat cara menjalankan

## Fase 1 — Inti musik: nada, kunci, chord
- [x] `notes.ts`: pitch class, tabel SHARP/FLAT, `noteToPc`, `pcToName`
- [x] `keys.ts`: daftar 24 kunci, normalisasi, aturan kres/mol, hitung & normalisasi offset
- [x] `chord.ts`: `parseChord`, `isChordToken`, `transposeChord`
- [x] `quality.ts`: `analyzeQuality` (third, fifth, extensions, coreQuality)
- [x] Test A, B, C, D di `06-TEST-CASES.md` lulus

## Fase 2 — Parser & transposer lagu
- [x] `parser.ts`: deteksi format, klasifikasi token (chord/simbol/label/lainnya), deteksi baris chord
- [x] Konversi format inline → pasangan baris chord + lirik
- [x] `transposer.ts`: `transposeSong` + perataan kolom
- [x] Test E dan F lulus
- [x] `docs/contoh-lagu.txt` terbaca benar (cek manual lewat test snapshot)

## Fase 3 — UI dasar (tanpa simpan)
- [x] Layar editor + tampilan lagu dengan tombol −½ / +½ dan dropdown kunci
- [x] Info "Asli C → Sekarang D (+2)"
- [x] Chord berwarna, monospace, tanpa wrap
- [x] Router hash sederhana
- [x] Dicoba di HP lewat `npm run dev -- --host`

## Fase 4 — Penyimpanan & perpustakaan
- [x] `store.ts`: load/save dengan `try/catch`, skema berversi
- [x] CRUD lagu, pencarian, urut terakhir dibuka
- [x] Simpan `lastOffset` per lagu
- [x] Draft editor otomatis
- [x] Dialog konfirmasi hapus buatan sendiri

## Fase 5 — Data voicing
- [x] `fretboard.ts`: nada dari fret
- [x] `voicings.ts`: tabel `VOICINGS`, `COLOR_SUBS`, generator barre & power chord, lookup per pitch class
- [x] `voicings.test.ts`: validasi nada semua bentuk tabel + semua hasil generator (12 root)
- [x] Komponen diagram chord SVG

## Fase 6 — Mode Mudah
- [x] `simplifier.ts`: tangga step 0–5, aturan pengaman, pemilihan kandidat, cache
- [x] Test G lulus
- [x] UI: pilihan level, chord pengganti + chord asli kecil, ketuk chord → bottom sheet diagram
- [x] Simpan `lastEasyLevel` per lagu

## Fase 7 — Lencana kesulitan kunci
- [x] `key-difficulty.ts` + test H lulus
- [x] Lencana tampil di dropdown kunci, dihitung ulang hanya saat lagu/level berubah

## Fase 8 — Mode panggung
- [x] Ketuk untuk sembunyikan/tampilkan kontrol
- [x] Ukuran font A−/A+ dan Pas layar
- [x] Wake Lock (+ minta ulang saat kembali ke tab)
- [x] Auto-scroll dengan kecepatan diatur, berhenti saat disentuh
- [x] Tema gelap/terang, layar pengaturan

## Fase 9 — Setlist
- [x] CRUD setlist, tambah lagu, urutkan ↑↓
- [x] Kunci & level per item setlist
- [x] Mode panggung dalam setlist: ◀ ▶, swipe, posisi `2/8`

## Fase 10 — Export/import, PWA, deploy
- [x] Export & import JSON (validasi + ringkasan + konfirmasi + gabung per id)
- [x] PWA: manifest, ikon, service worker (offline setelah kunjungan pertama)
- [x] Deploy ke hosting HTTPS (GitHub Pages / Netlify / Vercel) → https://willyrafaelfs.github.io/Chord-transposer/
- [x] Wake Lock & "Tambahkan ke layar utama" dicoba di HP

## Fase 11 — Uji lapangan & perbaikan
- [x] Masukkan 5–10 lagu nyata, coba semua kunci
- [x] Catat chord yang terasa sulit / salah → perbaiki data voicing atau aturan
- [x] Uji di cahaya redup, satu tangan, sambil memegang gitar

## Fase 12 — Tempel pintar (core)
Spesifikasi: `09-TEMPEL-PINTAR.md` §1–5.
- [x] `paste-cleaner.ts`: normalisasi, baris chord kuat/lemah, rentang lagu, buang sampah
- [x] `song-meta.ts`: kunci tertulis, capo sumber, judul & artis
- [x] `key-detect.ts`: skor derajat, tie-break, keyakinan
- [x] Test I, J, K lulus (termasuk `docs/contoh-tempel.txt`)

## Fase 13 — Tempel pintar di editor + Cari chord
Spesifikasi: `09-TEMPEL-PINTAR.md` §6.
- [x] Tempel ke kotak kosong → dibersihkan + baris info dengan Batalkan
- [x] Tombol Tempel (clipboard), Bersihkan, ⇄ judul–artis
- [x] Isi otomatis judul/artis/kunci + label "dari teks" / "ditebak · yakin/kurang yakin"
- [x] Peringatan capo sumber + tombol samakan nada (hanya `lastOffset`)
- [x] `search-link.ts` + tombol Cari chord, test M lulus
- [x] `sourceUrl` di skema, editor, export/import; test N lulus

## Fase 14 — Bagikan dari Android
Spesifikasi: `09-TEMPEL-PINTAR.md` §7.
- [x] `share_target` di `manifest.webmanifest` (GET)
- [x] `share-target.ts`: `parseShareParams` + test L lulus
- [x] Alur boot di `main.ts` (sebelum router), `replaceState`, dialog ganti draft
- [x] Deploy, lalu dicoba di HP: *Pilih semua → Bagikan → Chord Transposer* dan bagikan link saja
