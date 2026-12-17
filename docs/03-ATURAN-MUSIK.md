# 03 — Aturan Musik (sumber kebenaran)

Dokumen ini mendefinisikan **persis** bagaimana chord dibaca, digeser, dan disederhanakan.
Kalau kode dan dokumen ini berbeda, dokumen ini yang benar. Kalau ada kasus yang tidak
tercakup, tanyakan ke pengguna — jangan mengarang.

---

## 1. Nada (pitch class)

12 nada diberi nomor 0–11:

| PC | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tabel kres (`SHARP`) | C | C# | D | D# | E | F | F# | G | G# | A | A# | B |
| Tabel mol (`FLAT`) | C | Db | D | Eb | E | F | Gb | G | Ab | A | Bb | B |

Membaca nama nada: huruf `A–G` (C=0, D=2, E=4, F=5, G=7, A=9, B=11), lalu tiap `#` tambah 1,
tiap `b` kurang 1, hasil `mod 12` (selalu positif). Jadi `E#`=5 (F), `B#`=0 (C), `Cb`=11 (B), `Fb`=4 (E).

## 2. Kunci (key)

Dropdown kunci menampilkan 12 kunci **dengan jenis yang sama dengan kunci asli**
(kalau asli mayor → 12 kunci mayor; kalau asli minor → 12 kunci minor).

| PC | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mayor | C | Db | D | Eb | E | F | F# | G | Ab | A | Bb | B |
| Minor | Cm | C#m | Dm | D#m | Em | Fm | F#m | Gm | G#m | Am | Bbm | Bm |

Kunci asli yang dimasukkan pengguna boleh ejaan lain (`C#`, `Gb`, `A#m`, `Ebm`); dinormalkan ke
nama di tabel di atas berdasarkan PC-nya.

### Kres atau mol?

Tentukan **mayor relatif** dari kunci tujuan (kunci minor: PC + 3). Lalu:

- Mayor relatif ∈ { F(5), Bb(10), Eb(3), Ab(8), Db(1) } → pakai tabel **FLAT**
- Selain itu → pakai tabel **SHARP**

Hasil untuk semua kunci:

| Pakai FLAT | Pakai SHARP |
|---|---|
| Db, Eb, F, Ab, Bb, Cm, Dm, Fm, Gm, Bbm | C, D, E, F#, G, A, B, C#m, D#m, Em, F#m, G#m, Am, Bm |

### Offset

- `offset = (pcTujuan − pcAsli)`, dinormalkan ke rentang **−5..+6** untuk ditampilkan
  (contoh: +11 ditampilkan sebagai −1).
- Tombol **+½** → offset + 1, **−½** → offset − 1 (lalu dinormalkan).
- Teks info: `Asli C → Sekarang D (+2)`. Kalau offset 0: `Kunci asli: C`.

## 3. Membaca chord

```
CHORD   = ROOT QUALITY? ( "/" BASS )?
ROOT    = [A-G] [#b]?
BASS    = [A-G] [#b]?
QUALITY = harus cocok dengan regex QUALITY_RE di bawah
```

```ts
const CHORD_RE   = /^([A-G][#b]?)([^/\s]*)(?:\/([A-G][#b]?))?$/;
const QUALITY_RE = /^(?:maj|min|dim|aug|sus|add|no|omit|m|M|[0-9]|[#b+\-°øΔ()^,])*$/;
```

Token adalah chord **hanya jika** cocok `CHORD_RE` **dan** bagian kualitasnya cocok `QUALITY_RE`.
Ini yang mencegah kata seperti `Aku`, `Dia`, `Bila`, `Engkau`, `Bad`, `Do` terbaca sebagai chord.

Kualitas **disimpan apa adanya** (teks) dan **tidak pernah diubah** oleh transpose.

## 4. Transpose satu chord

```
transposeChord(chordText, offset, targetKey):
  kalau offset == 0 → kembalikan chordText apa adanya (tidak dinormalkan)
  tabel = targetKey.accidental == 'flat' ? FLAT : SHARP
  root baru = tabel[(root + offset) mod 12]
  bass baru = tabel[(bass + offset) mod 12]   (kalau ada)
  hasil = root baru + quality + ("/" + bass baru)
```

Ejaan aneh seperti `E#`, `Cb` otomatis hilang karena nama selalu diambil dari tabel.

## 5. Format lagu

### Deteksi format
- Jika teks mengandung pola `\[[A-G][^\]\s]*\]` dan isi kurungnya chord valid → format **inline**.
- Selain itu → format **above** (chord di atas lirik).

