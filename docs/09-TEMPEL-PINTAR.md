# 09 — Tempel Pintar, Cari Chord & Bagikan dari Android

Tujuan: memasukkan lagu dari situs chord secepat mungkin **tanpa server**. Aplikasi tetap
statis (GitHub Pages) dan tetap jalan offline.

## Kenapa tidak "tempel link → ambil otomatis"

Browser memblokir halaman yang membaca isi situs lain (CORS), dan GitHub Pages tidak bisa
menjalankan server. Mengambil dari link berarti butuh server perantara, pengambil yang harus
diperbaiki tiap kali situs mengubah HTML-nya, dan melanggar aturan banyak situs chord. Jadi
fitur itu **tidak dibangun**. Gantinya, tiga jalur di bawah, yang semuanya bermuara ke
**tempel pintar**.

## Tiga jalur pengguna

| Jalur | Langkah pengguna | Hasil |
|---|---|---|
| **A. Tempel** | Di situs chord: *Pilih semua* → *Salin*. Di editor: tempel ke kotak lagu yang masih kosong | Teks langsung dibersihkan, judul/artis/kunci terisi |
| **B. Cari chord** | Di editor isi judul → ketuk **Cari chord** → Google terbuka → pilih situs → lanjut jalur A atau C | Tidak perlu mengetik ulang judul di Google |
| **C. Bagikan (Android)** | Di Chrome: *Pilih semua* (atau blok bagian lagu) → **Bagikan** → **Chord Transposer** | Editor lagu baru terbuka, sudah terisi dan dibersihkan |

---

## Modul baru

| File | Isi | Murni? |
|---|---|---|
| `src/core/paste-cleaner.ts` | `normalizeText`, `findSongRange`, `cleanPastedSong` | ya |
| `src/core/song-meta.ts` | `extractKeyHint`, `extractCapo`, `extractTitleArtist` | ya |
| `src/core/key-detect.ts` | `detectKey` | ya |
| `src/ui/search-link.ts` | `chordSearchUrl` | ya (tanpa DOM) |
| `src/ui/platform/share-target.ts` | `parseShareParams` (murni) + `consumeShare()` (baca `location`, sekali saat boot) | sebagian |

Test baru: `tests/paste-cleaner.test.ts`, `tests/song-meta.test.ts`, `tests/key-detect.test.ts`,
`tests/search-link.test.ts`, `tests/share-target.test.ts`. Kasusnya di `06-TEST-CASES.md` bagian I–M.

Semua deteksi baris chord **memakai `classifyToken` / deteksi baris yang sudah ada di
`parser.ts`**. Jangan membuat aturan deteksi chord kedua.

---

## 1. Normalisasi teks (`normalizeText`)

Berurutan:
1. `\r\n` dan `\r` → `\n`.
2. NBSP (`\u00A0`) → spasi biasa.
3. Hapus karakter lebar-nol: `\u200B`, `\u200C`, `\u200D`, `\uFEFF`.
4. Tab → spasi sampai kolom kelipatan 8 berikutnya (seperti `<pre>` di browser).
5. Buang spasi di akhir setiap baris.

## 2. Menentukan bagian lagu (`findSongRange`)

Situs chord menaruh menu, judul, iklan, komentar, dan indeks artis (`A`, `B`, `C`, … satu per
baris) di sekitar lagu. Indeks artis berbahaya karena `A`–`G` adalah chord valid.

**Baris chord kuat** = baris chord (menurut `parser.ts`) yang memenuhi salah satu:
- punya ≥ 2 token chord, atau
- punya label (`Intro:`, `Reff`, …), atau
- token chord satu-satunya bukan huruf polos `A`–`G` (mis. `Am`, `G/B`, `C7`).

Baris keterangan kunci (`Key: C`, `Do = G`) **bukan** baris lagu.

**Baris chord lemah** = baris chord yang isinya satu huruf polos `A`–`G` saja.

**Baris lagu** = baris chord kuat, **atau** baris chord lemah yang baris tidak-kosong
berikutnya adalah baris lirik dengan ≥ 2 kata.

Untuk format inline (`[C]`), baris lagu = baris yang mengandung minimal satu `[chord]` valid.

Rentang lagu:
- **Awal** = baris lagu pertama. Jika baris tepat di atasnya (boleh melewati 1 baris kosong)
  hanya berisi label (mis. `Intro` atau `Verse 1:`), awal dimundurkan ke label itu.
- **Akhir** = baris lagu terakhir. Untuk format above, akhir diperpanjang ke bawah selama baris
  berikutnya tidak kosong dan bukan baris sampah (bagian 3), supaya lirik di bawah baris chord
  terakhir ikut. Untuk format inline tidak diperpanjang (liriknya sudah satu baris dengan chord).
