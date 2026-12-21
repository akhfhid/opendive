# Plan: tool `get_time` untuk OpenDive (semua provider live)

Status: sudah dikerjakan (21 Des 2026). Tool `get_time` ada di `app/local-tools.js` dan berlaku untuk semua provider, bukan hanya provider live. Test: `test/local-tools.test.js`.

## Tujuan
Model bisa menjawab pertanyaan jam/tanggal dengan benar lewat tool call, bukan menebak dari screenshot.

## Keputusan yang sudah diambil
- Cakupan: `get_time` dengan parameter opsional `timezone` (IANA, misalnya `Asia/Tokyo`). Kalau kosong, pakai zona waktu laptop.
- Berlaku untuk semua provider live: Gemini Live, OpenRouter Live, OpenAI Realtime.
- Lokasi perubahan: BELUM diputuskan (fork `akhfhid/opendive` atau lokal saja).

## Lokasi kode (repo `D:\Affan 2026\projects\opendive`)
- `app/gemini-wire.js`: daftar `functionDeclarations` dikirim di setup (`tools = [tool]`). Tambah deklarasi `get_time` di sini.
- `app/realtime.js` (`toolSteps`): pemetaan panggilan tool ke langkah desktop. Perlu cabang khusus untuk `get_time` agar tidak masuk jalur aksi desktop.
- `app/gemini.js`: menerima `calls` dari `toolCall.functionCalls` dan mengirim `toolResponse` balik.
- Untuk OpenRouter/OpenAI Realtime: cek format tool call masing-masing di `realtime.js` / `chat-completions.js` (belum diperiksa detail).

## Langkah implementasi
1. Buat fungsi `currentTime(timezone?)` yang mengembalikan: waktu ISO, tanggal lokal, jam lokal, zona waktu yang dipakai. Validasi `timezone` dengan `Intl.DateTimeFormat`; kalau tidak valid, kembalikan error yang jelas (jangan diam-diam pakai zona lain).
2. Tambahkan deklarasi tool `get_time` (parameter `timezone`: string, opsional) ke setup tiap provider live.
3. Di jalur penerima tool call: jika nama = `get_time`, jalankan `currentTime`, lalu kirim hasilnya sebagai respons tool. Lewati policy/approval/Cua karena ini read-only.
4. Pastikan prompt sistem tidak melarang tool ini (cek `prompt()` / instruksi harness).
5. Tambah test unit untuk `currentTime` (zona valid, zona tidak valid, tanpa zona).

## Cara tes
- Unit: `npm run check` (harus tetap 0 gagal).
- Manual Gemini Live: tanya "jam berapa sekarang?" dan "jam berapa di Tokyo?". Log harus menunjukkan panggilan `get_time`, dan jawaban sesuai jam sistem.
- Manual provider lain: ulangi tes yang sama di OpenRouter Live dan OpenAI Realtime.

## Risiko
- Format tool call tiap provider berbeda. Setiap adapter perlu dicek, jadi ini bukan perubahan kecil.
- Mode review: `get_time` harus tidak meminta persetujuan. Kalau tetap muncul prompt, ada salah klasifikasi.
- Kalau model tetap menjawab dari screenshot tanpa memanggil tool, perlu penguatan instruksi.

## Yang perlu diputuskan
1. Lokasi perubahan: fork atau lokal saja?
2. Setelah tes Gemini berhasil, lanjut ke OpenRouter dan OpenAI Realtime dalam satu langkah, atau bertahap?
