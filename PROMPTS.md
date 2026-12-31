# Prompt untuk Claude Code

Salin prompt satu per satu, **berurutan**, satu fase per sesi.

## Cara pakai

1. Buat folder project kosong, misalnya `chord-transposer/`, lalu buka di VS Code.
2. Taruh `CLAUDE.md`, `PROMPTS.md`, dan folder `docs/` dari paket ini ke root folder itu.
3. `git init` lalu commit awal (supaya setiap perubahan AI bisa kamu lihat & batalkan).
4. Buka panel Claude Code dan jalankan **Prompt 0**.
5. Untuk fase yang besar, pakai **mode Plan** dulu supaya Claude Code menyusun rencana
   sebelum menulis kode. Baca rencananya, setujui, baru biarkan dia mengerjakan.
6. Selesai satu fase: cek hasilnya, jalankan `npm test`, commit, lalu ketik `/clear`
   sebelum lanjut ke prompt berikutnya (konteks bersih = hasil lebih rapi).

---

## Prompt 0 — Setup project

```
Baca CLAUDE.md dan semua file di folder docs/ untuk memahami project ini.
Lalu kerjakan Fase 0 di docs/07-ROADMAP.md:
- Inisialisasi project Vite + TypeScript vanilla di folder ini (jangan hapus CLAUDE.md, PROMPTS.md, docs/).
- Pasang Vitest dan buat script "test" (vitest run) dan "test:watch".
- Buat struktur folder sesuai docs/02-ARSITEKTUR.md. File yang belum dikerjakan cukup berisi komentar TODO.
- index.html: lang="id", meta viewport, judul "Chord Transposer".
- Buat satu test contoh supaya `npm test` lulus.
Setelah selesai, jalankan npm test, centang checklist Fase 0 di docs/07-ROADMAP.md,
dan beri ringkasan singkat file apa saja yang dibuat.
```

## Prompt 1 — Inti musik

```
Kerjakan Fase 1 di docs/07-ROADMAP.md.
Ikuti docs/03-ATURAN-MUSIK.md bagian 1–4 dan 7.1 dengan persis.
Tulis test dulu dari bagian A, B, C, dan D di docs/06-TEST-CASES.md, lalu implementasikan
src/core/notes.ts, keys.ts, chord.ts, dan quality.ts sampai semua test lulus.
Semua fungsi di src/core harus murni (tanpa DOM, tanpa localStorage).
Kalau ada kasus yang tidak dijelaskan dokumen, berhenti dan tanya saya.
Akhiri dengan npm test, centang checklist, dan ringkasan.
```

## Prompt 2 — Parser & transposer

```
Kerjakan Fase 2 di docs/07-ROADMAP.md.
Ikuti docs/03-ATURAN-MUSIK.md bagian 5 dan 6.
Tulis test dari bagian E dan F di docs/06-TEST-CASES.md (bandingkan string persis, termasuk spasi),
lalu implementasikan src/core/parser.ts dan src/core/transposer.ts.
Tambahkan juga test yang membaca docs/contoh-lagu.txt dan memastikan:
- baris "Judul: ...", "Kunci asli: ...", "Verse 1:", "Reff:" terbaca sebagai lirik
- semua baris chord terdeteksi
- transpose +2 ke D menghasilkan G/B → A/C# dan C/E → D/F#
Akhiri dengan npm test, centang checklist, dan ringkasan.
```

## Prompt 3 — UI dasar

```
Kerjakan Fase 3 di docs/07-ROADMAP.md, mengikuti docs/05-UI-UX.md bagian "Editor" dan
"Tampilan lagu" (belum perlu Mode Mudah, auto-scroll, wake lock, atau penyimpanan).
- Mobile-first, lebar acuan 360px, tema gelap dari docs/05-UI-UX.md.
- Kontrol transpose (−½, dropdown kunci, +½) di bagian bawah layar, target sentuh minimal 48px.
- Lagu dirender monospace, white-space: pre, chord tebal & berwarna.
- Router hash sederhana di src/ui/router.ts.
- Render teks pengguna pakai textContent, bukan innerHTML.
Untuk sementara, isi editor dengan docs/contoh-lagu.txt sebagai contoh supaya mudah dicoba.
Beri tahu saya cara membukanya dari HP di jaringan Wi-Fi yang sama.
```

## Prompt 4 — Penyimpanan & perpustakaan

