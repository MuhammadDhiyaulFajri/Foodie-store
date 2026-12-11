# Foodie Store — Starter

Starter e-commerce makanan dengan React, Vite, dan Supabase.

## 1. Persiapan
- Install Node.js versi LTS di komputer.
- Extract ZIP ini.
- Buka folder `foodie-store` di terminal.

## 2. Pasang dependency
```bash
npm install
```

## 3. Hubungkan Supabase
- Salin `.env.example` menjadi `.env`.
- Isi `VITE_SUPABASE_URL` dengan Project URL dari Supabase.
- Isi `VITE_SUPABASE_ANON_KEY` dengan Publishable key dari Supabase.
- Jangan pernah memasukkan `service_role` atau Secret key ke frontend.

## 4. Jalankan
```bash
npm run dev
```
Buka alamat lokal yang ditampilkan Vite.

## 5. Build untuk deployment
```bash
npm run build
```
Folder hasil build adalah `dist`. Deploy ke layanan hosting frontend seperti Vercel, lalu masukkan environment variables yang sama pada pengaturan project hosting.

## Catatan penting
- Tanpa konfigurasi `.env`, website berjalan dalam mode pratinjau dengan katalog contoh. Login dan checkout belum aktif.
- Setelah `.env` diisi, katalog diambil dari tabel `products` dan `categories` Supabase.
- Script SQL awal membuat tabel dan kebijakan RLS dasar. Sebelum dipakai menerima pembayaran atau transaksi nyata, checkout harus dipindahkan ke backend/RPC tepercaya yang memvalidasi harga dari database, menghitung total di server, dan membatasi perubahan status pesanan hanya untuk admin.
- Tambahkan produk melalui SQL Editor atau dashboard Supabase. Pastikan `category_id` mengacu ke kategori yang tersedia.
