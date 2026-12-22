# TrishaaDaily

## Peta edit

| Yang ingin diubah | Lokasi di GitHub |
|---|---|
| Beranda dan katalog | web/beranda/index.html dan katalog.html |
| Tampilan dan fitur beranda | web/beranda/style.css dan features.js |
| Kartu acara, tombol dan pesan WhatsApp | web/streaming/streaming.js dan panggung.css |
| Nomor WhatsApp pembelian | web/streaming/streaming.html, ubah angka pada wa.me di tombol Tanya admin. Beli Token membaca nomor yang sama. |
| Player, chat siaran dan feedback | web/streaming |
| Panel admin | web/admin |
| Playland, admin game dan mesin game | web/game |
| Halaman OshiTalk | web/oshitalk/sela.html |
| Konfigurasi publik, PWA dan pengumuman | web/bersama |
| Gambar, kartu, video dan musik | assets |
| Fungsi server | api |
| Konektor bot | bot |
| Referensi SQL lama | database |

Judul dan waktu pesan pembelian diambil dari kartu acara. Jam menggunakan zona waktu perangkat penonton sebagaimana tampilan lama. Karena WhatsApp menggunakan satu tanda bintang untuk cetak tebal, judul diapit satu bintang pada setiap sisi.

Beranda tidak memuat menu Playland dan OshiTalk. URL langsung /piko dan /sela masih bisa diakses. Untuk memunculkan kembali, ganti komentar menu di web/beranda/index.html dengan `<script defer src="/piko-menu.js"></script>`.

## Publikasi

Gunakan repo, cabang produksi, proyek Vercel, domain, variabel lingkungan dan database Supabase yang sama. Root Directory adalah folder berisi vercel.json. Untuk situs statis ini gunakan preset Other. Build Command dan Output Directory didefinisikan dalam vercel.json. Jangan mengunggah dist. Jangan menjalankan ulang supabase.sql. Jangan masukkan secret, sesi bot atau file .env ke dalam repo.

Jalankan `node scripts/build.mjs` dari root untuk mengecek build lokal pada salinan bersih. Folder dist berisi hasil sementara untuk file statis. Folder api tetap di root sebagai fungsi Vercel. Untuk uji integrasi gunakan deployment Preview yang dikonfigurasi sesuai lingkungan tes. Build tidak menjalankan SQL ataupun menulis ke database.

Saat menambah file publik, gunakan URL asli seperti /streaming.js. Isi masing-masing subfolder web diterbitkan di root URL kecuali web/admin yang tetap di /admin. Hindari dua file dengan tujuan yang sama. assets/img, assets/video, assets/cards menjadi /img, /video, /cards. Video assets/video/mv-01.mp4 juga disalin ke /mv-01.mp4 saat build untuk kompatibilitas.

Sebelum menggabungkan perubahan, periksa beranda, katalog, login, acara milik akun lama, kedua tombol acara berbayar, halaman admin, /piko dan /sela. Untuk kembali, gunakan deployment sebelumnya dan revert commit perubahan struktur di GitHub.
