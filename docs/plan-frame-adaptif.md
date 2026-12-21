# Plan: frame layar adaptif saat beraksi

Status: sudah dikerjakan dengan penyesuaian (21 Des 2026). Test bawaan OpenDive sengaja menjaga jarak minimal 1 detik antar frame, jadi frame tidak dipercepat ke 400 ms. Yang berubah: selama 4 detik setelah aksi, interval tidak melambat (tetap 1 detik), dan saat ruangan sepi interval menjadi 10 detik. Kode: `ScreenStream.pace()` di `app/gemini.js`.

## Tujuan
Saat model sedang klik, mengetik atau menunggu hasil aksi, gambar layar dikirim lebih sering, supaya reaksinya terasa langsung seperti Skydive yang menonton layar terus-menerus. Saat diam, frekuensi kembali rendah supaya hemat.

## Kondisi sekarang
- `app/gemini.js`: `frameInterval = 1000` ms. Frame latar melambat +500 ms sampai 3000 ms kalau layar tidak berubah, dan kembali 1000 ms kalau berubah. `invalidate()` mengembalikan interval ke 1000 ms setelah aksi.
- Hasil tool sudah bisa membawa gambar segar (`update(inline = true)`), jadi setelah aksi model tidak buta.
- Frame dilewati saat koneksi padat (`congested()`).

## Lokasi kode
- `app/gemini.js`: kelas pengambil frame (`interval`, `update()`, `capture()`), dan penanganan giliran (`turn`, `pacing`).
- `app/realtime.js`: jalur OpenAI Realtime (cek apakah memakai pola frame yang sama).
- `app/live-video.js`: jalur video GPT-Live (WebRTC), kemungkinan tidak perlu diubah.

## Langkah implementasi
1. Tambah mode "aktif": selama ada tool yang berjalan atau sampai beberapa detik setelah aksi terakhir, interval latar turun ke sekitar 400 ms.
2. Setelah jeda tanpa aksi, kembali ke aturan sekarang (1000 ms, melambat sampai 3000 ms).
3. Tetap hormati `congested()` dan lewati frame yang identik, supaya bandwidth tidak meledak.
4. Jadikan angka interval aktif bisa diatur (setelan lanjutan), default konservatif.
5. Ukur ulang dengan benchmark yang ada (`npm run bench`, lihat `docs/latency.md`) sebelum dan sesudah.

## Cara tes
- `npm run check` harus tetap lulus.
- `npm run bench` dan tes scroll (`npm run test:scroll`) untuk membandingkan waktu klik pertama dan total.
- Pantau biaya per sesi di Session activity.

## Risiko
- Biaya API naik karena lebih banyak gambar terkirim saat beraksi.
- Frame lebih rapat bisa membuat model bereaksi pada layar yang belum selesai berubah. Perlu dicek bersama aturan "tunggu fokus stabil" yang sudah ada.

## Yang perlu diputuskan
1. Interval mode aktif: 400 ms, 500 ms, atau angka lain?
2. Berlaku untuk Gemini Live saja dulu, atau semua provider live?