```
Kerjakan Fase 4 di docs/07-ROADMAP.md.
Ikuti bagian "Data tersimpan (store)" di docs/02-ARSITEKTUR.md dan layar "Perpustakaan" di docs/05-UI-UX.md.
- Semua akses localStorage hanya di src/store/, dibungkus try/catch.
- Simpan teks asli saja; offset terakhir disimpan di lastOffset.
- Editor punya draft otomatis supaya isian tidak hilang.
- Hapus lagu pakai dialog konfirmasi buatan sendiri (bukan confirm()).
Tulis test untuk store (pakai localStorage tiruan) lalu implementasikan.
Akhiri dengan npm test, centang checklist, dan ringkasan.
```

## Prompt 5 — Data voicing

```
Kerjakan Fase 5 di docs/07-ROADMAP.md, ikuti docs/04-DATA-VOICING.md dengan persis.
- Masukkan semua bentuk dari tabel ke src/core/voicings.ts (jangan menambah atau mengubah bentuk).
- Implementasikan generator barre (bentuk E & A) dan power chord.
- Lookup voicing berdasarkan pitch class root + kualitas + pitch class bass, bukan ejaan.
- Tulis tests/voicings.test.ts yang memvalidasi nada SETIAP bentuk di tabel dan SETIAP hasil
  generator untuk 12 root, sesuai bagian "Test validasi nada".
- Buat komponen diagram chord SVG di src/ui/components/ sesuai docs/05-UI-UX.md.
Kalau ada bentuk yang gagal validasi, laporkan ke saya, jangan diperbaiki diam-diam.
```

## Prompt 6 — Mode Mudah

```
Kerjakan Fase 6 di docs/07-ROADMAP.md.
Ikuti docs/03-ATURAN-MUSIK.md bagian 7.2–7.4 dengan persis (saya main TANPA capo).
- Tulis test dari bagian G di docs/06-TEST-CASES.md termasuk tabel aturan pengaman, lalu
  implementasikan src/core/simplifier.ts (dengan cache per teks chord).
- UI: pilihan level Asli / Sederhana / Paling mudah di kontrol bawah; chord pengganti tampil
  besar dan chord hasil transpose aslinya kecil (bisa dimatikan); perataan kolom tetap benar.
- Ketuk sebuah chord → bottom sheet dengan diagram chord yang dimainkan dan chord aslinya.
- Simpan lastEasyLevel per lagu.
Pakai mode Plan dulu dan tunjukkan rencananya ke saya sebelum menulis kode.
```

## Prompt 7 — Lencana kesulitan kunci

```
Kerjakan Fase 7 di docs/07-ROADMAP.md, ikuti docs/03-ATURAN-MUSIK.md bagian 7.5.
Tulis test bagian H di docs/06-TEST-CASES.md, implementasikan src/core/key-difficulty.ts,
lalu tampilkan lencana ● / ●● / ●●● di dropdown kunci (kunci asli ditandai "(asli)").
Hitung ulang hanya saat isi lagu atau level Mode Mudah berubah.
```

## Prompt 8 — Mode panggung

```
Kerjakan Fase 8 di docs/07-ROADMAP.md, ikuti bagian "Tampilan lagu / Mode panggung" dan
"Pengaturan" di docs/05-UI-UX.md:
- Ketuk area lagu untuk sembunyikan/tampilkan kontrol.
- A−/A+ dan "Pas layar" (baris tidak pernah di-wrap).
- Screen Wake Lock di src/ui/platform/wake-lock.ts, minta ulang saat tab kembali terlihat,
  dan tampilkan indikator kecil kalau tidak didukung.
- Auto-scroll di src/ui/platform/auto-scroll.ts pakai requestAnimationFrame, berhenti saat disentuh.
- Layar pengaturan dan tema gelap/terang.
```

## Prompt 9 — Setlist

```
Kerjakan Fase 9 di docs/07-ROADMAP.md, ikuti bagian "Setlist" di docs/05-UI-UX.md.
Kunci dan level Mode Mudah di dalam setlist disimpan ke item setlist, bukan ke lagu.
Di mode panggung dalam setlist: tampilkan posisi (mis. 2/8), tombol ◀ ▶, dan swipe kiri/kanan.
Tulis test untuk logika setlist di store, lalu implementasikan.
```

## Prompt 10 — Export/import, PWA, deploy

```
Kerjakan Fase 10 di docs/07-ROADMAP.md:
- Export semua data ke file JSON dan import dari file JSON (validasi, tampilkan ringkasan,
  minta konfirmasi, gabungkan berdasarkan id, jangan menghapus data yang sudah ada).
- Jadikan PWA yang bisa dipasang dan jalan offline (manifest, ikon, service worker).
  Kalau perlu dependency seperti vite-plugin-pwa, jelaskan alasannya dulu.
- Jelaskan langkah deploy ke GitHub Pages atau Netlify (HTTPS) secara bertahap untuk saya.
```

