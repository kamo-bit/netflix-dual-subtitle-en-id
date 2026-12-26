# Netflix Dual Subtitle EN–ID

Ekstensi Chrome yang menampilkan terjemahan Indonesia di bawah subtitle Inggris Netflix, lengkap dengan arti phrasal verb dan idiom. Tidak perlu akun tambahan, API key, atau server.

Proyek ini tidak dibuat, didukung, atau berafiliasi dengan Netflix.

## Yang dibutuhkan

- Chrome versi 138 atau lebih baru, di komputer (bukan HP).
- Akun Netflix kamu sendiri.

## Cara pasang

1. Di halaman GitHub ini, klik **Code**, lalu **Download ZIP**. Ekstrak hasilnya ke tempat yang tetap.
2. Buka `chrome://extensions` di Chrome.
3. Nyalakan **Developer mode** di kanan atas.
4. Klik **Load unpacked**, lalu pilih folder hasil ekstrak yang berisi `manifest.json`.
5. Kalau Netflix sudah terbuka, muat ulang halamannya (F5).

Jangan memindahkan atau menghapus folder ini, karena Chrome membacanya langsung dari sini. Kalau terpaksa dipindah, [cadangkan dulu katamu](#mencadangkan-dan-memindahkan-kata). Setelah isi foldernya berubah, klik tombol muat ulang pada kartu ekstensi, lalu muat ulang Netflix.

## Cara pakai

1. Putar film atau serial, lalu pilih subtitle **English** di menu Netflix.
2. Saat subtitle pertama muncul, klik **Aktifkan terjemahan** di bagian atas layar. Chrome mengunduh paket bahasa satu kali. Setelah itu terjemahan berjalan di komputermu.
3. Terjemahan kuning muncul di bawah subtitle Inggris. Di bawahnya ada petunjuk ungkapan: kuning untuk phrasal verb, biru untuk idiom. Klik petunjuk untuk melihat arti lengkapnya.

Klik ikon ekstensi di pojok kanan atas Chrome untuk membuka pengaturan:

| Pengaturan | Gunanya |
|---|---|
| Mode belajar | Setiap kata bisa diklik. Video berhenti, lalu muncul panel dengan arti yang paling cocok untuk kalimat itu, arti lainnya, dan tombol **Simpan**. |
| Mode buram | Terjemahan dan arti ungkapan tersamar, supaya kamu membaca bahasa Inggrisnya dulu. Arahkan kursor ke terjemahan, atau tekan tombol **B**, untuk membukanya. Baris berikutnya tersamar lagi. |
| Jeda otomatis | Video berhenti setelah tiap baris dialog, dan barisnya tetap tampil. Tekan **Spasi** atau klik **Lanjut** untuk meneruskan. Selama fitur ini menyala, setiap kata bisa diklik seperti di Mode belajar. |
| Petunjuk ungkapan | Menampilkan atau menyembunyikan arti phrasal verb dan idiom. |
| Letak terjemahan | Di bawah atau di atas subtitle Inggris. |
| Ukuran huruf | 18 sampai 44 px. Di layar besar, huruf ikut membesar seperti subtitle Netflix. |
| Terjemahan online cadangan | Memakai MyMemory selama terjemahan di komputer belum siap. Klik tulisannya untuk mematikannya atau mengisi email. |
| Latihan | Melatih kata yang sudah kamu simpan. Angkanya menunjukkan berapa kata yang siap dilatih hari ini. |
| Lihat daftar | Membuka semua kata tersimpan di tab baru. Di sana kamu bisa mencari, mengurutkan, dan menghapus satu per satu, serta mengekspor dan mengimpor CSV. |

### Tombol pintas

Ikon ekstensi tidak terlihat saat layar penuh. Pakai tombol ini selama film terbuka:

| Tombol | Gunanya |
|---|---|
| T | Mematikan ekstensi, tekan lagi untuk menyalakannya. |
| K | Menyalakan atau mematikan Mode belajar. |
| Shift+B | Menyalakan atau mematikan Mode buram. |
| B | Di Mode buram: membuka atau menyamarkan terjemahan yang sedang tampil. |
| J | Menyalakan atau mematikan Jeda otomatis. |
| H | Membuka atau menutup riwayat dialog. |

Pesan singkat di atas video memberi tahu apa yang baru berubah.

### Kata tersimpan, pengucapan, dan riwayat

Kata yang pernah disimpan diberi tanda saat muncul lagi, juga di film lain: hijau dengan garis titik-titik di mode belajar, dan centang pada petunjuk ungkapan. Klik katanya untuk melihat kalimat tempat kamu dulu menyimpannya.

Di panel arti ada tombol pengeras suara untuk kata dan untuk kalimatnya. Klik pertama membacakan dengan kecepatan biasa, klik kedua lebih pelan.

Ada dialog yang terlewat? Tekan **H** saat menonton. Video berhenti dan 20 baris terakhir muncul bersama terjemahannya. Setiap katanya bisa diklik, juga tanpa mode belajar. Tekan **H** lagi untuk lanjut menonton. Tombol yang sama ada di popup ekstensi.

## Terjemahan yang dirapikan

Mesin terjemahan Chrome sering menerjemahkan ungkapan kata per kata, dan berganti-ganti antara "Anda" dan "kamu". Ekstensi ini membantunya dengan tiga cara:

- **Ucapan pendek** yang umum memakai terjemahan yang sudah ditulis tangan: "My bad." menjadi "Salahku."
- **Ungkapan di dalam kalimat** diganti dulu dengan bahasa Inggris yang lugas, baru diterjemahkan. "He ripped you off" dibaca mesin sebagai "He cheated you", sehingga hasilnya "Dia menipumu".
- **Sapaan** selalu memakai aku dan kamu.

Subtitle Inggris dan petunjuk ungkapan tetap menampilkan kalimat aslinya.

## Latihan kata

Klik **Latihan** di popup atau di daftar kata. Kalimat dari filmnya muncul dengan kata yang dikosongkan, bersama artinya. Tebak katanya, klik **Lihat jawaban**, lalu pilih **Ingat** atau **Lupa**.

- **Ingat:** katanya muncul lagi 3 hari kemudian, lalu 7, 14, 30, dan 60 hari, selama kamu terus ingat.
- **Lupa:** katanya diulang di akhir putaran, lalu muncul lagi besok dan jaraknya mulai dari awal.

Satu putaran berisi paling banyak 10 kata.

## Mencadangkan dan memindahkan kata

Kata tersimpan dan kemajuan latihanmu hanya ada di Chrome kamu. Semuanya hilang kalau ekstensinya dihapus, dan daftarnya mulai dari kosong kalau ekstensinya dipasang dari folder lain. Karena itu:

1. Sesekali buka **Lihat daftar**, lalu klik **Ekspor CSV**. Kamu mendapat file `kata-netflix.csv`, yang juga bisa dibuka di Excel.
2. Untuk memulihkan, klik **Impor CSV** di halaman yang sama, lalu pilih file itu.

Kata yang sudah ada di daftar tidak menjadi ganda. File yang pernah disimpan ulang dengan Excel juga bisa dibaca.

## Ke mana teks subtitle dikirim

- Sesudah **Aktifkan terjemahan** berhasil: diterjemahkan di komputermu, tidak dikirim ke mana-mana.
- Sebelum itu, atau kalau Chrome tidak mendukung: teks subtitle dikirim ke layanan MyMemory. Matikan **Terjemahan online cadangan** kalau tidak mau.
- Pengucapan memakai suara yang ada di komputermu, jadi teksnya tidak dikirim ke mana-mana.
- Riwayat dialog hanya diingat selama filmnya terbuka dan tidak disimpan.
- Email di pengaturan boleh kosong. Kalau diisi, email disimpan di komputer ini dan ikut dikirim ke MyMemory untuk jatah yang lebih besar.
- Kata tersimpan dan hasil latihan hanya ada di Chrome kamu, tidak dikirim ke mana-mana.

## Batasan

- Terjemahan mesin bisa salah, terutama untuk candaan dan kalimat yang bergantung pada adegannya.
- Sapaannya selalu aku dan kamu, juga di adegan resmi seperti ruang sidang atau istana.
- Ungkapan yang dipakai dalam arti harfiah kadang tetap dianggap ungkapan, jadi terjemahannya bisa meleset.
- Ungkapan dikenali dari kamus berisi 5.529 entri. Yang tidak ada di kamus tidak ditandai, dan yang ditandai kadang keliru.
- Arti kata yang diklik diambil dari kamus berisi sekitar 2.000 kata dan dipilih otomatis menurut kalimatnya, jadi kadang meleset. Kata di luar kamus memakai terjemahan mesin.
- Pengucapan memakai suara komputer, bukan suara aktornya. Kata yang punya dua bunyi, seperti "read", bisa dibacakan dengan bunyi yang lain bila didengar sendirian.
- Netflix tidak memberi tahu kapan sebuah baris akan selesai, jadi jeda otomatis baru berhenti sesaat setelahnya. Kalau dialognya rapat, awal baris berikutnya bisa ikut terdengar.
- Jeda otomatis berhenti di tiap baris subtitle. Kalimat panjang yang dibagi menjadi dua baris berarti dua kali berhenti.
- Riwayat dialog hanya mencatat subtitle yang sempat tampil sejak film dibuka, dan tidak bisa dipakai untuk melompat ke adegannya.
- Jatah MyMemory sekitar 5.000 huruf per hari, atau 50.000 dengan email. Satu film bisa menghabiskannya.
- Subtitle berupa gambar tidak bisa dibaca. Pada subtitle English [CC], keterangan suara seperti "[door opens]" ikut diterjemahkan.
- Netflix bisa mengubah susunan pemutarnya sewaktu-waktu. Kalau itu terjadi, nama elemen di bagian `SELECTORS` pada `content.js` perlu disesuaikan.

## Kalau tidak jalan

| Yang terlihat | Yang dicoba |
|---|---|
| Tidak ada terjemahan sama sekali | Muat ulang Netflix, pastikan subtitle English aktif, lalu klik ikon ekstensi dan baca statusnya. |
| Tombol **Aktifkan terjemahan** sudah ditutup | Klik ikon ekstensi, lalu **Tampilkan tombol aktivasi**. |
| Paket bahasa gagal diunduh | Periksa internet dan sisa ruang penyimpanan. Chrome meminta sekitar 22 GB ruang kosong untuk fitur ini. |
| "Komputer ini belum punya suara bahasa Inggris" | Di Windows, buka Settings, lalu Time & language, lalu Speech, dan tambahkan suara English (United States). Setelah itu tutup dan buka lagi Chrome. |
| "Jatah terjemahan online hari ini sudah habis" | Aktifkan terjemahan di komputer, atau tunggu besok. |

## Mencoba tanpa Netflix

Klik dua kali `fixtures/mock-netflix.html`. Halaman itu meniru pemutar Netflix dengan terjemahan palsu.

Menjalankan tes (perlu Node.js):

```powershell
node --test
```

## Lisensi

[MIT](LICENSE). Bebas dipakai, diubah, dan dibagikan selama keterangan lisensinya ikut disertakan.
