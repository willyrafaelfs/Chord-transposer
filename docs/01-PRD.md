# 01 — Product Requirements (PRD)

## Latar belakang

Pengguna adalah gitaris yang mengiringi penyanyi di acara. Ia main sambil melihat chord di
HP. Penyanyi sering minta nada dinaikkan atau diturunkan secara mendadak. Mentranspose chord
di kepala saat itu juga rawan salah, apalagi kalau hasilnya jadi chord sulit seperti `A/C#`
atau chord barre.

## Pengguna & konteks pemakaian

- Satu pengguna (pemilik aplikasi), dipakai di **HP, posisi portrait**, sambil memegang gitar.
- Main **tanpa capo**.
- Lingkungan acara: pencahayaan bisa redup, Wi-Fi bisa tidak ada, waktu reaksi singkat.
- Lagu biasanya disalin dari situs chord (format chord di atas lirik).

## Tujuan

1. Ganti kunci lagu dalam **≤ 2 ketukan** jari.
2. Chord hasil transpose **selalu benar** secara musik.
3. Chord sulit bisa **disederhanakan otomatis** tanpa membuat bunyi fals.
4. Nyaman dibaca di HP saat tampil: huruf besar, kontras tinggi, layar tidak mati sendiri.

## Bukan tujuan (jangan dibangun)

- Fitur capo dalam bentuk apa pun.
- Akun, login, sinkronisasi cloud, backend.
- Mencari/mengambil lagu dari internet secara otomatis.
- Pemutar audio, metronom, tuner.

## Fitur

### MVP (wajib)

| ID | Fitur | Kriteria selesai |
|---|---|---|
| F1 | Input lagu: judul, artis (opsional), kunci asli, teks lagu | Bisa tempel teks dari situs chord; format terdeteksi otomatis |
| F2 | Deteksi chord di dua format: chord-di-atas-lirik & inline `[C]` | Lirik biasa tidak salah dianggap chord (lihat kasus uji) |
| F3 | Transpose ±½ nada & pilih kunci tujuan dari dropdown | Semua chord + bass slash berubah benar; kres/mol mengikuti kunci |
| F4 | Info kunci: "Asli C → Sekarang D (+2)" | Selalu tampil di bar atas |
| F5 | Perataan kolom chord terhadap lirik tetap terjaga | Chord tidak bergeser ke suku kata lain setelah transpose |
| F6 | Simpan, edit, hapus, cari lagu (perpustakaan) | Data tetap ada setelah browser ditutup |
| F7 | Ingat kunci & level Mode Mudah terakhir per lagu | Buka lagu lagi → langsung di kunci terakhir |

### Mode Mudah (wajib, setelah MVP)

| ID | Fitur | Kriteria selesai |
|---|---|---|
| E1 | Tiga level: Asli / Sederhana / Paling mudah | Sesuai tangga di `03-ATURAN-MUSIK.md` |
| E2 | Chord pengganti tampil besar, chord asli kecil di sebelahnya | Bisa dimatikan di pengaturan |
| E3 | Ketuk chord → diagram jari + daftar alternatif | Diagram sesuai data voicing |
| E4 | Lencana kesulitan per kunci di dropdown | ● / ●● / ●●● sesuai jumlah chord barre |

### Mode panggung (wajib)

| ID | Fitur | Kriteria selesai |
|---|---|---|
| S1 | Tema gelap, font monospace besar, ukuran font A−/A+ | Terbaca jelas dari jarak ±50 cm |
| S2 | Layar tetap menyala (Screen Wake Lock) | Layar tidak mati selama lagu terbuka (butuh HTTPS) |
| S3 | Auto-scroll dengan kecepatan bisa diatur | Berhenti saat layar disentuh, lanjut lewat tombol |
| S4 | Pas layar: font mengecil otomatis supaya baris terpanjang muat | Tidak ada baris yang di-wrap |
| S5 | Ketuk area lagu → tampil/sembunyikan kontrol | Kontrol di bawah, mudah dijangkau jempol |

### Setlist (berikutnya)

| ID | Fitur | Kriteria selesai |
|---|---|---|
| L1 | Buat setlist untuk acara, isi lagu berurutan | Urutan bisa diubah (tombol naik/turun) |
| L2 | Tiap item setlist punya kunci & level Mode Mudah sendiri | Lagu yang sama bisa beda kunci di acara berbeda |
| L3 | Pindah ke lagu berikut/sebelumnya dari mode panggung | Tombol ◀ ▶ dan geser kiri/kanan |

### Pelengkap (terakhir)

| ID | Fitur | Kriteria selesai |
|---|---|---|
| P1 | Export & import semua data (JSON) | Bisa pindah HP tanpa kehilangan lagu |
| P2 | PWA: bisa dipasang di layar utama & jalan offline | Buka tanpa internet setelah sekali dibuka |

## Ukuran keberhasilan

- Ganti kunci saat tampil tanpa berhenti main.
- Tidak ada chord salah transpose di semua kasus uji.
- Di level "Sederhana", lagu di kunci umum (C, D, G, A, E) hampir tidak ada chord barre penuh.
