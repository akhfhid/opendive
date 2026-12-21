# Plan: wake word lokal ("Hai Dive")

Status: sudah dikerjakan (21 Des 2026) dengan pilihan 3b (Whisper lokal). Frasa default "Hai Dive", bisa diganti di setelan **Wake phrase**. Kembali siaga setelah 20 detik tanpa suara dan tanpa tugas. Setelan **Wake word** default mati. Butuh whisper-server lokal menyala. Kode: `app/wake-word.js`, `app/standby.js`.

## Tujuan
Mic bisa siaga terus tanpa harus ditahan atau diklik ulang. Selama siaga, suara hanya diproses di laptop. Begitu kata pemicu terdengar, OpenDive membuka sesi suara seperti biasa (Whisper lokal, ChatGPT via Codex, atau provider live).

## Kondisi sekarang
- Hold to talk / `Ctrl+Shift+Space` (`app/talk-shortcut.js`): mic dilepas saat tombol dilepas, dan ada batas 45 detik per tekanan (`deadline = now() + 45000`).
- Tap ikon mic: hands-free sampai Stop. Untuk provider live, audio dan frame layar terus terkirim selama sesi, jadi siaga seharian berarti biaya API terus berjalan.
- `autoListen` hanya membuka sesi saat app mulai, dan ikut dimatikan di beberapa perubahan setelan (`app/providers.js`, `app/main.js` handler `save`).
- Belum ada deteksi kata pemicu di kode.

## Lokasi kode
- `app/bar.js`: `startVoice()` / `beginVoice()` membuka `getUserMedia` dan `AudioWorklet` (`app/audio.js`, blok PCM 20 ms). Tempat yang pas untuk mode "siaga".
- `app/main.js`: handler `ipcMain.handle("voice", ...)` yang membuka koneksi ke provider. Dipanggil hanya setelah kata pemicu.
- `app/speech.js`: `SpeechOnset` (deteksi suara berbasis RMS) bisa dipakai sebagai gerbang awal supaya model wake word tidak jalan terus.
- `app/setup.js` + `app/settings-nav.js`: tempat checkbox setelan baru.

## Langkah implementasi
1. Tambah setelan **Wake word** (default mati) di Voice & language, dengan teks yang jelas bahwa mic akan menyala terus dan audio tidak keluar dari laptop sampai kata pemicu.
2. Mode siaga di `bar.js`: buka mic lokal saja, tanpa memanggil handler `voice` dan tanpa capture layar. Tampilkan indikator mic siaga yang berbeda dari mic aktif.
3. Deteksi kata pemicu lokal. Pilihan:
   - a. Model keyword spotting kecil (misalnya openWakeWord berbasis ONNX) lewat `onnxruntime-node`. Ringan, tapi menambah dependensi.
   - b. Whisper lokal yang sudah ada: kirim potongan pendek hanya saat `SpeechOnset` mendeteksi suara, lalu cocokkan teks dengan frasa pemicu. Tanpa dependensi baru, tapi lebih berat di CPU dan butuh server Whisper menyala.
4. Setelah kata pemicu: panggil alur `beginVoice()` biasa. Setelah sesi selesai (Stop, Esc, atau diam N detik tanpa permintaan), kembali ke mode siaga, bukan mati.
5. Kata pemicu tidak pernah ikut terkirim ke provider. Audio sebelum pemicu dibuang.
6. Test unit untuk logika siaga -> aktif -> siaga (tanpa mic asli, pakai klip PCM seperti `OPENDIVE_TEST_CLIPS`).

## Cara tes
- `npm run check` harus tetap lulus.
- Manual: nyalakan Wake word, diam 10 menit, pastikan tidak ada koneksi ke provider (lihat Session activity). Ucapkan "Hai Dive, scroll down", pastikan sesi terbuka dan perintah jalan.
- Uji di ruangan bising dan dengan suara orang lain untuk menghitung salah picu.

## Risiko
- Privasi: mic menyala terus. Indikator harus jelas, dan setelan harus default mati.
- Salah picu atau gagal picu, terutama dengan aksen dan kebisingan kantor.
- macOS dan Windows bisa menampilkan indikator mic sistem terus-menerus.
- Pilihan 3a menambah paket native yang harus ikut di-build untuk semua platform.

## Yang perlu diputuskan
1. Pilihan deteksi: 3a (model wake word) atau 3b (Whisper lokal)?
2. Frasa pemicu: "Hai Dive", "Oke Dive", atau bisa diatur sendiri?
3. Berapa detik diam sebelum kembali ke siaga?
