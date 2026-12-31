# 02 — Arsitektur

## Prinsip

- **Core murni** (`src/core/`): logika musik tanpa DOM & tanpa storage. 100% dites.
- **Store** (`src/store/`): satu-satunya tempat yang membaca/menulis `localStorage`.
- **UI** (`src/ui/`): membaca store, memanggil core, merender DOM.
- Alur satu arah: `teks asli + offset + easyLevel → core → model tampilan → render`.

## Struktur folder

```
chord-transposer/
├─ CLAUDE.md
├─ docs/
├─ index.html
├─ package.json
├─ tsconfig.json              → kode aplikasi (browser) + tests
├─ tsconfig.node.json         → vite.config.ts + scripts/ (Node, saat build)
├─ vite.config.ts             → base './', plugin service worker
├─ .github/workflows/deploy.yml → test + build + deploy ke GitHub Pages
├─ scripts/
│  ├─ service-worker.ts      → isi sw.js (daftar precache, versi = hash isi) — fungsi murni, dites
│  └─ pwa-plugin.ts          → plugin Vite: tulis dist/sw.js setelah build
├─ public/
│  ├─ manifest.webmanifest
│  └─ icons/                 → icon.svg & icon-maskable.svg (sumber) + PNG 192/512/180
├─ src/
│  ├─ main.ts                → bootstrap + router hash
│  ├─ styles/
│  │  └─ main.css
│  ├─ core/
│  │  ├─ notes.ts            → nama nada, pitch class, tabel # dan b
│  │  ├─ keys.ts             → daftar kunci, aturan #/b per kunci, hitung offset
│  │  ├─ chord.ts            → parseChord, formatChord, transposeChord
│  │  ├─ quality.ts          → analisis kualitas chord (terts, kwint, ekstensi) & core chord
│  │  ├─ parser.ts           → deteksi format, deteksi baris chord, tokenisasi
│  │  ├─ transposer.ts       → transpose seluruh lagu + jaga perataan kolom
│  │  ├─ voicings.ts         → tabel bentuk chord + generator barre & power chord
│  │  ├─ fretboard.ts        → hitung nada dari fret (dipakai test validasi & diagram)
│  │  ├─ simplifier.ts       → tangga Mode Mudah
│  │  ├─ key-difficulty.ts   → skor kesulitan per kunci (lencana)
│  │  ├─ paste-cleaner.ts    → tempel pintar: normalisasi + potong bagian lagu (09-TEMPEL-PINTAR.md)
│  │  ├─ song-meta.ts        → kunci tertulis, capo sumber, judul & artis dari teks
│  │  └─ key-detect.ts       → tebak kunci asli dari chord
│  ├─ store/
│  │  ├─ schema.ts           → tipe data tersimpan + versi + migrasi
│  │  └─ store.ts            → load/save, CRUD lagu & setlist, export/import
│  └─ ui/
│     ├─ router.ts
│     ├─ search-link.ts      → URL tombol "Cari chord" (fungsi murni)
│     ├─ components/         → tombol, dialog, diagram chord (SVG)
│     ├─ screens/
│     │  ├─ library.ts       → daftar lagu + cari
│     │  ├─ editor.ts        → tambah/edit lagu
│     │  ├─ song-screen.ts   → tampilan lagu + kontrol (mode panggung), dipakai lagu & setlist
│     │  ├─ viewer.ts        → #/song/:id (kunci & level disimpan ke lagu)
│     │  ├─ setlists.ts      → daftar & edit setlist
│     │  ├─ setlist-play.ts  → #/setlist/:id/play/:index (kunci & level disimpan ke item setlist)
│     │  └─ settings.ts
│     └─ platform/
│        ├─ wake-lock.ts
│        ├─ auto-scroll.ts
│        ├─ service-worker.ts → daftarkan sw.js (produksi + HTTPS saja)
│        └─ share-target.ts  → baca ?share_title/text/url saat dibuka dari Bagikan (Android)
└─ tests/
   ├─ notes.test.ts
   ├─ keys.test.ts
   ├─ chord.test.ts
   ├─ parser.test.ts
   ├─ transposer.test.ts
   ├─ voicings.test.ts       → validasi nada setiap bentuk chord
   ├─ simplifier.test.ts
   ├─ key-difficulty.test.ts
   ├─ paste-cleaner.test.ts
   ├─ song-meta.test.ts
   ├─ key-detect.test.ts
   ├─ search-link.test.ts
   └─ share-target.test.ts
```

