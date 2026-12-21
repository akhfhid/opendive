# Plan: membuat OpenDive terasa seperti OpenAI Skydive

Status: semua plan sudah dikerjakan pada 21 Des 2026, kecuali sambung ulang terencana di plan sesi live dan keterangan langkah di plan tampilan aksi. Lihat status di tiap file.

## Urutan yang disarankan
1. [Wake word lokal](plan-wake-word.md): mic siaga terus, sesi baru dibuka setelah kata pemicu. Paling dekat dengan kebutuhan mic yang aktif terus.
2. [Sesi live tahan lama](plan-sesi-live-panjang.md): sesi Gemini Live / OpenRouter Live / OpenAI Realtime tidak putus seharian, dan audio berhenti dikirim saat ruangan sepi.
3. [Tool `get_time`](plan-get-time.md): sudah ada plan-nya.
4. [Tool baca tambahan](plan-tool-baca.md): isi clipboard dan info aplikasi aktif, memakai jalur read-only yang sama dengan `get_time`.
5. [Frame adaptif saat beraksi](plan-frame-adaptif.md): gambar layar lebih sering saat model sedang klik atau mengetik.
6. [Tampilan aksi yang lebih jelas](plan-tampilan-aksi.md): teks yang sedang diketik, efek klik, dan keterangan langkah di dekat kursor agen.

## Yang ternyata sudah ada di OpenDive (tidak perlu dibuat)
- Menggerakkan mouse, klik, drag, scroll, mengetik: mode **Drive** lewat Cua Driver.
- Kursor agen yang terlihat dan setelan kecepatannya: **Settings → Cursor** (Show agent cursor, Cursor theme, Slower agent cursor). Lihat `docs/cua-driver.md`.
- Berhenti saat pengguna mengetik atau menahan tombol mouse: `app/input-guard.js`.
- Mode **Guide** (menunjuk dan menggambar di layar, tanpa aksi): `app/guide.js`.
- Daftar jendela: tool native Cua `list_windows` dan `get_window_state`.
- Mulai mendengar otomatis saat app dibuka: setelan `autoListen`.
- Perintah suara lokal bahasa Indonesia: `app/phrases.json` (kunci `id`).

## Yang perlu diputuskan untuk semua plan
1. Kerjakan di fork `akhfhid/opendive` (branch main) atau lokal dulu?
2. Mau diusulkan balik ke repo asli `elreco/opendive` sebagai PR, atau cukup untuk fork sendiri?