### Format above: deteksi baris chord

Pecah baris berdasarkan spasi, catat **kolom awal** tiap token. Klasifikasikan tiap token
(setelah membuang `(` di depan dan `)` di belakang untuk keperluan cek):

| Kelas | Contoh | Aturan |
|---|---|---|
| Chord | `C`, `G/B`, `F#m7`, `Bbmaj7` | Lolos aturan bagian 3 |
| Simbol (abaikan) | `\|`, `\|\|`, `/`, `-`, `--`, `.`, `..`, `...`, `x2`, `2x`, `X3`, `N.C.`, `NC`, `%` | Regex: `^(\|+|\/+|-+|\.+|[xX]\d+|\d+[xX]|N\.?C\.?|%)$` |
| Label | `Intro:`, `Reff:`, `Chorus`, `Verse 1:`, `Int.` | Diakhiri `:` **atau** (tanpa memperhatikan huruf besar/kecil) salah satu dari: intro, int, int., interlude, outro, reff, reff., ref, chorus, verse, bait, bridge, pre-chorus, prechorus, coda, ending, musik, solo — boleh diikuti angka |
| Lainnya | `Aku`, `cinta` | Bukan salah satu di atas |

**Baris chord** = minimal 1 token Chord **dan** 0 token Lainnya.
Angka yang berdiri sendiri setelah label (`Verse 1`) termasuk label.

Baris yang bukan baris chord dan tidak kosong = **lirik** (tidak diubah sama sekali).

### Format inline

`[C]Tuhan [G/B]baik` → chord di dalam `[...]` ditranspose, teks lain tidak diubah.
Untuk ditampilkan, ubah jadi dua baris (baris chord + baris lirik): kurung dibuang dari lirik,
tiap chord ditempatkan di kolom posisi karakter lirik tempat ia muncul. Tabrakan diselesaikan
dengan aturan perataan di bawah. Setelah dikonversi, seluruh tampilan memakai satu renderer.

## 6. Menjaga perataan kolom

Setelah chord diganti (transpose atau Mode Mudah), panjang teks bisa berubah
(`C` → `C#`, `G/B` → `A/C#`). Susun ulang baris chord:

```
pos = 0
untuk setiap token (urut kiri ke kanan) dengan kolom asli col:
    mulai = max(col, pos)            // tetap di kolom asli, kecuali tertabrak token sebelumnya
    tulis token di kolom 'mulai'
    pos = mulai + panjang(token) + 1 // minimal 1 spasi pemisah
```

Label dan simbol ikut disusun dengan aturan yang sama (teksnya tidak diubah).

---

## 7. Mode Mudah

Pengguna **main tanpa capo**. Kunci ditentukan penyanyi. Satu-satunya cara mempermudah
adalah **mengganti chord** dengan chord lain yang tetap cocok.

### 7.1 Analisis kualitas chord (`quality.ts`)

Dari teks kualitas, tentukan:

| Info | Aturan (dicek berurutan) |
|---|---|
| **third** | `sus2` → sus2 · `sus4`/`sus` → sus4 · kualitas persis `5` → none · `dim`, `°`, `m7b5`, `ø` → minor · diawali `m` tapi bukan `maj` → minor · diawali `-` → minor · selain itu → major |
| **fifth** | `dim`, `°`, `b5`, `m7b5`, `ø` → dim · `aug`, `+`, `#5` → aug · selain itu → perfect |
| **coreQuality** | major+perfect → `""` · minor+perfect → `m` · minor+dim → `dim` · major+aug → `aug` · sus2 → `sus2` · sus4 → `sus4` · none → `5` · kombinasi lain (mis. `7b5`) → kualitas asli apa adanya (tidak disederhanakan) |

Aturan dicek sebagai "mengandung" kecuali tertulis "persis" atau "diawali" (jadi `7sus4` → sus4, `7b5` → fifth dim).

Catatan: `M` huruf besar berarti mayor (`CM7` = `Cmaj7`); hanya `m` kecil (atau `min`) yang berarti minor.
`-` di **awal** kualitas juga berarti minor (`C-` = `Cm`, `C-7` = `Cm7`); `-` di tempat lain (mis. `7-9`)
tidak mengubah third.

**extensions** (daftar teks, urut dari kiri, ditulis apa adanya):
1. Kalau kualitas persis `5` → `[]`.
2. Buang bagian yang sudah diwakili third/fifth: `min`, `m` (bukan `maj`), atau `-` di **awal**;
   lalu di mana saja: `sus2`, `sus4`, `sus`, `dim`, `aug`, `°`, `ø`, `+`, `no<angka>`, `omit<angka>`;
   juga tanda `(`, `)`, `,`.