## Tipe data inti (core)

```ts
// notes.ts
export type PitchClass = 0|1|2|3|4|5|6|7|8|9|10|11;
export type Accidental = 'sharp' | 'flat';

// keys.ts
export type KeyName = string;           // "C", "Eb", "F#m", "Bbm", ...
export interface KeyInfo {
  name: KeyName;
  root: PitchClass;
  minor: boolean;
  accidental: Accidental;               // dipakai saat menulis nama chord hasil transpose
}

// chord.ts
export interface Chord {
  root: PitchClass;
  rootText: string;                     // ejaan asli, mis. "Bb"
  quality: string;                      // teks apa adanya setelah root, mis. "m7b5", "sus4", "7(#9)"
  bass?: PitchClass;
  bassText?: string;
}

// quality.ts
export type Third = 'major' | 'minor' | 'sus2' | 'sus4' | 'none';
export type Fifth = 'perfect' | 'dim' | 'aug';
export interface QualityInfo {
  third: Third;
  fifth: Fifth;
  extensions: string[];                 // "7", "maj7", "9", "add9", "6", ...
  coreQuality: string;                  // "", "m", "dim", "aug", "sus2", "sus4", "5"
}

// parser.ts
export type SongFormat = 'above' | 'inline';
export interface ChordToken {
  col: number; text: string; chord: Chord | null;  // null = label/simbol
  original?: string;                              // diisi Mode Mudah: chord hasil transpose sebelum diganti
}
export type ParsedLine =
  | { kind: 'chords'; tokens: ChordToken[] }   // baris chord (format above, atau hasil konversi inline)
  | { kind: 'lyric'; text: string }
  | { kind: 'blank' };

// voicings.ts
export type Fret = number | null;               // null = senar tidak dibunyikan (x)
export interface Voicing {
  frets: Fret[];                                // 6 elemen, senar E rendah → e tinggi
  level: 1 | 2 | 3;                             // 1 mudah, 2 sedang, 3 barre penuh/sulit
  kind: 'full' | 'mini';
}

// simplifier.ts
export type EasyLevel = 'original' | 'simple' | 'easiest';
export interface PlayedChord {
  original: string;        // chord setelah transpose, mis. "A/C#"
  played: string;          // chord yang dimainkan, mis. "A"
  voicing: Voicing | null;
  step: 0 | 1 | 2 | 3 | 4 | 5;
}
```

## Data tersimpan (store)

Satu key `localStorage`: `chord-transposer:v1`.

```ts
interface StoredData {
  version: 1;
  songs: Song[];
  setlists: Setlist[];
  settings: Settings;
}

interface Song {
  id: string;                    // crypto.randomUUID()
  title: string;
  artist?: string;
  originalKey: KeyName;          // kunci saat lagu ditulis
  content: string;               // TEKS ASLI, tidak pernah diubah oleh transpose
  lastOffset: number;            // -11..11, kunci terakhir dipakai
  lastEasyLevel: EasyLevel;
  createdAt: number;             // Date.now()
  updatedAt: number;             // terakhir isi lagu diubah (bukan saat ganti kunci)
  lastOpenedAt: number;          // terakhir dibuka; urutan perpustakaan (terbaru di atas)
  sourceUrl?: string;            // link sumber, hanya https://, ≤ 2048 karakter (skema tetap versi 1)
}

interface Setlist {
  id: string;
  name: string;
  date?: string;                 // "YYYY-MM-DD" (tanggal lokal)
  items: { songId: string; offset: number; easyLevel: EasyLevel }[];
  createdAt: number;
  updatedAt: number;
}

interface Settings {
  fontSize: number;              // px, default 18
  fitToScreen: boolean;          // default true
  showOriginalChord: boolean;    // default true
  defaultEasyLevel: EasyLevel;   // default 'simple'
  scrollSpeed: number;           // px per detik, default 20
  theme: 'dark' | 'light';       // default 'dark'
}
```