- Tidak ada baris lagu sama sekali → `ok: false`.

## 3. Membersihkan isi lagu (`cleanPastedSong`)

Di dalam rentang lagu:
- Buang **baris sampah**: baris yang hanya berisi URL (`^https?://\S+$`), atau diawali
  (tanpa memperhatikan huruf besar/kecil) `baca juga`, `lihat juga`, `advertisement`, `iklan`, `sponsored`.
- Baris kosong berurutan dijadikan satu.
- Buang baris kosong di awal dan akhir.
- **Selain itu, teks tidak diubah sama sekali.** Spasi di dalam baris adalah posisi chord.

```ts
interface CleanResult {
  ok: boolean;            // false = tidak ada baris chord; content = teks setelah normalisasi saja
  content: string;
  header: string[];       // baris sebelum awal lagu (bahan metadata)
  removedBefore: number;  // jumlah baris TIDAK kosong sebelum awal lagu
  removedAfter: number;   // jumlah baris TIDAK kosong setelah akhir lagu
  removedInside: number;  // baris sampah yang dibuang di dalam lagu
}
cleanPastedSong(raw: string): CleanResult
```

## 4. Metadata (`song-meta.ts`)

Dicari di `header` (baris sebelum lagu). Ambil kecocokan **pertama**.

### Kunci tertulis (`extractKeyHint(lines): string | null`)

```ts
const KEY_HINT_RE = /\b(?:do|key|kunci(?: dasar)?|nada(?: dasar)?)\s*[=:]\s*([A-G][#b]?m?)(?![\w#])/i;
```
Huruf nada dijadikan huruf besar (`f#` → `F#`). Hasil divalidasi dengan `parseKey`, lalu
dinormalkan ke nama di tabel kunci (`Ebm` → `D#m`). `Chord: D` sengaja **tidak** dianggap
kunci karena sering diikuti deretan chord.

### Capo di sumber (`extractCapo(lines): number | null`)

```ts
const CAPO_RE = /\bcapo\s*[:=]?\s*(\d{1,2})\b/i;   // 0 dianggap tidak ada
```
Aplikasi ini **tidak punya fitur capo**. Deteksi ini justru untuk *melepas* capo: chord yang
ditulis untuk capo N berbunyi N semitone lebih tinggi dari tulisannya. Editor menampilkan:

> Sumber ini ditulis untuk capo N. Tanpa capo, bunyinya N semitone lebih rendah dari aslinya.
> [ Samakan nadanya (+N) ]

Tombol itu hanya mengisi `lastOffset = N` saat lagu disimpan. Teks lagu tetap asli.

### Judul & artis (`extractTitleArtist(lines): { title: string; artist: string } | null`)

Untuk setiap baris, berurutan:
1. Potong di `" | "` pertama (judul halaman sering berakhiran `| Nama Situs`).
2. Lewati baris kosong, > 80 karakter, mengandung URL/domain
   (`https?://`, `www.`, `.com`, `.net`, `.org`, `.id`, `.co`), atau **tidak** mengandung
   kata `chord`, `kunci`, atau `lirik`. (Ini yang membuang baris menu seperti `Beranda - Kontak`.)
3. Hapus kurung yang isinya diawali chord/kunci/lirik: `(Chord Gitar)`, `(Lirik)`.
4. Hapus awalan berulang: `Lirik`, `Lirik Lagu`, `Chord`, `Chords`, `Chord Gitar`, `Kunci Gitar`,
   `Kord`. `dan` / `&` hanya ikut dibuang kalau diikuti awalan lain
   (`Lirik dan Chord …`), supaya lagu berjudul `Dan` tidak terpotong.
5. Hapus akhiran: `Chord`, `Chords`, `Kunci Gitar`, `Lirik`, `Chord dan Lirik`, dst.
6. Pisah di tanda hubung pertama yang diapit spasi (`-`, `–`, `—`). Kalau dua sisinya tidak kosong:
   sisi kiri = judul, sisi kanan = artis. Kalau tidak ada tanda hubung, lanjut ke baris berikutnya.

**Kalau tidak ada baris `Judul - Artis`** (dari contoh situs nyata), berurutan:
- `Chord Judul (Artis)`.
- Dua baris tidak-kosong tepat di atas baris kunci (`Key: C`) = judul lalu artis; teks sesudah
  koma pada baris artis (nama album) dibuang.
- `Kunci Gitar … chord` (Ultimate Guitar): semuanya jadi judul, artis dikosongkan.

`Key:` / `Capo:` yang menempel ke teks sebelumnya (`EKey: E`) tetap dibaca. Label pertama
berkurung siku (`[Verse]`, `[Verse I]`) ikut masuk lagu.

Urutan "judul - artis" adalah tebakan. Editor menyediakan tombol **⇄** untuk menukar judul dan artis.

