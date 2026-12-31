# 06 — Kasus Uji

Semua hasil di bawah sudah dihitung dengan implementasi referensi. Setiap tabel menjadi
test di `tests/`. **Semua harus lulus.**

## A. Membaca nada (`notes.test.ts`)

| Input | Pitch class |
|---|---|
| `C` | 0 |
| `C#` | 1 |
| `Db` | 1 |
| `E#` | 5 |
| `B#` | 0 |
| `Cb` | 11 |
| `Fb` | 4 |
| `Bb` | 10 |

## B. Kunci (`keys.test.ts`)

| Kunci | Pakai |
|---|---|
| C, D, E, F#, G, A, B | SHARP |
| Db, Eb, F, Ab, Bb | FLAT |
| Am, Em, Bm, F#m, C#m, G#m, D#m | SHARP |
| Dm, Gm, Cm, Fm, Bbm | FLAT |

| Normalisasi kunci asli | Hasil |
|---|---|
| `C#` | `Db` |
| `Gb` | `F#` |
| `A#m` | `Bbm` |
| `Ebm` | `D#m` |

| Asli → Tujuan | Offset ditampilkan |
|---|---|
| C → D | +2 |
| C → Bb | −2 |
| C → F# | +6 |
| C → B | −1 |
| C → C | 0 |

## C. Transpose chord (`chord.test.ts`)

| Chord | Offset | Kunci tujuan | Hasil |
|---|---|---|---|
| `C` | +2 | D | `D` |
| `G/B` | +2 | D | `A/C#` |
| `Am` | +2 | D | `Bm` |
| `F` | +2 | D | `G` |
| `C` | +3 | Eb | `Eb` |
| `G/B` | +3 | Eb | `Bb/D` |
| `Am` | +3 | Eb | `Cm` |
| `E7` | +1 | F | `F7` |
| `C#m7` | −1 | B | `Cm7` |
| `Bbmaj7` | +2 | C | `Cmaj7` |
| `F#m7b5` | +1 | G | `Gm7b5` |
| `Dsus4` | +5 | F | `Gsus4` |
| `E7(#9)` | +2 | D | `F#7(#9)` |
| `Cadd9` | −2 | Bb | `Bbadd9` |
| `C` | +12 | C | `C` |
| `C` | −1 | B | `B` |
| `Am` | 0 | Am | `Am` |
| `Em` | +5 | Am | `Am` |
| `C` | +1 | Db | `Db` |
| `G` | +1 | Db | `Ab` |
| `Am` | +1 | Db | `Bbm` |
| `Dm` | +2 | Em | `Em` |
| `A` | +3 | C | `C` |
| `Bb` | −1 | A | `A` |
| `E#` | +2 | D | `G` |
| `Cb` | +2 | D | `C#` |
| `Fb` | +1 | F | `F` |
| `E#` | 0 | C | `E#` (offset 0 = apa adanya) |

## D. Apakah token chord? (`chord.test.ts`)

| Token | Chord? |
|---|---|
| `C`, `Am`, `G/B`, `F#m7`, `Bbmaj7`, `Csus4`, `Cadd9`, `Bm7b5`, `E7(#9)`, `Bdim`, `Caug`, `C+`, `CM7`, `D5`, `A` | ya |
| `Aku`, `Dia`, `Bila`, `Engkau`, `Bad`, `Do`, `Allah`, `Gereja`, `Bapa`, `Cinta` | tidak |

## E. Deteksi baris (`parser.test.ts`)

| Baris | Jenis |
|---|---|
| `C       G/B       Am` | chords |
| `Intro: C  G  Am  F` | chords |
| `\| C . . . \| G . . . \|` | chords |
| `(C  G)  x2` | chords |
| `C G Am F N.C.` | chords |
| `Bb  Eb/G  Fsus4` | chords |
| `A` | chords |
| `Reff:` | lyric (tidak ada chord) |
| `Verse 1` | lyric (tidak ada chord) |
| `Aku cinta pada-Mu` | lyric |
| `Am I wrong` | lyric |
| `Dia baik` | lyric |
| `E  Bad` | lyric |
| `` (kosong) | blank |

Deteksi format:

| Teks | Format |
|---|---|
| `[C]Tuhan [G/B]baik` | inline |
| `C   G\nTuhan baik` | above |
| `[Reff]\nC  G` | above (`[Reff]` bukan chord) |

## F. Transpose baris & perataan (`transposer.test.ts`)

Spasi penting — bandingkan string persis.

| Baris asli | Offset | Kunci | Hasil |
|---|---|---|---|
| `C      G/B    Am` | +2 | D | `D      A/C#   Bm` |
| `C G/B Am` | +2 | D | `D A/C# Bm` |
| `Intro: C  G/B  Am  F` | +3 | Eb | `Intro: Eb Bb/D Cm  Ab` |
| `C       G/B       Am       F` | +2 | D | `D       A/C#      Bm       G` |

Baris lirik tidak pernah berubah. Spasi di akhir baris hasil boleh dibuang.

Format inline:

| Asli | Offset | Kunci | Baris chord | Baris lirik |
|---|---|---|---|---|
| `[C]Tuhan [G/B]baik` | 0 | C | `C     G/B` | `Tuhan baik` |
| `[C]Tuhan [G/B]baik` | +2 | D | `D     A/C#` | `Tuhan baik` |

## G. Mode Mudah (`simplifier.test.ts`)

Input = chord yang sudah ditranspose.

| Chord | Level | Dimainkan | Voicing | Step |
|---|---|---|---|---|
| `A/C#` | original | `A/C#` | x4222x | 0 |
| `A/C#` | simple | `A` | x02220 | 1 |
| `D/F#` | simple | `D` | xx0232 | 1 |
| `G` | simple | `G` | 320003 | 0 |
| `Bm` | original | `Bm` | x24432 | 0 |
| `Bm` | simple | `Bm` | xx4432 | 3 |
| `Bm` | easiest | `Bm7` | x20202 | 4 |
| `F` | simple | `F` | xx3211 | 3 |
| `F` | easiest | `Fmaj7` | xx3210 | 4 |
| `Bb` | simple | `Bb` | xx3331 | 3 |
| `Bb` | easiest | `Bb5` | x133xx | 5 |
| `Bb/D` | simple | `Bb` | xx3331 | 3 |
| `C#m` | simple | `C#m` | xx2120 | 3 |
| `Db` | simple | `Db` | xx3121 | 3 |
| `C#` | simple | `C#` | xx3121 | 3 |
| `F#m7` | simple | `F#m7` | 2x222x | 0 |
| `Bm7b5` | simple | `Bm7b5` | x2323x | 0 |
| `Gmaj7` | easiest | `Gmaj7` | 320002 | 0 |
| `Esus4` | easiest | `Esus4` | 022200 | 0 |

Aturan pengaman (harus `false`):

| Asli | Pengganti | Sah? |
|---|---|---|
| `Bm` | `B` | tidak (minor → mayor) |
| `A` | `Am` | tidak (mayor → minor) |
| `Bm7b5` | `Bm` | tidak (kwint berubah) |
| `Esus4` | `E` | tidak (sus dibuang) |
| `A/C#` | `A` | ya |
| `F#m7` | `F#m` | ya |
| `F` | `Fmaj7` | ya |

## H. Lencana kesulitan (`key-difficulty.test.ts`)

Lagu: satu baris chord `C  G  Am  F`, kunci asli C.

| Kunci | Level | Chord hasil | Jumlah level 3 | Lencana |
|---|---|---|---|---|
| C | original | C G Am F | 1 (F) | ●● |
| G | original | G D Em C | 0 | ● |
| D | original | D A Bm G | 1 (Bm) | ●● |
| Eb | original | Eb Bb Cm Ab | 4 | ●●● |
| Eb | simple | semua pakai bentuk mini (level 2) | 0 | ● |

## I. Tempel pintar (`paste-cleaner.test.ts`)

Contoh halaman berantakan: `docs/contoh-tempel.txt` (menu, judul, `Do = C`, iklan & URL di tengah
lagu, NBSP, karakter lebar-nol, komentar, dan indeks artis `A`–`H` di bawah).

| Hasil | Nilai |
|---|---|
| `ok` | `true` |
| `content` | sama persis dengan `docs/contoh-lagu.txt` mulai baris `Intro:` sampai akhir (tanpa baris kosong di akhir) |
| `removedBefore` | 6 |
| `removedAfter` | 13 |
| `removedInside` | 2 |

Teks yang sama dengan `\n` diganti `\r\n` harus memberi hasil yang sama.

Kasus kecil (`\n` = ganti baris, `\t` = tab):

| Input | `ok` | `content` |
|---|---|---|
| `Judul\n\nIntro\nC  G  Am  F\nLirik satu dua` | true | `Intro\nC  G  Am  F\nLirik satu dua` |
| `A\nB\nC\nMenu\n\nA\nAku datang padaMu` | true | `A\nAku datang padaMu` |
| `C\tG\nKasih setia` | true | `C       G\nKasih setia` (C + 7 spasi) |
| `Menu\nG\nLirik lagu ini\n\nKomentar\nBagus sekali lagunya` | true | `G\nLirik lagu ini` |
| `Menu atas\n[C]Tuhan [G/B]baik\n[Am]sela[F]manya\nKomentar` | true | `[C]Tuhan [G/B]baik\n[Am]sela[F]manya` |
| `Hanya teks biasa\ntanpa chord` | false | `Hanya teks biasa\ntanpa chord` |

## J. Metadata (`song-meta.test.ts`)

`extractKeyHint([baris])`:

| Baris | Hasil |
|---|---|
| `Do = C` | `C` |
| `Do=G` | `G` |
| `do = f#` | `F#` |
| `Kunci: Bb` | `Bb` |
| `Key: Am` | `Am` |
| `Nada dasar: D` | `D` |
| `Kunci dasar = Ebm` | `D#m` (dinormalkan) |
| `Intro (Do = A)` | `A` |
| `Chord: D` | `null` |
| `Dolar = C` | `null` |

