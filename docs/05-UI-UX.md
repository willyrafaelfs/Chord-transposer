# 05 — UI / UX

## Prinsip

1. **HP portrait dulu** (lebar acuan 360–430px). Desktop cukup "tidak rusak".
2. **Satu tangan, sambil pegang gitar.** Kontrol penting di **bawah layar** (zona jempol).
3. **Target sentuh ≥ 48×48px**, jarak antar tombol ≥ 8px.
4. **Kontras tinggi**, tema gelap default (panggung sering redup).
5. **Tidak ada dialog yang menghalangi saat tampil.** Semua aksi bisa dibatalkan atau tidak merusak.
6. Bahasa UI: Indonesia, kalimat pendek.

## Warna & tipografi

Tema **"kaca tenang"**. Nilai persisnya ada di variabel CSS di `src/styles/main.css`.

- Gelap "perak malam" (`#0c0e13`, biru keperakan); terang "biru baja" (`#dde4ef`).
- Kaca bukan hanya blur: bibir bergradasi, pantulan, dan bayangan ketebalan.
- Panel kaca (tembus + blur): bar atas, dok kontrol bawah, daftar lagu, dialog, dan toast.
- Lirik dan daftar lagu digulir di balik bar, supaya kacanya terlihat.
- Area lagu dibuat pekat: kontras chord (`#ffb43a`; terang `#b23c07`) lebih penting daripada efek.
- Ciri khas: kunci lagu di daftar tampil dalam bentuk pick gitar.
- Ikon berupa SVG garis (`src/ui/components/icons.ts`), tanpa emoji.

- Lagu: font **monospace** (mis. `"JetBrains Mono", "Roboto Mono", ui-monospace, monospace`).
- Chord **tebal** dan berwarna `--chord`; lirik normal.
- UI lain: font sans-serif sistem.
- Ukuran font lagu default 18px, rentang 12–32px.

## Layar

### 1. Perpustakaan (`#/`)

```
┌───────────────────────────┐
│ Lagu-laguku        ⚙  ☰  │  ← ☰ = setlist
│ [🔍 Cari judul/artis…   ] │
├───────────────────────────┤
│ Lagu Contoh          C   │
│ Penulis Contoh            │
├───────────────────────────┤
│ Judul lain           G   │
├───────────────────────────┤
│            …              │
│                   [ + ]   │  ← tombol bulat tambah lagu (kanan bawah)
└───────────────────────────┘
```

- Urut: terakhir dibuka di atas. Pencarian tanpa memperhatikan huruf besar/kecil.
- Ketuk baris → buka tampilan lagu. Tahan lama → menu (Edit, Hapus).
- Hapus selalu minta konfirmasi di dialog buatan sendiri (bukan `confirm()`).

### 2. Editor (`#/song/new`, `#/song/:id/edit`)

```
┌───────────────────────────┐
│ ← Batal        Simpan     │
├───────────────────────────┤
│ Judul   [               ] │
│ Artis   [               ] │
│ Kunci asli [ C ▾ ]        │
│ ┌───────────────────────┐ │
│ │ (tempel lirik+chord)  │ │  ← textarea monospace, tanpa wrap
│ │                       │ │
│ └───────────────────────┘ │
│ Format: chord di atas lirik · 8 chord terdeteksi │
│ [ Pratinjau ]             │
└───────────────────────────┘
```

- Dropdown kunci asli berisi 24 kunci (12 mayor + 12 minor).
- Tampilkan info format & jumlah chord terdeteksi secara langsung saat mengetik
  (debounce ~300ms), supaya pengguna tahu kalau ada baris yang salah terbaca.
- Pratinjau: chord yang terdeteksi diberi warna, sehingga baris yang gagal terdeteksi kelihatan.
- `textarea` pakai `wrap="off"` dan `spellcheck="false"`, font 16px (mencegah zoom otomatis di iOS).
- Ada draft otomatis: isi form tidak hilang kalau halaman tertutup tidak sengaja.
- Tempel pintar, tombol **Tempel** / **Cari chord** / **Bersihkan**, tombol ⇄ judul–artis, label
  tebakan kunci, peringatan capo sumber, dan link sumber: lihat `09-TEMPEL-PINTAR.md` §6.

### 3. Tampilan lagu / Mode panggung (`#/song/:id`)

```
┌───────────────────────────┐
│ ← Lagu Contoh    C→D (+2) │  ← bar atas tipis
├───────────────────────────┤
│                           │
│ Intro: D  A ᴬ/ᶜ#  Bm  G   │
│                           │
│ D          A ᴬ/ᶜ#         │  ← chord pengganti besar, asli kecil
│ Pagi ini kubuka jendela   │
│ Bm         G              │
│ Angin datang membawa lagu │
│                           │
├───────────────────────────┤
│ [ −½ ] [  D ▾  ] [ +½ ]   │  ← baris 1: transpose
│ [Sederhana▾] [A−][A+] [▶] │  ← baris 2: level mudah, font, auto-scroll
└───────────────────────────┘
```

