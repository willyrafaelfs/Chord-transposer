# 08 — Deploy (HTTPS) & pasang di HP

Fitur **layar tetap menyala** dan **PWA** (dipasang di layar utama, jalan offline) hanya aktif
di HTTPS. Alamat `http://192.168.x.x:5173` dari `npm run dev -- --host` tidak bisa memakainya.
Itu normal.

## Pilihan A — GitHub Pages (disarankan, otomatis)

Workflow `.github/workflows/deploy.yml` menjalankan `npm test` + `npm run build` lalu
mempublikasikan `dist/` setiap ada push ke `main`. Kalau test gagal, tidak ada yang dipublikasikan.

1. Buka repo di GitHub → **Settings** → **Pages**.
2. Di **Build and deployment → Source**, pilih **GitHub Actions** (cukup sekali).
3. Buka tab **Actions** → workflow **Deploy ke GitHub Pages**.
   - Kalau run terakhir gagal (terjadi kalau dijalankan sebelum langkah 2), buka run itu →
     **Re-run all jobs**.
   - Atau klik **Run workflow** → **Run workflow**.
4. Tunggu sampai kedua job (build, deploy) bercentang hijau, sekitar 1–2 menit.
   Alamatnya tampil di job **deploy**: `https://<username>.github.io/Chord-transposer/`.
5. Selanjutnya setiap `git push` ke `main` otomatis memperbarui situs.

## Pilihan B — Netlify

- **Cara cepat (manual):** `npm run build` → buka <https://app.netlify.com/drop> → seret
  folder `dist/` ke halaman itu → dapat alamat `https://<nama>.netlify.app`. Setiap ada
  perubahan, ulangi langkah ini.
- **Otomatis dari GitHub:** Add new site → Import from Git → pilih repo →
  Build command `npm run build`, Publish directory `dist`.

Build memakai path relatif (`base: './'`), jadi hasil build yang sama jalan di kedua hosting.

## Pindahkan data ke alamat baru

Data disimpan di browser **per alamat**. Lagu yang dimasukkan lewat `http://192.168.x.x:5173`
tidak otomatis muncul di alamat HTTPS.

1. Di HP, buka alamat lama → **Pengaturan** → **Export**. File `chord-transposer-YYYY-MM-DD.json`
   terunduh.
2. Buka alamat baru → **Pengaturan** → **Import** → pilih file tadi → periksa ringkasan → **Import**.

Import tidak pernah menghapus data. Kalau lagu yang sama ada di kedua tempat, versi yang
terakhir diedit yang dipakai. Pengaturan di perangkat tujuan tidak diubah.

## Pasang di layar utama

- **Android (Chrome):** buka alamat HTTPS → menu ⋮ → **Instal aplikasi** /
  **Tambahkan ke layar utama**.
- **iPhone/iPad (Safari):** tombol **Bagikan** → **Tambahkan ke Layar Utama**.

## Cek setelah dipasang

- [ ] **Offline:** buka aplikasi sekali saat online, aktifkan mode pesawat, lalu buka dari ikon.
  Semua layar dan lagu tetap ada.
- [ ] **Layar tetap menyala:** buka sebuah lagu. Ikon ☾ di bar atas **tidak** muncul berarti
  aktif. Biarkan HP tanpa disentuh melewati batas waktu layar mati.
- [ ] **Versi baru:** setelah deploy berikutnya, buka aplikasi saat online. Muncul pesan
  "Versi baru aplikasi sudah terpasang…". Tutup lalu buka lagi.

## Menu Bagikan (Android)

Setelah Fase 14 di-deploy, **Chord Transposer** muncul di menu **Bagikan** Chrome kalau aplikasinya
dipasang lewat Chrome. Chrome memperbarui aplikasi yang sudah terpasang secara berkala, jadi bisa
butuh waktu. Kalau tidak kunjung muncul: **Export dulu** (lihat Cadangan), hapus aplikasi dari
layar utama, pasang ulang dari Chrome, lalu Import kalau lagunya hilang.

## Cadangan

Menghapus data situs/riwayat browser atau mencopot aplikasi akan menghapus lagu. Export
secara berkala (misalnya sebelum acara) dan simpan file JSON-nya di tempat lain.