## 5. Tebak kunci asli (`detectKey`)

```ts
detectKey(lines: readonly ParsedLine[]):
  { key: KeyName; confidence: 'high' | 'low'; score: number } | null
```

1. Ambil semua chord dari baris chord (urut sesuai teks, duplikat ikut dihitung). Pakai
   **root**, bukan bass (`G/B` → root G). Tidak ada chord → `null`.
2. Golongkan tiap chord dengan `analyzeQuality`:
   - fifth `dim` → `dim`; fifth `aug` → `aug`
   - third `sus2` / `sus4` / `none` → `bebas` (cocok dengan derajat mayor **atau** minor di root yang sama)
   - third `minor` → `minor`; selain itu → `mayor`
3. Derajat tiap kunci (interval dari tonika):

   | Kunci mayor | I mayor (tonika) · ii minor · iii minor · IV mayor · V mayor · vi minor · vii° dim |
   |---|---|
   | Interval | 0 · 2 · 4 · 5 · 7 · 9 · 11 |

   | Kunci minor | i minor (tonika) · ii° dim · III mayor · iv minor · v minor · V mayor · VI mayor · VII mayor |
   |---|---|
   | Interval | 0 · 2 · 3 · 5 · 7 · 7 · 8 · 10 |

4. Skor kunci = jumlah dari tiap chord:
   - +1 jika cocok dengan salah satu derajat
   - +2 lagi jika cocok dengan derajat **tonika**
   - +3 lagi jika chord tonika itu adalah chord **pertama** lagu
   - +3 lagi jika chord tonika itu adalah chord **terakhir** lagu
5. Pemenang = skor tertinggi. Kalau seri, berurutan: kunci mayor didahulukan → tonika sama
   dengan root chord pertama → pitch class tonika lebih kecil.
6. `confidence = 'high'` jika skor pemenang ≥ skor kedua + 3 **dan** ≥ 70% chord cocok dengan
   derajat kunci pemenang. Selain itu `'low'`.

Lagu 4 chord yang berputar (`C G Am F`) memang ambigu. Hasilnya benar tapi `low`, dan itu wajar.

## 6. Di editor (UI)

Tambahan pada layar editor (`05-UI-UX.md` §2):

```
│ Judul   [               ] [⇄] │
│ Artis   [               ]     │
│ Kunci asli [ C ▾ ]            │
│   ditebak dari chord · yakin  │  ← atau "dari teks (Do = C)" / "kurang yakin"
│ [📋 Tempel] [🔍 Cari chord] [✨ Bersihkan] │
│ ┌───────────────────────────┐ │
│ │                           │ │
│ └───────────────────────────┘ │
│ Teks dibersihkan: 6 baris di awal, 13 di akhir dibuang. [Batalkan] │
│ Sumber: contoh.com  [×]       │
```

Perilaku:
- **Tempel ke kotak lagu kosong** (event `paste`, isi kotak kosong setelah di-trim): cegah tempel
  biasa, jalankan `cleanPastedSong` pada teks clipboard, isi kotak dengan `content`, tampilkan baris
  info dengan **Batalkan** (mengembalikan teks tempelan apa adanya). Kalau `ok: false`, tempel
  apa adanya dan tampilkan "Tidak ada chord yang terdeteksi."
- **Tempel ke kotak yang sudah berisi**: tempel biasa, tanpa pembersihan.
- **📋 Tempel**: `navigator.clipboard.readText()` di dalam handler klik, lalu sama seperti di atas.
  Kalau ditolak atau tidak didukung: toast "Tidak bisa membaca clipboard. Tahan lama di kotak lagu lalu pilih Tempel."
- **✨ Bersihkan**: jalankan pembersih pada isi kotak sekarang (dengan Batalkan).
- **Isi otomatis** setelah pembersihan, hanya untuk field yang masih kosong: judul & artis dari
  `extractTitleArtist`.
- **Kunci asli**, hanya untuk lagu baru dan selama pengguna belum mengubah dropdown kunci sendiri:
  1. `extractKeyHint` ada → pakai, label "dari teks (Do = C)".
  2. Selain itu `detectKey` → pakai, label "ditebak dari chord · yakin / kurang yakin".
  3. Kalau keduanya ada, berbeda, dan tebakan `high` → tambahkan "Chord-nya lebih mirip G" dengan tombol **Pakai G**.
- **Capo**: kalau `extractCapo` ada, tampilkan pemberitahuan dari bagian 4.
- **⇄**: menukar isi judul dan artis.
- Pembatalan disimpan di memori saja, tidak ikut draft.

### Tombol Cari chord (`chordSearchUrl`)