`extractCapo([baris])`:

| Baris | Hasil |
|---|---|
| `Capo 2` | 2 |
| `Capo: 3` | 3 |
| `capo 0` | `null` |
| `Tanpa capo` | `null` |

`extractTitleArtist([baris])`:

| Baris | Judul | Artis |
|---|---|---|
| `Chord Lagu Contoh - Penyanyi Contoh` | Lagu Contoh | Penyanyi Contoh |
| `Kunci Gitar Lagu Pagi – Band Contoh` | Lagu Pagi | Band Contoh |
| `Lirik dan Chord Lagu Pagi - Band Contoh` | Lagu Pagi | Band Contoh |
| `Chord Kunci Gitar Lagu Pagi - Band Contoh` | Lagu Pagi | Band Contoh |
| `Lagu Pagi - Band Contoh Chord` | Lagu Pagi | Band Contoh |
| `Lagu Pagi (Chord Gitar) - Band Contoh` | Lagu Pagi | Band Contoh |
| `Chord Lagu Pagi - Band Contoh \| Situs Chord` | Lagu Pagi | Band Contoh |
| `Chord Dan - Band Contoh` | Dan | Band Contoh |
| `Kunci Gitar Dan Lagi - Band Contoh` | Dan Lagi | Band Contoh |
| `Chord & Lirik Pagi Hari - Band Contoh` | Pagi Hari | Band Contoh |
| `Chord Gitar Terbaru` | `null` | |
| `chordcontoh.com - Chord Terlengkap` | `null` | |
| `Beranda - Kontak` | `null` | |

Header dari `docs/contoh-tempel.txt` → kunci `C`, capo `null`, judul `Lagu Contoh`, artis `Penyanyi Contoh`.

## K. Tebak kunci (`key-detect.test.ts`)

Input: satu baris chord (dipisah dua spasi), atau file.

| Chord | Kunci | Keyakinan |
|---|---|---|
| `C G Am F` | C | low |
| `Am F C G` | Am | low |
| `G D Em C` | G | low |
| `D A Bm G` | D | low |
| `Em C G D` | Em | low |
| `E B C#m A` | E | low |
| `Bb F Gm Eb` | Bb | low |
| `A E/G# F#m D` | A | low |
| `Cm Ab Eb Bb` | Cm | low |
| `F Bb C F` | F | high |
| `Dm Bb C A7 Dm` | Dm | high |
| `G/B C D G` | G | high |
| `C Am F G7 C` | C | high |
| `Dsus4 D` | D | high |
| `C` | C | high |
| (tidak ada chord) | `null` | |
| `docs/contoh-lagu.txt` | C | high |

## L. Bagikan (`share-target.test.ts`)

Input ditulis sebagai parameter yang sudah di-decode. `—` = parameter tidak ada.

| share_title | share_text | share_url | Hasil |
|---|---|---|---|
| — | — | — | `null` |
| (hanya `?foo=1`) | | | `null` |
| `  ` | (kosong) | — | `null` |
| `Chord Lagu Pagi - Band Contoh \| Situs` | — | `https://contoh.com/lagu` | title `Chord Lagu Pagi - Band Contoh \| Situs`, text `""`, url `https://contoh.com/lagu` |
| — | `https://contoh.com/lagu` | — | title `""`, text `""`, url `https://contoh.com/lagu` |
| — | `"C  G\nLirik lagu ini"\nhttps://contoh.com/lagu#:~:text=Lirik%20lagu` | — | text `C  G\nLirik lagu ini`, url `https://contoh.com/lagu` |
| — | `C  G\nLirik lagu ini` | — | text `C  G\nLirik lagu ini`, tanpa url |
| — | `https://contoh.com/a` | `https://contoh.com/b` | text `""`, url `https://contoh.com/b` |
| — | — | `http://contoh.com/lagu` | text `""`, tanpa url (bukan https) |
| — | `\n   C   G\nLirik lagu ini\n` | — | text `   C   G\nLirik lagu ini` (spasi awal baris pertama tetap) |

## M. Link pencarian (`search-link.test.ts`)

| Judul | Artis | Hasil |
|---|---|---|
| `Lagu Pagi` | `` | `https://www.google.com/search?q=Lagu%20Pagi%20chord` |
| `Lagu Pagi` | `Band Contoh` | `https://www.google.com/search?q=Lagu%20Pagi%20Band%20Contoh%20chord` |
| `Rock & Roll` | `` | `https://www.google.com/search?q=Rock%20%26%20Roll%20chord` |
| `  ` | `` | `null` |

## N. Sumber lagu (`schema.test.ts`)

| `sourceUrl` saat dimuat/diimpor | Hasil |
|---|---|
| `https://contoh.com/lagu` | dipertahankan |
| `http://contoh.com/lagu` | dibuang |
| `javascript:alert(1)` | dibuang |
| `https://` + 2100 karakter | dibuang |
| tidak ada (data lama) | lagu tetap valid, tanpa `sourceUrl` |
