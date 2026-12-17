# 04 — Data Voicing (bentuk chord gitar)

## Format

- Stem standar: senar 6→1 = **E A D G B e** (E rendah ke e tinggi).
- Ditulis sebagai string 6 karakter, kiri = senar E rendah: `x32010` = C.
  `x` = senar tidak dibunyikan, `0` = senar lepas, `1–9` = nomor fret.
- Di kode, simpan sebagai `Voicing { frets: (number|null)[], level, kind }`. Fret di atas 9
  (dari generator) cukup sebagai angka di array.

## Level kesulitan

| Level | Arti | Contoh |
|---|---|---|
| 1 | Mudah: open chord, tanpa barre | C, G, Am, E7 |
| 2 | Sedang: barre kecil 2–3 senar, pakai jempol, atau regangan | `F` mini xx3211, `A/C#` x4222x |
| 3 | Sulit: barre penuh 5–6 senar | `F` 133211, `Bm` x24432 |

`kind`: `full` = bentuk lengkap biasa, `mini` = bentuk 4 senar atas (lebih tipis, lebih mudah).

## Tabel awal (`VOICINGS`)

Semua bentuk di bawah **sudah dicek nadanya** (setiap nada yang dibunyikan termasuk nada chord,
root & terts ada, dan untuk slash chord nada terendah = bass). Test validasi wajib tetap ditulis.

### Mayor

| Chord | Bentuk | Level | Kind |
|---|---|---|---|
| C | x32010 | 1 | full |
| Db | xx3121 | 2 | mini |
| D | xx0232 | 1 | full |
| Eb | xx1343 | 2 | mini |
| E | 022100 | 1 | full |
| F | 133211 | 3 | full |
| F | xx3211 | 2 | mini |
| F# | 244322 | 3 | full |
| F# | xx4322 | 2 | mini |
| G | 320003 | 1 | full |
| Ab | 466544 | 3 | full |
| Ab | xx1114 | 2 | mini |
| A | x02220 | 1 | full |
| Bb | x13331 | 3 | full |
| Bb | xx3331 | 2 | mini |
| B | x24442 | 3 | full |
| B | xx4442 | 2 | mini |

### Minor

| Chord | Bentuk | Level | Kind |
|---|---|---|---|
| Cm | x35543 | 3 | full |
| Cm | xx5543 | 2 | mini |
| C#m | x46654 | 3 | full |
| C#m | xx2120 | 2 | mini |
| Dm | xx0231 | 1 | full |
| D#m | xx1342 | 2 | mini |
| Em | 022000 | 1 | full |
| Fm | 133111 | 3 | full |
| Fm | xx3111 | 2 | mini |
| F#m | 244222 | 3 | full |
| F#m | xx4222 | 2 | mini |
| Gm | 355333 | 3 | full |
| Gm | xx5333 | 2 | mini |
| G#m | 466444 | 3 | full |
| G#m | xx6444 | 2 | mini |
| Am | x02210 | 1 | full |
| Bbm | x13321 | 3 | full |
| Bbm | xx3321 | 2 | mini |
| Bm | x24432 | 3 | full |
| Bm | xx4432 | 2 | mini |

### Septim, minor septim, mayor septim

| Chord | Bentuk | Level | Kind |
|---|---|---|---|
| C7 | x32310 | 1 | full |
| D7 | xx0212 | 1 | full |
| E7 | 020100 | 1 | full |
| G7 | 320001 | 1 | full |
| A7 | x02020 | 1 | full |
| B7 | x21202 | 1 | full |
| Am7 | x02010 | 1 | full |
| Em7 | 022030 | 1 | full |
| Dm7 | xx0211 | 1 | full |
| Bm7 | x20202 | 1 | full |
| F#m7 | 2x222x | 2 | full |
| C#m7 | x42100 | 2 | full |
| Cmaj7 | x32000 | 1 | full |
| Dmaj7 | xx0222 | 1 | full |
| Emaj7 | 021100 | 1 | full |
| Fmaj7 | xx3210 | 1 | full |
| Gmaj7 | 320002 | 1 | full |
| Amaj7 | x02120 | 1 | full |

### Sus, add, dim

| Chord | Bentuk | Level | Kind |
|---|---|---|---|
| Csus4 | x33011 | 1 | full |
| Dsus2 | xx0230 | 1 | full |
| Dsus4 | xx0233 | 1 | full |
| Esus4 | 022200 | 1 | full |
| Gsus4 | 330013 | 1 | full |
| Asus2 | x02200 | 1 | full |
| Asus4 | x02230 | 1 | full |
| Cadd9 | x32030 | 1 | full |
| Bdim | x2343x | 2 | full |
| Bm7b5 | x2323x | 2 | full |

### Slash chord