Draft editor disimpan di key terpisah `chord-transposer:draft` (tidak ikut export/import):

```ts
interface EditorDraft {
  songId: string | null;         // null = lagu baru
  title: string;
  artist: string;
  originalKey: KeyName;
  content: string;
  savedAt: number;
}
```

Aturan store:
- Semua akses `localStorage` dibungkus `try/catch`. Kalau gagal, aplikasi tetap jalan (data di memori) dan tampilkan peringatan.
- Kalau `version` berubah di masa depan, tulis fungsi migrasi di `schema.ts`. Jangan pernah membuang data lama.
  Data yang rusak/tidak terbaca disalin dulu ke key `chord-transposer:backup:<waktu>` sebelum ditimpa.
  Data dari versi yang lebih baru tidak ditimpa sama sekali (aplikasi jalan di memori + peringatan).
- Import JSON: validasi struktur dulu, tampilkan ringkasan ("12 lagu, 2 setlist"), minta konfirmasi, lalu gabungkan berdasarkan `id`
  (`mergeData` di `schema.ts`): id baru ditambahkan; id yang sudah ada diganti versi file **hanya kalau** `updatedAt`-nya
  lebih baru; tidak ada yang dihapus; item setlist yang lagunya tidak ada dibuang; pengaturan perangkat tidak diubah.
- Export: seluruh `StoredData` (tanpa draft) sebagai file `chord-transposer-YYYY-MM-DD.json`.

## Alur data saat menampilkan lagu

```
Song.content ──► parser.parseSong()            → ParsedLine[]
                 │
offset ─────────►transposer.transposeSong()    → ParsedLine[] (chord sudah digeser, kolom sudah dirapikan)
                 │
easyLevel ──────►simplifier.simplifySong()     → ParsedLine[] + Map<string, PlayedChord>
                 │
                 ▼
            ui/screens/viewer.ts (render)
```

Fungsi utama yang diekspos core:

```ts
parseSong(text: string): { format: SongFormat; lines: ParsedLine[] }
transposeSong(lines: ParsedLine[], offset: number, targetKey: KeyInfo): ParsedLine[]
simplifyChord(chord: string, level: EasyLevel): PlayedChord
simplifySong(lines: ParsedLine[], level: EasyLevel, cache?: Map<string, PlayedChord>): { lines: ParsedLine[]; played: Map<string, PlayedChord> }
keyDifficulty(lines: ParsedLine[], originalKey: KeyInfo, level: EasyLevel, cache?: Map<string, PlayedChord>): Map<KeyName, 1 | 2 | 3>
// cache opsional (kunci `level|chord`), dimiliki pemanggil (mis. layar lagu) — core tetap tanpa state global
```

## Routing (hash)

| Hash | Layar |
|---|---|
| `#/` | Perpustakaan |
| `#/song/new` | Editor (baru) |
| `#/song/:id/edit` | Editor (ubah) |
| `#/song/:id` | Tampilan lagu |
| `#/setlists` | Daftar setlist |
| `#/setlist/:id` | Edit setlist |
| `#/setlist/:id/play/:index` | Tampilan lagu dalam setlist |
| `#/settings` | Pengaturan |

Dibuka dari menu **Bagikan** Android: `./?share_title=…&share_text=…&share_url=…`. `main.ts`
membaca query ini sekali sebelum router jalan, menghapusnya dengan `history.replaceState`, lalu
membuka `#/song/new` (lihat `09-TEMPEL-PINTAR.md` §7).

## Deploy

Wake Lock dan PWA **wajib HTTPS**. Saat `npm run dev -- --host` dibuka dari HP lewat IP lokal
(http), keduanya tidak aktif — itu normal. Untuk pemakaian nyata, deploy `dist/` ke
GitHub Pages / Netlify / Vercel (semuanya gratis & HTTPS). Langkahnya: `docs/08-DEPLOY.md`.

PWA: `sw.js` dibuat saat build dan menyimpan **semua** file `dist/` (precache), lalu melayani
dari cache (aplikasi terbuka tanpa internet). Didaftarkan hanya di build produksi & konteks aman
(`src/ui/platform/service-worker.ts`). Versi baru → cache lama dihapus, halaman memberi tahu.
