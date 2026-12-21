# Plan: sesi live tahan lama dan hemat saat diam

Status: sebagian dikerjakan (21 Des 2026). Sudah: audio berhenti dikirim setelah 3 detik sepi saat tidak ada giliran berjalan, lanjut dengan pre-roll 300 ms saat bicara lagi, dan Gemini menerima `audioStreamEnd`. Setelan **Pause live upload when quiet** (default nyala). Belum: sambung ulang terencana sebelum batas durasi sesi, karena batasnya belum dicek di dokumentasi provider. Kode: `app/audio-gate.js`.

## Tujuan
Sesi Gemini Live, OpenRouter Live dan OpenAI Realtime bisa dipakai lama tanpa putus, dan tidak mengirim audio atau frame terus-menerus saat tidak ada yang bicara, supaya biaya API tidak membengkak.

## Kondisi sekarang
- `app/live-recovery.js` (`recoverIdle`): koneksi idle yang putus (kode 1006, 1012, 1013, ECONNRESET, EPIPE, ETIMEDOUT) dibuka ulang paling sering sekali per menit. Kalau tidak ada `handle`, percakapan mulai dari nol ("Reconnected · New conversation").
- `app/gemini-wire.js` `setup()`: sudah memakai `sessionResumption` dan `contextWindowCompression: { slidingWindow: {} }`.
- `app/gemini.js`: frame latar dikirim tiap 1000 ms, melambat sampai 3000 ms kalau layar tidak berubah.
- `app/bar.js`: selama sesi live, blok audio 20 ms terus dikirim, termasuk saat sepi.

## Lokasi kode
- `app/gemini.js`, `app/realtime.js`: klien live, timer frame, penanganan `handle` / `idleHandle`.
- `app/live-recovery.js`: aturan sambung ulang.
- `app/bar.js`: pengiriman blok audio (`dive.send("audio", ...)`) dan meter mic.
- `app/speech.js`: `SpeechOnset` untuk deteksi suara lokal.

## Langkah implementasi
1. Cek batas durasi sesi dan aturan resumption di dokumentasi resmi tiap provider (belum diperiksa). Catat di file ini.
2. Sambung ulang terencana: sebelum batas durasi tercapai, buka sesi baru dengan `handle` terakhir saat model sedang tidak bicara dan tidak ada tool yang berjalan, supaya percakapan tetap berlanjut.
3. Gerbang suara lokal: pakai `SpeechOnset` untuk berhenti mengirim audio setelah N detik sepi, dan kirim sinyal akhir audio sesuai protokol provider. Lanjut kirim begitu suara terdeteksi lagi (dengan buffer pendek supaya awal kata tidak terpotong).
4. Saat sepi lama, perlambat atau hentikan frame latar, lalu kirim satu frame segar saat pengguna mulai bicara.
5. Tampilkan status "Siaga" di bar saat audio tidak dikirim.
6. Test unit untuk gerbang suara dan sambung ulang terencana (pakai klien tiruan seperti test `test/realtime.test.js`).

## Cara tes
- `npm run check` harus tetap lulus.
- Manual: buka sesi Gemini Live 2 jam dengan jeda panjang. Sesi tidak putus atau tersambung ulang tanpa kehilangan konteks.
- Bandingkan biaya di Session activity antara sebelum dan sesudah gerbang suara.

## Risiko
- Awal kalimat bisa terpotong kalau buffer terlalu pendek.
- Format sinyal akhir audio dan resumption berbeda tiap provider, jadi tiap adapter perlu dicek.
- Sambung ulang saat tool sedang berjalan bisa memutus aksi. Harus menunggu kondisi aman.

## Yang perlu diputuskan
1. Berapa detik sepi sebelum audio berhenti dikirim?
2. Dikerjakan untuk Gemini Live dulu, atau tiga provider sekaligus?
