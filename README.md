# Subtitle Ganda EN–ID untuk Netflix

Ekstensi Chrome yang menampilkan terjemahan Indonesia di bawah subtitle Inggris Netflix, lengkap dengan arti phrasal verb dan idiom. Tidak perlu akun tambahan, API key, atau server.

Proyek ini tidak dibuat, didukung, atau berafiliasi dengan Netflix.

## Yang dibutuhkan

- Chrome versi 138 atau lebih baru, di komputer (bukan HP).
- Akun Netflix kamu sendiri.

## Cara pasang

1. Buka [Subtitle Ganda EN–ID untuk Netflix di Chrome Web Store](https://chromewebstore.google.com/detail/coginfckjdbpehcfcpjdponpjipgiibl) dengan Chrome di komputer.
2. Klik **Add to Chrome**, lalu **Add extension**.
3. Kalau Netflix sudah terbuka, muat ulang halamannya (F5).

Chrome memperbarui ekstensinya sendiri setiap ada versi baru di toko.

Kalau sebelumnya kamu memasangnya dari folder, [cadangkan dulu katamu](#mencadangkan-dan-memindahkan-kata), lalu matikan ekstensi yang lama. Kalau keduanya menyala, terjemahannya bisa muncul dobel.

### Memasang dari kode sumber

Cara ini untuk yang ingin mengubah kodenya atau mencoba versi yang belum ada di toko.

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
| Pembaca adegan | Menebak arti kata dari adegannya dengan Gemini Nano, model bahasa di dalam Chrome. Awalnya mati. Lihat [Pembaca adegan](#pembaca-adegan). |
| Letak terjemahan | Di bawah atau di atas subtitle Inggris. |
| Ukuran huruf | 18 sampai 44 px. Di layar besar, huruf ikut membesar seperti subtitle Netflix. |
| Terjemahan online cadangan | Memakai MyMemory bila terjemahan di komputer belum siap. Awalnya mati. Klik tulisannya untuk menyalakannya atau mengisi email. |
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

Mesin terjemahan Chrome sering menerjemahkan ungkapan kata per kata, berganti-ganti antara "Anda" dan "kamu", dan hanya melihat satu kalimat tanpa tahu adegannya. Ekstensi ini membantunya dengan cara berikut.

Merapikan bahasanya:

- **Ucapan pendek** yang umum memakai terjemahan yang sudah ditulis tangan: "My bad." menjadi "Salahku."
- **Ungkapan di dalam kalimat** diganti dulu dengan bahasa Inggris yang lugas, baru diterjemahkan. "He ripped you off" dibaca mesin sebagai "He cheated you", sehingga hasilnya "Dia menipumu".
- **Sapaan** selalu memakai aku dan kamu.

Membaca adegannya, dari 20 baris terakhir (paling lama 3 menit):

- **Kata bermakna ganda** mengikuti jenis adegan. "The plates are fake." di adegan polisi berarti pelat nomor, bukan piring.
- **Jawaban pendek** mengikuti pertanyaannya. "I did." menjadi "Aku." sesudah "Who wrote this?", tetapi "Ya." sesudah "Did you lock the door?".
- **Kami dan kita** dibedakan. "We're running out of time." menjadi "Kita kehabisan waktu."
- **"They" untuk benda** menjadi "itu", bukan "mereka".
- **Nama orang** tidak ikut diterjemahkan. "Where's Hope?" tetap menyebut Hope, bukan "Harapan".
- **Keterangan suara** seperti "[door creaks]" diterjemahkan dari daftar tersendiri: "[pintu berderit]".

- **Kalimat sebelumnya** ikut dibaca mesinnya. "He's by the bank." sesudah "Did you check the river?" menjadi "Dia di tepi sungai." Arti baru hanya dipakai kalau beberapa cara membacanya sepakat.
- **Kalimat yang terpotong dua baris** diterjemahkan sebagai satu kalimat, lalu dibagi lagi.

Baris sebelumnya hanya dibaca di komputermu, dan tidak disimpan. Kalau terjemahannya memakai layanan online, kalimat sebelumnya tidak ikut dikirim untuk ini.

Subtitle Inggris dan petunjuk ungkapan tetap menampilkan kalimat aslinya.

### Pembaca adegan

Pilihan ini memakai Gemini Nano untuk mengganti kata Inggris yang bisa disalahartikan, sebelum kalimatnya diterjemahkan. "Then you're both in the soup." dibaca sebagai "Then you're both in trouble", sehingga hasilnya "Kalau begitu, kalian berdua dalam masalah", bukan "berada di dalam sup".

1. Nyalakan **Pembaca adegan** di popup ekstensi.
2. Putar film. Saat subtitle muncul, klik **Unduh** di bagian atas layar. Chrome mengunduh sekitar 4 GB, satu kali saja. Kamu bisa sambil menonton.
3. Popup menampilkan "Pembaca adegan: menyala" kalau sudah siap. Setiap kali film dibuka, modelnya perlu sekitar 10 detik untuk dimuat.

Yang perlu diketahui:

- Terjemahan muncul kira-kira setengah detik lebih lambat. Kalau modelnya butuh lebih dari 1,2 detik, kalimat aslinya yang diterjemahkan. Kalau itu terjadi tiga kali berturut-turut, pembaca adegan beristirahat lima menit.
- Selama menonton, modelnya memakai sekitar 3 GB memori kartu grafis dan 1,4 GB RAM. Memorinya dilepas satu menit sesudah film ditutup.
- Tebakannya kadang salah, misalnya "boot" pada kaki yang cedera dibaca sebagai bagasi mobil. Dalam uji dengan 520 baris dialog karangan, 100 baris berubah: sekitar 56 menjadi lebih baik, 28 lebih buruk, dan sisanya sama saja.
- Tidak semua komputer didukung. Chrome meminta kartu grafis dengan memori lebih dari 4 GB, atau RAM 16 GB dengan prosesor 4 inti, dan 22 GB ruang kosong.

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
- Sebelum itu, atau kalau Chrome tidak mendukung: tidak dikirim ke mana-mana, kecuali kamu menekan **Setuju** atau menyalakan **Terjemahan online cadangan**. Kalau setuju, teks subtitle dan kata yang kamu klik dikirim ke layanan MyMemory, yang dapat menyimpannya.
- Pembaca adegan juga bekerja di komputermu. Hasilnya tidak pernah dikirim ke layanan online.
- Pengucapan memakai suara yang ada di komputermu, jadi teksnya tidak dikirim ke mana-mana.
- Riwayat dialog hanya diingat selama filmnya terbuka dan tidak disimpan.
- Email di pengaturan boleh kosong. Kalau diisi, email disimpan di komputer ini dan ikut dikirim ke MyMemory untuk jatah yang lebih besar.
- Kata tersimpan dan hasil latihan hanya ada di Chrome kamu, tidak dikirim ke mana-mana.

Penjelasan lengkapnya ada di [kebijakan privasi](PRIVACY.md).

## Batasan

- Terjemahan mesin masih sering salah, terutama untuk candaan, istilah khusus (kasino, rumah sakit, bengkel), dan kata yang artinya hanya jelas dari gambarnya. Mesinnya kecil dan tidak mengerti ceritanya; ia hanya terbantu oleh beberapa kalimat sebelumnya.
- Jenis adegan ditebak dari kata-kata di dialognya. Tebakannya bisa keliru, dan baris-baris pertama sesudah film dibuka atau digeser belum punya petunjuk.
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
| Tombol **Unduh** pembaca adegan sudah ditutup | Klik ikon ekstensi, lalu **Tampilkan tombol unduh**. |
| "Pembaca adegan: tidak didukung di komputer ini" | Perbarui Chrome, dan pastikan ada 22 GB ruang kosong. Kalau tetap tidak bisa, matikan saja; terjemahan biasa tetap jalan. |
| "Komputer ini belum punya suara bahasa Inggris" | Di Windows, buka Settings, lalu Time & language, lalu Speech, dan tambahkan suara English (United States). Setelah itu tutup dan buka lagi Chrome. |
| "Jatah terjemahan online hari ini sudah habis" | Aktifkan terjemahan di komputer, atau tunggu besok. |

## Mencoba tanpa Netflix

Klik dua kali `fixtures/mock-netflix.html`. Halaman itu meniru pemutar Netflix dengan terjemahan palsu.

Menjalankan tes (perlu Node.js):

```powershell
node --test
```

## Membuat ZIP untuk Chrome Web Store

Naikkan `version` di `manifest.json`, lalu jalankan dari folder ini di PowerShell (ganti nomor versinya):

```powershell
tar -a -c -f ..\subtitle-ganda-0.16.0.zip *.js *.html *.css manifest.json icons LICENSE
```

Jangan memakai `Compress-Archive`. Di Windows PowerShell, perintah itu menulis alamat ikon dengan garis miring terbalik, sehingga ikonnya bisa tidak ditemukan.

## Lisensi

[MIT](LICENSE). Bebas dipakai, diubah, dan dibagikan selama keterangan lisensinya ikut disertakan.