## Prompt 11 — Review menyeluruh

```
Lakukan review menyeluruh project ini terhadap docs/01-PRD.md dan docs/07-ROADMAP.md:
1. Daftar fitur yang belum ada atau belum sesuai.
2. Cari bug di perataan kolom, deteksi baris chord, dan Mode Mudah — tambahkan test untuk tiap bug yang ditemukan.
3. Cek tampilan di lebar 360px: ada yang meluber, tombol terlalu kecil, atau teks terlalu kecil?
Laporkan dulu temuanmu sebagai daftar, jangan langsung mengubah kode.
```

## Prompt 12 — Tempel pintar (core)

```
Baca docs/09-TEMPEL-PINTAR.md bagian 1–5, lalu kerjakan Fase 12 di docs/07-ROADMAP.md.
Tulis test dulu dari bagian I, J, dan K di docs/06-TEST-CASES.md (termasuk test yang membaca
docs/contoh-tempel.txt dan versi \r\n-nya), lalu implementasikan src/core/paste-cleaner.ts,
src/core/song-meta.ts, dan src/core/key-detect.ts sampai semua test lulus.
Pakai deteksi baris chord dan analyzeQuality yang sudah ada; jangan membuat aturan deteksi chord baru.
Spasi di dalam baris lagu tidak boleh berubah. Kalau ada kasus yang tidak tercakup, berhenti dan tanya saya.
Akhiri dengan npm test, centang checklist, dan ringkasan.
```

## Prompt 13 — Tempel pintar di editor + Cari chord

```
Kerjakan Fase 13 di docs/07-ROADMAP.md, ikuti docs/09-TEMPEL-PINTAR.md bagian 6.
- Tempel ke kotak lagu yang kosong → bersihkan otomatis + baris info dengan tombol Batalkan.
- Tombol Tempel (clipboard), Bersihkan, Cari chord (link ke Google), dan ⇄ untuk menukar judul–artis.
- Isi otomatis judul/artis/kunci hanya untuk field yang masih kosong / belum diubah pengguna,
  dengan label asal kuncinya.
- Peringatan capo sumber dengan tombol yang hanya mengisi lastOffset (teks lagu tidak diubah).
- Tambahkan sourceUrl opsional ke skema (versi tetap 1) sampai ke export/import.
Tulis test M dan N dulu. Pakai mode Plan dan tunjukkan rencananya sebelum menulis kode.
Cek tampilan di lebar 360px: tombol baru tidak boleh membuat layout meluber.
```

## Prompt 14 — Bagikan dari Android

```
Kerjakan Fase 14 di docs/07-ROADMAP.md, ikuti docs/09-TEMPEL-PINTAR.md bagian 7.
- Tambahkan share_target (method GET) ke public/manifest.webmanifest.
- Tulis test L dulu, lalu implementasikan src/ui/platform/share-target.ts.
- Baca query share di main.ts sebelum startRouter, hapus dengan history.replaceState, buka #/song/new.
- Kalau ada draft lagu baru yang belum disimpan, tanya dulu lewat dialog buatan sendiri.
Pastikan service worker tetap menyajikan index.html untuk URL dengan query string (tambahkan test kalau belum ada).
Setelah selesai, jelaskan cara mencobanya di HP Android setelah deploy.
```

---

## Prompt bantuan (pakai kapan saja)

**Melaporkan bug:**
```
Ada bug: [jelaskan apa yang terjadi].
Langkah: [1. buka lagu X, 2. tekan +½ dua kali, ...]
Yang diharapkan: [...]
Tulis dulu test yang gagal karena bug ini, lalu perbaiki sampai test lulus.
```

**Chord terbaca salah:**
```
Baris ini salah terdeteksi:
"[tempel barisnya di sini]"
Seharusnya [baris chord / lirik]. Cek aturan di docs/03-ATURAN-MUSIK.md bagian 5.
Tambahkan baris ini ke test parser, lalu perbaiki.
```

**Menambah bentuk chord:**
```
Tambahkan bentuk chord ini ke VOICINGS dan ke tabel di docs/04-DATA-VOICING.md:
[nama chord] = [bentuk, mis. x02210], level [1/2/3], kind [full/mini].
Pastikan lolos test validasi nada. Kalau gagal, beri tahu saya nada mana yang salah.
```

**Menambah substitusi warna:**
```
Tambahkan ke COLOR_SUBS: [chord] → [pengganti]. Pastikan lolos aturan pengaman
(root, third, fifth sama) dan update tabel di docs/04-DATA-VOICING.md.
```
