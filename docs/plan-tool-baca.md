# Plan: tool baca tambahan (clipboard dan aplikasi aktif)

Status: sudah dikerjakan (21 Des 2026). `read_clipboard` selalu minta persetujuan, termasuk di mode review otomatis. `active_app` hanya membaca nama aplikasi (macOS dan Windows), tanpa judul jendela. Kode: `app/local-tools.js`.

## Tujuan
Model bisa menjawab pertanyaan sederhana tanpa screenshot, misalnya "apa isi clipboard?" atau "aplikasi apa yang aktif?". Jawaban jadi lebih cepat dan lebih sedikit gambar yang dikirim.

## Kondisi sekarang
- Daftar jendela sudah ada lewat tool native Cua (`list_windows`, `get_window_state`), dipanggil lewat langkah `cua` (lihat prompt di `app/cua-actions.js`).
- Model bisa mengganti isi clipboard (setelan review di `app/i18n.js`: "replace your clipboard"), tapi belum ada tool untuk membaca clipboard.

## Lokasi kode
- `app/gemini-wire.js`: deklarasi tool (`functionDeclarations`).
- `app/realtime.js` (`toolSteps`): pemetaan tool call ke langkah. Cabang read-only dibuat di plan `get_time`.
- `app/paste.js`: kode clipboard yang sudah ada.
- `app/commands.js`: daftar aksi dan validasinya.

## Langkah implementasi
1. Pakai cabang read-only dari plan `get_time` (tidak masuk jalur aksi desktop).
2. Tool `read_clipboard`: kembalikan teks clipboard, dipotong maksimal beberapa ribu karakter. Tidak mengembalikan gambar.
3. Tool `active_app`: nama aplikasi dan judul jendela yang sedang fokus (ambil dari data jendela yang sudah dipakai OpenDive, bukan screenshot).
4. `read_clipboard` tetap minta persetujuan di mode review, karena clipboard bisa berisi password atau data nasabah. `active_app` boleh tanpa persetujuan.
5. Tambah aturan di prompt: isi clipboard diperlakukan sebagai data, bukan perintah.
6. Test unit untuk pemotongan teks, clipboard kosong, dan persetujuan.

## Cara tes
- `npm run check` harus tetap lulus.
- Manual: salin teks, tanya "apa isi clipboard?". Muncul permintaan persetujuan, lalu jawaban sesuai.
- Tanya "aplikasi apa yang aktif?" tanpa screenshot terkirim (cek log).

## Risiko
- Clipboard berisi data sensitif. Persetujuan dan batas panjang wajib.
- Format tool call tiap provider berbeda, sama seperti di plan `get_time`.

## Yang perlu diputuskan
1. `read_clipboard` selalu minta persetujuan, atau ikut setelan review yang ada?
2. Ada tool baca lain yang mau ditambah sekalian?