**Perilaku:**
- **Ketuk area lagu** → sembunyikan/tampilkan bar atas & kontrol bawah (layar penuh untuk lirik).
- **−½ / +½**: langsung transpose, tanpa animasi lambat. Getar singkat (`navigator.vibrate(10)`) kalau tersedia.
- **Dropdown kunci**: 12 kunci + lencana kesulitan, contoh:
  ```
  C   ●●
  Db  ●●●
  D   ●●   ✓ (sedang dipakai)
  Eb  ●●●
  ```
  Kunci asli ditandai "(asli)".
- **Level Mode Mudah**: Asli / Sederhana / Paling mudah (segmented control atau dropdown).
- **Chord asli kecil**: kalau chord dimainkan ≠ chord hasil transpose, tampilkan chord asli
  kecil berwarna `--muted` tepat setelahnya. Untuk menjaga perataan kolom, perhitungan kolom
  memakai panjang chord yang dimainkan saja; chord asli kecil dirender sebagai superscript
  yang tidak memakan kolom (atau pengguna bisa mematikannya di pengaturan).
- **Ketuk sebuah chord** → bottom sheet berisi:
  - Diagram jari (SVG) chord yang dimainkan
  - Chord hasil transpose aslinya + diagramnya
  - Alternatif lain yang sah (dari tangga Mode Mudah), bisa dipilih manual untuk lagu ini *(opsional, fase akhir)*
- **Pas layar** (aktif default): hitung karakter baris terpanjang, set
  `font-size = min(fontSizePengguna, lebarKonten / (panjangMaks × 0.6))`.
  Baris **tidak pernah** di-wrap (`white-space: pre`), sisa overflow bisa digeser horizontal.
- **Auto-scroll**: tombol ▶/⏸ (angka kecepatan tampil kecil di tombol). Kecepatan diatur di bottom sheet
  (slider 5–80 px/detik) yang dibuka dengan **menahan tombol ▶**; nilainya juga jadi default di pengaturan.
  Berhenti otomatis saat layar disentuh/di-scroll manual; lanjut hanya lewat tombol.
  Pakai `requestAnimationFrame`.
- **Wake Lock**: aktif saat layar ini terbuka; minta ulang saat `visibilitychange` kembali `visible`.
  Kalau tidak didukung / bukan HTTPS: tampilkan ikon kecil "layar bisa mati" sekali, tanpa mengganggu.
- Kunci & level terakhir disimpan otomatis ke lagu (`lastOffset`, `lastEasyLevel`).

### 4. Setlist (`#/setlists`, `#/setlist/:id`)

- Daftar setlist (nama + tanggal + jumlah lagu).
- Edit setlist: tambah lagu dari perpustakaan (pakai pencarian), urutkan dengan tombol ↑ ↓,
  set kunci & level per item, hapus item.
- Tombol **Mulai** → buka item pertama di mode panggung (`#/setlist/:id/play/0`).
- Di mode panggung dalam setlist: bar atas menampilkan `2/8`, tombol ◀ ▶,
  dan geser kiri/kanan (swipe horizontal > 80px) untuk pindah lagu.
- Mengubah kunci di dalam setlist menyimpan ke **item setlist**, bukan ke lagu.

### 5. Pengaturan (`#/settings`)

- Ukuran font default, Pas layar (on/off), Tampilkan chord asli (on/off),
  Level Mode Mudah default, Kecepatan auto-scroll default, Tema gelap/terang.
- Export data (unduh file JSON) & Import data (pilih file JSON). Sebelum import tampil ringkasan
  (isi file, berapa ditambahkan / diperbarui / dilewati, "Tidak ada data yang dihapus.") + konfirmasi.
- Versi aplikasi.

## Diagram chord (komponen SVG)

```
  Bm7
 x ○   ○
 ┌┬┬┬┬┐
 │●│││●│ 2fr
 ├┼┼┼┼┤
 ...
```

- 6 senar vertikal, 4–5 fret horizontal, titik untuk jari, `x`/`○` di atas.
- Jika fret terendah > 3, tampilkan label posisi (mis. `4fr`) dan geser jendela fret.
- Ukuran ±120×150px di bottom sheet.

## Aksesibilitas & kenyamanan

- Semua tombol punya `aria-label`.
- Fokus terlihat (`:focus-visible`).
- `prefers-reduced-motion`: matikan animasi.
- Tidak ada `alert()` / `confirm()` / `prompt()` — pakai dialog buatan sendiri.
