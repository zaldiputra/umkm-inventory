# Sistem Informasi Manajemen Persediaan Barang Berbasis Web untuk UMKM

Proyek ini berisi implementasi aplikasi web manajemen persediaan barang untuk UMKM beserta dokumentasi laporan Tugas Akhir.

## Struktur Folder
- `be/` — Backend REST API menggunakan **Laravel 13**, **Laravel Sanctum**, dan **MySQL** (`db_persediaan_umkm`).
- `fe/` — Frontend Single Page Application menggunakan **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, dan **Recharts**.
- `Laporan_Tugas_Akhir_UMKM_UNESA.docx` — Laporan lengkap format Pedoman Tugas Akhir D-4 Manajemen Informatika UNESA.

## Cara Menjalankan
1. **Database:** Nyalakan MySQL (Laragon) dan buat database `db_persediaan_umkm`.
2. **Backend (`be/`):**
   ```powershell
   cd be
   composer install
   copy .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```
3. **Frontend (`fe/`):**
   ```powershell
   cd fe
   npm install
   npm run dev
   ```
4. Buka `http://localhost:5173` (akun demo: `owner@umkm.test` / `password123`).
