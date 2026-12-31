# CLAUDE.md — Chord Transposer (aplikasi web chord gitar)

File ini dibaca otomatis oleh Claude Code. Isinya ringkasan project dan aturan kerja.
Detail lengkap ada di folder `docs/`. **Baca dokumen yang relevan sebelum mengubah kode.**

## Ringkasan project

Aplikasi web (mobile-first, dipakai di HP) untuk gitaris yang mengiringi penyanyi di acara.
Pengguna memasukkan lirik + chord dalam satu kunci (misal C). Saat penyanyi minta nada
dinaikkan/diturunkan, pengguna tinggal pilih kunci baru dan semua chord langsung berubah.
Ada **Mode Mudah** yang mengganti chord sulit (barre, slash chord) dengan chord yang lebih
mudah tapi tetap masuk dengan lagunya. **Pengguna main TANPA capo** — jangan pernah
menyarankan atau membangun fitur capo.

## Stack

- Vite + TypeScript (vanilla, tanpa framework UI)
- Vitest untuk unit test
- Penyimpanan: `localStorage` (satu key berversi), nanti PWA untuk offline
- Tanpa backend

## Perintah

```bash
npm install
npm run dev          # server lokal
npm run dev -- --host  # buka dari HP di jaringan Wi-Fi yang sama
npm test             # jalankan semua test (vitest run)
npm run build        # build produksi ke dist/
```

## Peta dokumen

| Dokumen | Isi |
|---|---|
| `docs/01-PRD.md` | Kebutuhan produk, fitur, kriteria selesai |
| `docs/02-ARSITEKTUR.md` | Struktur folder, modul, tipe data, alur data |
| `docs/03-ATURAN-MUSIK.md` | Spesifikasi transpose, deteksi chord, Mode Mudah — **sumber kebenaran logika musik** |
| `docs/04-DATA-VOICING.md` | Tabel bentuk chord gitar + level kesulitan + generator barre |
| `docs/05-UI-UX.md` | Layar, layout HP, interaksi |
| `docs/06-TEST-CASES.md` | Kasus uji dengan hasil yang diharapkan |
| `docs/07-ROADMAP.md` | Fase pengerjaan + checklist |
| `docs/08-DEPLOY.md` | Deploy HTTPS (GitHub Pages / Netlify), pindah data, pasang di HP |
| `docs/09-TEMPEL-PINTAR.md` | Tempel pintar, tebak kunci, tombol Cari chord, Bagikan dari Android |
| `docs/contoh-lagu.txt` | Lagu contoh untuk uji manual |
| `docs/contoh-tempel.txt` | Contoh halaman situs chord yang berantakan (uji tempel pintar) |

## Aturan kerja (WAJIB)

1. **Logika musik dipisah dari UI.** Semua yang ada di `src/core/` adalah fungsi murni:
   tidak menyentuh DOM, tidak membaca `localStorage`, tidak punya state global.
2. **Test dulu untuk `src/core/`.** Setiap fungsi core punya test di `tests/`. Kasus di
   `docs/06-TEST-CASES.md` harus semuanya lulus. Jalankan `npm test` sebelum bilang selesai.
3. **Jangan pernah menyimpan teks hasil transpose.** Yang disimpan selalu teks asli +
   `offset` + `easyLevel`. Transpose dihitung saat ditampilkan.
4. **Ikuti `docs/03-ATURAN-MUSIK.md` persis.** Kalau menemukan kasus yang tidak tercakup
   atau spesifikasinya terasa salah, berhenti dan tanyakan — jangan mengarang aturan musik.
5. **Data voicing harus lolos test validasi nada** (lihat `docs/04-DATA-VOICING.md`).
   Jangan menambah bentuk chord tanpa test itu lulus.
6. **Mobile-first.** Uji tampilan di lebar 360px. Target sentuh minimal 48px.
   Baris chord/lirik tidak boleh di-wrap (merusak posisi chord).
7. **Teks dari pengguna dirender dengan `textContent`**, bukan `innerHTML`.
8. Kerjakan **satu fase roadmap per sesi**. Di akhir fase: test lulus, centang checklist di
   `docs/07-ROADMAP.md`, lalu ringkas apa yang berubah.
9. Bahasa UI: **Bahasa Indonesia**. Nama variabel/fungsi/file: **Bahasa Inggris**.

## Konvensi kode

- TypeScript `strict: true`. Hindari `any`.
- Nama file `kebab-case.ts`, fungsi `camelCase`, tipe `PascalCase`.
- Fungsi kecil, satu tanggung jawab. Export bernama (bukan default export).
- Tidak menambah dependency tanpa alasan jelas; sebutkan alasannya kalau menambah.