3. Ambil token dari sisa teks dengan regex `/maj\d+|M\d+|[Δ^]\d*|add\d+|[#b]\d+|\d+/g`.
   Sisa karakter yang tidak cocok diabaikan.

Contoh extensions: `m7` → `[7]` · `maj7` → `[maj7]` · `m7b5` → `[7, b5]` · `7(#9)` → `[7, #9]` ·
`add9` → `[add9]` · `6` → `[6]` · `7sus4` → `[7]` · `sus4` → `[]` · `5` → `[]` · `dim7` → `[7]`.

Contoh: `m7` → minor/perfect/core `m` · `maj7` → major/perfect/core `""` · `m7b5` → minor/dim/core `dim` ·
`7(#9)` → major/perfect/core `""` · `add9` → major/perfect/core `""` · `sus4` → core `sus4`.

### 7.2 Aturan pengaman ("nada tetap masuk")

Chord pengganti sah **hanya jika**:
1. **Root sama**, dan
2. **third sama** dan **fifth sama** dengan chord asli.

Pengecualian satu-satunya: power chord (langkah 5) boleh dipakai walau third = none,
karena tidak punya terts sehingga tidak pernah bentrok. Pengecualian ini **hanya** untuk chord
asli dengan third major/minor dan fifth perfect; chord **sus** tidak pernah diganti power chord
(nada sus tidak boleh dibuang).

Yang **tidak pernah** boleh: mayor jadi minor, minor jadi mayor, mengganti root, membuang
`b5`/`#5`/`dim`/`aug`, membuang `sus`.

### 7.3 Tangga penyederhanaan

Untuk chord **X** (sudah ditranspose), buat daftar kandidat sesuai urutan:

| Step | Kandidat | Contoh |
|---|---|---|
| 0 | X dengan voicing `full` | `A/C#` (x4222x) |
| 1 | X tanpa bass slash, voicing `full` (hanya jika X punya slash) | `A` |
| 2 | root + coreQuality, voicing `full` (hanya jika berbeda dari step 1) | `F#m7` → `F#m` |
| 3 | voicing `mini` dari: X, X tanpa slash, root+coreQuality | `Bm` → xx4432 |
| 4 | substitusi warna dari tabel `COLOR_SUBS` (lihat 04-DATA-VOICING.md) untuk root+coreQuality — **hanya jika X tanpa slash = root+coreQuality** (triad polos), supaya `F7`/`F6`/`F9` tidak jadi `Fmaj7` | `F` → `Fmaj7`, `F/A` → `Fmaj7`, `Bm` → `Bm7` |
| 5 | power chord `root + "5"` (hanya jika fifth = perfect) | `Bb` → `Bb5` |

Batas step per level:

| Level | Nama di UI | Step maksimum |
|---|---|---|
| `original` | Asli | 0 (tidak mengubah nama chord) |
| `simple` | Sederhana (default) | 3 |
| `easiest` | Paling mudah | 5 |

### 7.4 Memilih kandidat

1. Buang kandidat di atas step maksimum dan kandidat yang tidak punya voicing.
2. Ambil kandidat **pertama** (urutan step, lalu urutan voicing di tabel) dengan `level == 1`.
3. Kalau tidak ada, ambil kandidat dengan `level` **terendah**; kalau seri, step **terkecil**.
4. Kalau tidak ada kandidat sama sekali → mainkan X apa adanya, `voicing = null`, dianggap level 3.

Pencarian voicing dilakukan berdasarkan **pitch class root + kualitas + pitch class bass**,
bukan ejaan. Jadi `C#` dan `Db` memakai data yang sama. Nama yang **ditampilkan** selalu
memakai ejaan kunci tujuan (tabel FLAT/SHARP).

Hasil di-cache per teks chord (`Map`), karena satu lagu biasanya hanya punya 5–12 chord unik.

### 7.5 Lencana kesulitan per kunci

Untuk tiap 12 kunci tujuan: transpose lagu, jalankan Mode Mudah dengan level yang sedang
dipilih, hitung **chord unik** yang hasil akhirnya level 3.

| Jumlah chord level 3 | Lencana |
|---|---|
| 0 | ● (mudah) |
| 1–2 | ●● |
| ≥ 3 | ●●● |

Ini dihitung ulang hanya saat lagu atau level berubah, bukan setiap render.
