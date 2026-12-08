# Zedify

Web pemutar musik bertema **piringan hitam & majalah musik**. Lagu diambil dari beberapa layanan gratis (iTunes, YouTube, Audius), lengkap dengan **lirik bergerak** yang mengikuti lagu. Bisa dipakai di laptop maupun HP.

---

## Daftar isi

1. [Menjalankan project](#1-menjalankan-project)
2. [Bahasa pemrograman](#2-bahasa-pemrograman)
3. [Library & framework](#3-library--framework)
4. [API yang dipakai](#4-api-yang-dipakai)
5. [Tools](#5-tools)
6. [Struktur folder](#6-struktur-folder)
7. [Cara kerja](#7-cara-kerja)
8. [Desain](#8-desain)
9. [Perintah npm](#9-perintah-npm)
10. [Keterbatasan](#10-keterbatasan)

---

## 1. Menjalankan project

Butuh **Node.js** (versi 24 atau lebih baru, karena script `resolve-videos.mjs` membaca file TypeScript secara langsung).

```bash
npm install          # pasang semua library
npm run dev          # jalankan di http://localhost:5173
```

**Supaya lagu bisa diputar penuh lewat YouTube** (opsional):

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `VITE_YOUTUBE_API_KEY=` dengan API key **YouTube Data API v3** dari Google Cloud Console.
3. Di Google Cloud, batasi key itu ke *HTTP referrer* `localhost:5173/*` (dan alamat IP laptop jika dibuka dari HP, mis. `192.168.x.x:5173/*`).
4. Restart `npm run dev`.

> `.env.local` sudah masuk `.gitignore`, jadi key tidak ikut terunggah. **Jangan pernah membagikan isinya.**
> Tanpa key pun aplikasi tetap jalan: lagu iTunes diputar sebagai cuplikan 30 detik, lagu Audius tetap penuh.

**Membuka dari HP:** sambungkan HP ke Wi-Fi yang sama dengan laptop, lalu buka alamat `Network` yang muncul di terminal saat `npm run dev` (contoh: `http://192.168.x.x:5173`).

---

## 2. Bahasa pemrograman

| Bahasa | Dipakai untuk |
|---|---|
| **TypeScript** | Hampir semua kode aplikasi (`src/`). JavaScript plus tipe data, sehingga banyak kesalahan ketahuan sebelum web dijalankan. |
| **TSX** | TypeScript dengan sintaks mirip HTML, untuk membuat tampilan dengan React. |
| **CSS** (lewat Tailwind) | Warna, huruf, tata letak, animasi piringan berputar. |
| **HTML** | Hanya `index.html`, wadah kosong yang diisi React. |
| **JavaScript** (Node.js) | Script `scripts/resolve-videos.mjs`. |
| **JSON** | Data, seperti `video-ids.json` dan `package.json`. |
| **SVG** | Ikon tab browser (`public/favicon.svg`). |

---

## 3. Library & framework

| Nama | Fungsi |
|---|---|
| **React 19** | Membangun tampilan dari komponen kecil yang bisa dipakai ulang. |
| **Vite 8** | Server pengembangan yang cepat (perubahan kode langsung tampil) dan pengemas web untuk dipublikasikan. |
| **Tailwind CSS v4** | Styling lewat nama class (`text-rust`, `rounded-full`). Tema warna & huruf diatur di `src/index.css`. |
| **Zustand 5** | Penyimpanan keadaan bersama: lagu yang diputar, antrian, volume, halaman aktif, panel lirik. |
| **lucide-react** | Ikon (play, pause, next, mikrofon, dll.). |
| **Fontsource** | Huruf yang dibundel di project: **Fraunces** (judul & logo), **Instrument Sans** (teks), **JetBrains Mono** (label kecil). |

---

## 4. API yang dipakai

| API | Untuk apa | Butuh key? | Batasan |
|---|---|---|---|
| **iTunes Search API** (Apple) | Mencari lagu: judul, artis, album, sampul, cuplikan audio 30 detik. Sumber utama playlist & pencarian. | Tidak | ±20 permintaan per menit |
| **YouTube Data API v3** | Mencari video YouTube yang cocok dengan lagu iTunes agar bisa diputar penuh. | **Ya** (`.env.local`) | 10.000 unit/hari; 1 pencarian = 100 unit (±100 lagu baru per hari). Reset ±15:00 WIB. |
| **YouTube IFrame Player API** | Memutar video YouTube di dalam web. | Tidak | Pemutar wajib terlihat minimal 200×200 px (aturan YouTube). |
| **Audius API** | Platform musik terbuka; lagu bisa diputar **penuh, gratis, tanpa batas**. Dipakai untuk playlist berlabel "Penuh" dan bagian Trending. | Tidak | Kebanyakan musisi independen. |
| **LRCLIB** | Lirik tersinkron (berstempel waktu) untuk fitur lirik bergerak. | Tidak | Tidak semua lagu tersedia. |

---

## 5. Tools

| Tool | Fungsi |
|---|---|
| **Node.js** + **npm** | Menjalankan Vite, build, script, dan memasang library. |
| **VS Code** | Editor kode. |
| **Google Cloud Console** | Membuat & membatasi API key YouTube. |
| **Microsoft Edge (headless)** | Uji tampilan otomatis saat pengembangan (screenshot ukuran laptop & iPhone). Bukan bagian aplikasi. |

---

## 6. Struktur folder

```
├── index.html               wadah HTML, judul tab, ikon
├── vite.config.ts           pengaturan server: proxy iTunes, log error dari HP
├── package.json             daftar library & perintah npm
├── .env.example             contoh isi .env.local
├── .env.local               API key YouTube (RAHASIA, tidak ikut git)
├── public/favicon.svg       ikon tab
├── scripts/
│   └── resolve-videos.mjs   mencari ID video YouTube secara massal
└── src/
    ├── main.tsx             titik awal: memuat huruf, CSS, lalu App
    ├── App.tsx              kerangka: masthead + isi halaman + pemutar
    ├── index.css            tema warna, tekstur kertas, animasi vinyl
    ├── data/
    │   ├── library.ts       daftar playlist (kata kunci per playlist)
    │   └── video-ids.json   ID video YouTube yang sudah ditemukan
    ├── lib/                 "mesin" di balik layar
    │   ├── itunes.ts        ambil lagu dari iTunes
    │   ├── audius.ts        ambil lagu dari Audius
    │   ├── catalog.ts       pilih sumber lagu per playlist
    │   ├── youtube.ts       cari ID video + siapkan pemutar YouTube
    │   ├── lyrics.ts        ambil & urai lirik dari LRCLIB
    │   ├── useSmoothTime.ts posisi lagu yang mulus (60 fps) untuk lirik
    │   ├── useLoader.ts     pola umum loading / error / hasil
    │   └── devlog.ts        kirim error browser ke terminal (mode dev)
    ├── store/               keadaan bersama (Zustand)
    │   ├── player.ts        otak pemutar musik
    │   ├── nav.ts           perpindahan halaman + back/forward
    │   └── ui.ts            panel lirik & pemutar layar penuh di HP
    ├── pages/
    │   ├── Home.tsx         beranda
    │   ├── PlaylistView.tsx isi playlist
    │   └── Search.tsx       pencarian
    └── components/
        ├── Logo.tsx         logo Zedify (titik "i" = piringan berputar)
        ├── Masthead.tsx     kepala halaman bergaya koran
        ├── Deck.tsx         panel pemutar: turntable, kontrol, antrian
        ├── Lyrics.tsx       panel lirik bergerak
        ├── YouTubeMini.tsx  kotak video YouTube
        ├── Vinyl.tsx, Sleeve.tsx, SleeveCard.tsx   piringan & sampul
        ├── TrackList.tsx    daftar lagu Sisi A / Sisi B
        └── Cover, PlayButton, Slider, SectionHeader, Status
```

---

## 7. Cara kerja

### a. Saat web dibuka

1. Browser membuka `index.html`. `main.tsx` memuat huruf, CSS, lalu komponen `App`.
2. `App` menyusun tiga bagian: **Masthead** (logo & menu), **isi halaman**, dan **Deck** (pemutar; di kanan pada laptop, di bawah pada HP).
3. Halaman ditentukan oleh alamat setelah `#`: `#/` beranda, `#/cari` pencarian, `#/playlist/galau` playlist. Tombol back browser/HP tetap berfungsi.

### b. Memuat lagu

- Setiap playlist di `library.ts` hanyalah **kata kunci pencarian** (mis. *Galau Malam* = "lagu galau").
- `catalog.ts` memilih sumbernya: playlist biasa dicari di **iTunes** (30 lagu, toko Indonesia); playlist berlabel "Penuh" dicari di **Audius**.
- Hasil disimpan sementara (cache) sehingga membuka ulang playlist tidak meminta data lagi.

### c. Memutar lagu

Pemutar punya **dua mesin**: audio biasa (`<audio>`) dan pemutar YouTube.

```
Klik lagu
   │
   ├─ Lagu Audius? ──► putar langsung, PENUH (mesin audio)
   │
   └─ Lagu iTunes? ──► cari ID video YouTube-nya:
                         1. ada di video-ids.json?        (gratis)
                         2. pernah dicari di browser ini? (gratis, localStorage)
                         3. tanya YouTube API             (memakai kuota)
                       │
                       ├─ ketemu  ──► putar PENUH lewat YouTube
                       └─ gagal / kuota habis ──► cuplikan 30 detik dari iTunes
```

Detail lain:

- **Token pembatal:** jika berganti lagu dengan cepat, permintaan lama diabaikan agar lagu sebelumnya tidak ikut berbunyi.
- **Fallback otomatis:** jika video YouTube error (mis. diblokir pemiliknya), ID-nya dihapus dan pemutar pindah ke cuplikan.
- **Label status** di pemutar: "Lagu penuh · YouTube", "Lagu penuh · Audius", atau "Cuplikan · kuota YouTube habis".
- **Media Session API:** kontrol di layar kunci HP & tombol media keyboard berfungsi.
- **Spasi** = play/pause.

### d. Hemat kuota YouTube

`npm run videos` menjalankan `scripts/resolve-videos.mjs`, yang mencari ID video untuk semua lagu playlist lalu menyimpannya ke `src/data/video-ids.json`. Lagu yang ID-nya sudah tersimpan diputar penuh **tanpa memakai kuota lagi**.

### e. Lirik bergerak

1. `lyrics.ts` meminta lirik ke **LRCLIB** dalam tiga tahap: cocok persis (judul + artis + durasi), pencarian, lalu pencarian bebas.
2. Lirik berformat LRC, mis. `[00:40.12] Kukira kita Asam dan Garam`, diurai menjadi daftar baris berwaktu.
3. Jika ada beberapa versi, dipilih yang durasinya paling dekat dengan lagu yang diputar.
4. `useSmoothTime` memperkirakan posisi lagu 60× per detik (pemutar hanya melapor 2–4× per detik) agar animasi mulus.
5. `Lyrics.tsx` menampilkan baris aktif paling besar (ukuran menyesuaikan panjang & lamanya baris), menyalakan kata demi kata, mengecilkan dan mengaburkan baris yang jauh, serta menampilkan hitung mundur di intro dan jeda musik.
6. Ketuk baris untuk melompat; tombol **− / +** menggeser waktu lirik 0,5 detik.
7. Lirik tersinkron hanya tampil saat lagu diputar penuh (YouTube/Audius); cuplikan menampilkan lirik biasa.

### f. Versi HP

- Pemutar menjadi **mini player** di bawah; ketuk untuk membuka layar penuh.
- Kotak video YouTube tidak pernah dipindah di dalam halaman, karena memindahkan iframe membuat videonya mulai ulang.
- Jarak aman untuk notch & home bar iPhone (`viewport-fit=cover`, `safe-area`).
- **Masalah khusus iPhone:** iTunes mengalihkan permintaan dari iPhone ke aplikasi Apple Music (`musics://`) sehingga pencarian gagal ("Load failed"). Solusinya: semua permintaan iTunes lewat **proxy** `/itunes-api` di `vite.config.ts` yang mengganti *User-Agent*.

### g. Bantuan debugging

`src/lib/devlog.ts` + plugin `clientLog` di `vite.config.ts` meneruskan error dari browser (termasuk dari HP) ke terminal. Hanya aktif saat `npm run dev`.

---

## 8. Desain

- **Tema:** majalah musik & piringan hitam. Kertas krem bertekstur (`#efe8da`), tinta hitam (`#1b1815`), aksen oranye karat (`#df4a1f`).
- **Logo:** "ZED" tegak tebal + "*ify*" miring oranye; titik huruf "i" berupa piringan kecil yang berputar saat lagu diputar.
- **Beranda** seperti edisi majalah: sapaan sesuai waktu, §01 Pilihan, §02 Rak piringan, §03 Tangga lagu, §04 Trending Audius.
- **Playlist** berupa sampul piringan berpola unik; daftar lagu dibagi **Sisi A / Sisi B**.
- **Pemutar** berupa turntable: piringan berputar dan jarum (tonearm) bergerak.

---

## 9. Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan web di `localhost:5173` (juga bisa diakses dari HP di jaringan yang sama). |
| `npm run build` | Mengecek tipe semua kode lalu mengemas web ke folder `dist/`. |
| `npm run preview` | Mencoba hasil build secara lokal. |
| `npm run videos -- --max=50` | Menyimpan 50 ID video YouTube baru. Jalankan sekali sehari agar kuota tidak habis. |

---

## 10. Keterbatasan

- **Kuota YouTube:** ±100 pencarian lagu baru per hari. Jika habis, lagu iTunes yang ID-nya belum tersimpan hanya berbunyi 30 detik.
- **Proxy iTunes hanya ada di mode dev.** Jika web dipublikasikan (mis. ke Vercel/Netlify), proxy perlu dibuat ulang sebagai *serverless function* agar pencarian di iPhone tetap jalan.
- **Belum ada akun:** belum ada login, playlist buatan sendiri, atau daftar favorit.
- **Lirik bergantung pada LRCLIB:** lagu yang kurang populer mungkin tidak memiliki lirik.
- Zedify adalah project belajar dan tidak berafiliasi dengan Spotify, Apple, YouTube, maupun Audius.
