# Plan: tampilan aksi agen yang lebih jelas

Status: sudah dikerjakan (21 Des 2026). Efek klik, drag, scroll, tombol dan ketikan tampil di overlay. Teks yang diketik disembunyikan kecuali **Show typed text** dinyalakan. Efek hanya muncul kalau overlay bisa disembunyikan dari screenshot (Windows 10 build 19041 ke atas). Keterangan langkah belum dibuat. Kode: `app/action-effects.js`, `app/overlay.js`.

## Tujuan
Pengguna bisa mengikuti apa yang sedang dilakukan agen dengan mata: teks yang sedang diketik, tombol yang ditekan, efek klik, dan keterangan langkah di dekat kursor agen.

## Kondisi sekarang
- Kursor agen sudah ada dan bisa diatur di **Settings → Cursor** (Show agent cursor, Cursor theme, Slower agent cursor). Kursor digambar oleh Cua Driver, dan driver yang menentukan aksi mana yang dianimasikan (`docs/cua-driver.md`). Di Windows, Cua menggambar cincin oranye di sekitar target.
- Overlay OpenDive (`app/overlay.js`, `app/overlay.html`) sudah bisa menggambar label, kotak, garis, nomor dan bentuk Guide.
- Overlay dikecualikan dari capture layar di Windows 10 build 19041 ke atas (`excludeFromCapture` di `app/main.js`). Di macOS dan Linux belum tentu.

## Lokasi kode
- `app/overlay.js` / `app/overlay.html`: renderer overlay (event `mark`, `clear`).
- `app/main.js`: `clearOverlay()` dan tempat overlay ditampilkan (`showInactive`).
- `app/cua-actions.js`: titik di mana aksi `click`, `type`, `press`, `drag` dikirim ke driver. Dari sini event ke overlay dikirim.

## Langkah implementasi
1. Event overlay baru `action` berisi jenis aksi, koordinat (kalau ada) dan ringkasan singkat.
2. Efek klik: lingkaran yang membesar lalu hilang di titik klik (klik ganda dan klik kanan dibedakan warnanya).
3. HUD keyboard: kotak kecil di dekat target yang menampilkan teks yang diketik atau kombinasi tombol (misalnya `Ctrl+S`). Teks panjang dipotong.
4. Keterangan langkah: satu baris di dekat kursor agen, misalnya "Klik tombol Simpan".
5. Semua efek hilang otomatis beberapa detik setelah aksi, dan langsung hilang saat Stop.
6. Setelan untuk mematikan efek ini, di bawah **Settings → Cursor**.

## Cara tes
- `npm run check` harus tetap lulus.
- Manual di mode Drive: minta agen mengisi form dan menekan Simpan. Efek klik, teks yang diketik dan keterangan langkah terlihat, lalu hilang.
- Pastikan efek tidak ikut terkirim di screenshot ke model (cek di Windows, macOS dan Linux).

## Risiko
- HUD keyboard bisa menampilkan data sensitif di layar (misalnya isian nomor rekening). Perlu opsi menyamarkan isi kolom password atau kolom yang ditandai sensitif.
- Di platform tanpa pengecualian capture, efek bisa terlihat oleh model dan mengganggu pembacaan layar.

## Yang perlu diputuskan
1. HUD keyboard menampilkan teks penuh, atau disamarkan default-nya?
2. Efek ini aktif default, atau harus dinyalakan dulu?