```ts
chordSearchUrl(title: string, artist: string): string | null
// q = `${title} ${artist} chord` dengan spasi dirapikan; null kalau judul kosong
// → `https://www.google.com/search?q=${encodeURIComponent(q)}`
```
Render sebagai `<a href=... target="_blank" rel="noopener">` bergaya tombol, nonaktif kalau
judul kosong. Draft editor sudah otomatis, jadi isian aman saat pengguna pindah ke browser.

### Sumber lagu (`sourceUrl`)

- Field opsional baru di `Song`: `sourceUrl?: string`. Hanya disimpan kalau diawali `https://`
  dan ≤ 2048 karakter. Tanpa fragmen `#:~:text=…`.
- Versi skema **tetap 1**: field opsional, data lama tetap valid. `normalizeSong` harus
  mempertahankan field ini (saat ini field yang tidak dikenal dibuang). Ikut export/import.
- Di editor: teks kecil "Sumber: <domain>" berupa link, dengan tombol × untuk menghapus.

## 7. Bagikan dari Android (Web Share Target)

### Manifest

Tambahkan ke `public/manifest.webmanifest`:
```json
"share_target": {
  "action": "./",
  "method": "GET",
  "params": { "title": "share_title", "text": "share_text", "url": "share_url" }
}
```
Dengan `GET`, Chrome membuka `./?share_title=…&share_text=…&share_url=…`. Service worker
sudah menyajikan `index.html` untuk semua navigasi, jadi ini jalan offline. Jangan memakai `POST`
(butuh penanganan khusus di service worker).

### `parseShareParams(search: string)`

```ts
interface SharedContent { title: string; text: string; url?: string }
parseShareParams(search: string): SharedContent | null
```
1. Baca `share_title`, `share_text`, `share_url`. Tidak ada satu pun (atau semuanya kosong) → `null`.
2. Chrome sering menaruh link di `share_text`, bukan `share_url`. Jika **baris tidak-kosong
   terakhir** dari `text` berakhir dengan URL (sendirian, atau sesudah judul): pindahkan ke `url` (kalau `url` masih kosong) dan buang
   baris itu dari `text`.
3. Buang baris kosong di awal dan akhir `text`. **Jangan** membuang spasi di awal baris pertama:
   itu posisi chord. Spasi di akhir boleh dibuang.
4. Jika karakter pertama `text` adalah `"` dan karakter terakhirnya juga `"` → buang dua karakter
   itu (Chrome membungkus teks yang diblok dengan kutip).
5. `url`: buang fragmen `#:~:` (tautan sorotan Chrome); hanya diterima kalau diawali `https://`,
   selain itu `url` dihapus.
6. `title` di-trim.

### Alur saat aplikasi dibuka dari Bagikan

Di `main.ts`, **sebelum** `startRouter`:
1. `const shared = parseShareParams(location.search)`.
2. Kalau ada: simpan di memori (`setPendingShare`), lalu
   `history.replaceState(null, '', location.pathname + '#/song/new')` supaya query hilang dan
   refresh tidak memproses ulang.
3. Editor lagu baru memanggil `takePendingShare()` (sekali pakai):
   - Kalau ada draft lagu baru yang belum disimpan dan isinya berbeda → dialog buatan sendiri
     "Ada lagu baru yang belum disimpan. Ganti dengan yang dibagikan?" **[Ganti] [Batal]**.
   - `text` punya chord → jalankan alur tempel (bagian 6). Judul/artis dari header teks; kalau
     tidak ketemu, dari `extractTitleArtist([title])`.
   - `text` tanpa chord tapi ada `url` → pemberitahuan: "Yang terkirim hanya link. Buka halamannya,
     pilih semua teks lagu, lalu Bagikan lagi ke Chord Transposer." dengan tombol **Buka halaman**.
     Judul tetap diisi dari `title` kalau bisa, dan `sourceUrl` diisi.
   - Tidak ada keduanya → toast "Tidak ada teks yang bisa dipakai." dan buka editor kosong.

### Catatan pemasangan

- Share target hanya terdaftar untuk aplikasi yang **dipasang lewat Chrome di Android**.
- Setelah deploy, Chrome memperbarui aplikasi terpasang secara berkala, jadi menu Bagikan bisa
  baru muncul setelah beberapa waktu. Kalau tidak kunjung muncul: **Export data dulu**, hapus
  aplikasi dari layar utama, buka situsnya di Chrome, pasang ulang, lalu cek data (Import kalau perlu).

## 8. Yang tidak dilakukan

- Mengambil isi halaman dari link (lihat alasan di atas).
- Memanggil API pencarian. Tombol Cari chord hanya membuka Google.
- Membersihkan atau mengubah spasi di dalam baris lagu.
- Menebak kunci dengan cara lain selain bagian 5. Kalau hasil terasa salah di lagu nyata,
  catat lagunya dan tanyakan dulu sebelum mengubah bobotnya.
