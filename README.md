# Takar Ransum Unggas

Aplikasi penghitung campuran pakan termurah untuk ayam petelur, ayam kampung, itik petelur, dan bebek pedaging. Bisa dipasang di HP Android dan berjalan tanpa internet. Tidak ada server dan tidak perlu login. Semua data tersimpan di HP pengguna.

## Menjalankan di komputer

Perlu [Node.js](https://nodejs.org) versi 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat yang muncul, biasanya http://localhost:5173. Mode tanpa internet **tidak aktif** di sini. Untuk mencobanya, pakai hasil build:

```bash
npm run build
npm run preview     # http://localhost:4173
```

## Menguji

```bash
npm run lint
npm test            # uji hitungan, format angka, dan penyimpanan
npx playwright install chromium   # sekali saja
npm run build && npm run test:e2e # uji tampilan 360 px dan tanpa internet
```

Uji tampilan memakai isi folder `dist`, jadi jalankan `npm run build` lebih dulu.

## Mengunggah ke hosting

1. Jalankan `npm run build`.
2. Unggah **seluruh isi** folder `dist` ke hosting berkas statis, misalnya Netlify, Cloudflare Pages, GitHub Pages, atau cPanel. Alamat utama maupun subfolder sama-sama bisa.
3. Pastikan alamatnya memakai **https**. Tanpa https, aplikasi tidak bisa dipasang dan tidak jalan tanpa internet.
4. Bila hosting punya pengaturan cache, jangan simpan `sw.js` dan `index.html` terlalu lama (pakai `Cache-Control: no-cache`), supaya versi baru cepat sampai ke pengguna.

Jangan mengganti alamat setelah dipakai orang. Data tersimpan per alamat, jadi pengguna harus memindahkannya lewat file cadangan.

## Memasang di alamat web

Setiap perubahan di cabang `main` diuji, dibangun, lalu dipasang ke GitHub Pages oleh `.github/workflows/pasang.yml`. Sekali saja, buka **Settings > Pages** dan pilih **GitHub Actions** pada bagian Source. Di akun GitHub gratis, repositorinya harus Public.

Aplikasi memeriksa versi baru saat dimuat, saat dibuka kembali, saat internet kembali, dan setiap jam (`src/tampilan/versi.ts`). Pengguna juga bisa menekan **Lainnya > Periksa versi baru**. Versi baru terpasang sendiri bila aplikasi baru dibuka dan belum disentuh, atau sudah 5 menit tidak disentuh. Selama aplikasi dipakai, yang muncul hanya pesan dengan tombol **Perbarui**. Data di IndexedDB tidak disentuh.

## Memasang di HP Android

Buka alamatnya di Chrome saat ada internet, lalu tekan menu **Lainnya > Pasang aplikasi**. Bila tombol itu tidak ada, tekan titik tiga di Chrome lalu **Instal aplikasi**. Sesudah itu aplikasi bisa dibuka tanpa internet.

## Susunan folder

| Folder | Isi |
| --- | --- |
| `src/mesin/data.ts` | Target nutrisi, bahan, batas, dan sumber. Bahan sama dengan versi 1; `LAMA` menyimpan target versi 1 |
| `src/mesin/hitung.ts` | `solve`, `calc`, `check` dari versi 1, ditambah pembulatan dan pesan |
| `src/mesin/saran.ts` | Jalan keluar saat target nutrisi belum bisa dicapai: batas yang bisa dicapai dan bahan yang membantu |
| `src/mesin/ringkas.ts` | Daftar belanja dan teks WhatsApp |
| `src/simpan/` | IndexedDB (Dexie), cadangan, dan pemulihan |
| `src/tampilan/` | Halaman dan komponen |
| `tests/acuan/` | Salinan versi 1 sebagai pembanding uji. Jangan diubah |

## Mengubah angka nutrisi

`tests/unit/mesin.test.ts` memastikan bahan dan acuan `LAMA` sama persis dengan versi 1, dan mengunci target yang berlaku. Bila angka memang harus diganti berdasarkan sumber baru, uji itu akan gagal dan perlu disesuaikan dengan sadar.

## Ayam kampung

Pilihan "Ayam kampung" bernama "Ayam KUB" di versi 1. Sejak 31 Desember 2026 acuannya ayam KUB-2, atas permintaan pemilik. Sumber utamanya materi *Potensi Produktivitas Ayam KUB-2*, Balai Penelitian Ternak, Tabel 1 (ransum yang diberikan saat membentuk KUB-2).

| Fase | Protein, energi, kalsium | Lisin dan metionin | Jumlah makan |
| --- | --- | --- | --- |
| Starter, 0–4 minggu | KUB-2: 21–23%, 2.850–2.900 kkal/kg, 0,9–1,2% (dipakai batas bawahnya) | SNI 7783-1:2022 Mutu I dan Juknis BPTP Riau (2021) | Buku ayam KUB umum, 12,5 g |
| Grower, 5–20 minggu | KUB-2: 17,5%, 2.800 kkal/kg, 0,9% | KUB-2 | Buku ayam KUB umum, 59 g |
| Bertelur, di atas 20 minggu | KUB-2: 16,1%, 2.800 kkal/kg, 3,2% | KUB-2 | KUB-2: 90–100 g, dipakai 95 g |

Angka itu kadar gizi terhitung, bukan SNI. Fosfor tersedia, serat, dan kalsium maksimum grower dan bertelur tetap dari versi 1. Sumbernya memakai fosfor tanpa menyebut total atau tersedia, jadi tidak disalin.

Formula dengan acuan versi 2 (KUB-1) tetap memakai `STARTER_KUB1` sampai pengguna menekan "Pakai target baru". Daftar strain ada di `src/mesin/strain.ts`; pilihannya hanya keterangan dan tidak mengubah target. Kode datanya tetap `kub` supaya formula lama terbaca.

### Pilihan per minggu

Pilihan "Umur per minggu" (`MINGGU` di `src/mesin/data.ts`) hanya mengganti jumlah makan. Target nutrisi tetap per fase karena sumbernya tidak memberi angka per minggu.

| Minggu | Sumber jumlah makan |
| --- | --- |
| 1–4 | Buku Saku Ayam KUB BPTP Sumatera Utara, Tabel 3 (Balitnak) |
| 5–24 | Juknis BPTP Riau (2021), Tabel 4 dan 6, mengutip Iskandar (2017) |
| 25 ke atas | 95 g, tengah dari 90–100 g untuk KUB-2 (materi Balitnak) |

Tabel mingguan khusus KUB-2 belum ditemukan. Materi Balitnak mencatat konsumsi sampai 10 minggu sebesar 2.557 g (KUB-2) dan 2.950 g (KUB-2 kaki kuning), sedangkan tabel ini berjumlah 2.191 g.

Rata-rata minggu 1–4 dan 5–20 sama dengan jumlah makan bawaan fasenya (12,5 g dan 59 g). Pilihan bawaannya "Rata-rata semua minggu", jadi formula lama tidak berubah.

## Target dari SNI

Sumber: buku *Kumpulan SNI Pakan 2023*, Direktorat Pakan, Kementerian Pertanian. Disetujui pemilik pada 31 Desember 2026.

| Ternak | SNI |
| --- | --- |
| Ayam petelur, 6 fase | 8290.1 sampai 8290.6:2016 |
| Itik petelur, 3 fase | 3908, 3909, dan 3910:2017 |
| Bebek pedaging, 2 fase | 8507 dan 8508:2018 |

- SNI memakai fosfor total, aplikasi memakai fosfor tersedia. Target fosfor tetap dari versi 1.
- SNI tidak mengatur jumlah makan. Angkanya tetap dari versi 1; fase baru ayam petelur memakai angka fase versi 1 yang umurnya paling banyak sama.
- SNI 8290 sudah punya edisi 2024 yang belum dipakai.
- Nomor fase tersimpan di formula pengguna, jadi fase baru ditambahkan di belakang dan urutan tampilnya diatur `URUTAN`.
- Formula lama tetap memakai umur dan target lama sampai pengguna menekan "Pakai target baru".

## Perbedaan pembulatan dengan versi 1

Mesin hitungnya sama. Yang berbeda hanya langkah pembulatan ke 0,01%:

- Sisa pembulatan tidak pernah mendorong bahan melewati batasnya. Di versi 1, dedak pada itik bertelur menjadi 50,01% padahal batasnya 50%.
- Bila target gagal hanya karena pembulatan, takaran dihaluskan ke 0,001%. Di versi 1, metionin pada KUB grower dan bertelur dilaporkan kurang karena hal ini.

Selisih biaya tetap di bawah Rp1 per kg pada semua 11 fase versi 1.