| Chord | Bentuk | Level | Kind |
|---|---|---|---|
| G/B | x20003 | 1 | full |
| C/E | 032010 | 1 | full |
| C/G | 332010 | 1 | full |
| D/A | x00232 | 1 | full |
| Am/G | 302210 | 1 | full |
| D/F# | 2x0232 | 2 | full |
| A/C# | x4222x | 2 | full |
| E/G# | 4x2100 | 2 | full |
| F/A | x03211 | 2 | full |
| F/C | x33211 | 3 | full |

## Lookup bentuk

Bentuk dicari berdasarkan **pitch class root + kualitas + pitch class bass** (bukan ejaan nada,
jadi `C#` dan `Db` memakai data yang sama). Sebelum dicari, ejaan kualitas yang setara
disamakan dengan ejaan tabel. Penyamaan berlaku untuk **seluruh teks kualitas** (bukan potongan),
dan teks chord yang ditampilkan tidak berubah:

| Ditulis | Dicari sebagai |
|---|---|
| `M7`, `Δ7`, `Δ`, `^7` | `maj7` |
| `min`, `-` | `m` |
| `min7`, `-7` | `m7` |
| `ø`, `ø7` | `m7b5` |
| `°` | `dim` |
| `sus` | `sus4` |

Urutan hasil: bentuk dari tabel (urutan tabel), lalu hasil generator kalau tabel tidak punya
bentuk `full` (lihat di bawah). Kualitas `5` (tanpa bass) memakai generator power chord.

## Substitusi warna (`COLOR_SUBS`, dipakai di step 4)

Diisi **manual**. Hanya pasangan yang memang enak dan mudah. Aturan pengaman di
`03-ATURAN-MUSIK.md` §7.2 tetap berlaku (root, third, fifth harus sama).

| Chord (root+coreQuality) | Pengganti |
|---|---|
| F | Fmaj7 |
| Bm | Bm7 |
| C#m | C#m7 |
| F#m | F#m7 |

Pencocokan berdasarkan pitch class (jadi `C#m` juga berlaku untuk `Dbm`).

## Generator otomatis (untuk chord yang tidak ada di tabel)

Jika tabel **tidak punya voicing `full`** untuk sebuah chord (dicari per pitch class), buat bentuk barre
secara otomatis. Generator hanya mendukung kualitas di tabel bawah; kualitas lain (sus, add, dim,
slash chord, dll.) yang tidak ada di tabel berarti **tidak punya voicing full**. Semua hasil
generator: `level: 3`, `kind: 'full'`. Pilih bentuk dengan fret barre terendah (1–11).
Fret `n` = jarak root dari senar acuan (`(root − 4) mod 12` untuk bentuk E, `(root − 9) mod 12`
untuk bentuk A). Lewati `n = 0` (itu open chord, sudah ada di tabel).

| Kualitas | Bentuk E (root di senar 6) | Bentuk A (root di senar 5) |
|---|---|---|
| (mayor) | n, n+2, n+2, n+1, n, n | x, n, n+2, n+2, n+2, n |
| m | n, n+2, n+2, n, n, n | x, n, n+2, n+2, n+1, n |
| 7 | n, n+2, n, n+1, n, n | x, n, n+2, n, n+2, n |
| m7 | n, n+2, n, n, n, n | x, n, n+2, n, n+1, n |
| maj7 | — | x, n, n+2, n+1, n+2, n |

Contoh: F = bentuk E n=1 → `133211`; Bb = bentuk A n=1 → `x13331`.

### Power chord (step 5)

Level 1, kind `full`. Pilih yang fret-nya lebih rendah:
- root di senar 6: `n, n+2, n+2, x, x, x` dengan `n = (root − 4) mod 12`
- root di senar 5: `x, n, n+2, n+2, x, x` dengan `n = (root − 9) mod 12`

Contoh: Bb5 → `x133xx`, F#5 → `244xxx`, E5 → `022xxx`.

## Test validasi nada (wajib, `tests/voicings.test.ts`)

Untuk **setiap** voicing di tabel dan setiap hasil generator, hitung nada yang dibunyikan:

```ts
const OPEN = [4, 9, 2, 7, 11, 4];   // E A D G B e
nada[i] = (OPEN[i] + fret[i]) % 12   // lewati senar 'x'
```

Lalu pastikan:
1. Semua nada termasuk nada chord (dari kualitasnya) atau nada bass.
2. Root dan terts (atau nada sus / kwint untuk power chord) ada.
3. Untuk slash chord, nada terendah yang dibunyikan = bass.

Nada chord per kualitas (interval dari root):

| Kualitas | Interval |
|---|---|
| (mayor) | 0, 4, 7 |
| m | 0, 3, 7 |
| 7 | 0, 4, 7, 10 |
| m7 | 0, 3, 7, 10 |
| maj7 | 0, 4, 7, 11 |
| sus2 | 0, 2, 7 |
| sus4 | 0, 5, 7 |
| add9 | 0, 2, 4, 7 |
| dim | 0, 3, 6 |
| m7b5 | 0, 3, 6, 10 |
| 5 | 0, 7 |

Kalau menambah bentuk baru ke tabel, bentuk itu **harus** lolos test ini.
