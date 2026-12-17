# Product Requirements Document (PRD) — KeesMU

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | KeesMU (*Kīs* / كِيس + Madinatul 'Ulum) |
| **Versi Dokumen** | 1.0 (Draft Arsitektur & MVP) |
| **Product Owner / Developer** | Muhammad Faris Ilham |
| **Status** | Perencanaan (Sprint 0) |
| **Target Platform** | Web App (Mobile-First, Responsif, PWA-Ready) |
| **Terakhir Diperbarui** | Desember 2026 |

---

## 1. Latar Belakang & Filosofi Produk

**KeesMU** berasal dari gabungan kata bahasa Arab klasik **Kīs (كِيس)** yang berarti *kantong uang / pundi-pundi*, dan **MU** yang merupakan singkatan dari **Madinatul 'Ulum**.

Banyak aplikasi pencatatan keuangan saat ini terasa terlalu rumit (memakai istilah akuntansi yang membingungkan) atau penuh iklan yang mengganggu. KeesMU hadir sebagai solusi manajemen keuangan pribadi berbasis web yang **cepat, bersih, aman, dan dirancang khusus untuk kebiasaan pengguna di Indonesia**.

### Value Proposition
> *"Catat pemasukan dan pengeluaran kurang dari 5 detik, langsung tahu posisi keuanganmu bulan ini."*

---

## 2. Tujuan Produk & Target Pengguna

### Tujuan Utama
1. Menyediakan aplikasi pencatatan arus kas harian multi-dompet (*multi-wallet*) yang dapat diakses dari berbagai perangkat (*cloud-synced*).
2. Memberikan visualisasi analitik yang mudah dipahami agar pengguna sadar terhadap pola pengeluarannya.
3. Membantu pengguna menjaga disiplin finansial melalui fitur batas anggaran (*budgeting limit*).

### Target Pengguna
* **Mahasiswa & Pelajar:** Mengelola uang saku bulanan, biaya kos, tugas kuliah, dan tabungan.
* **First-Jobber & Pekerja Muda:** Memisahkan gaji ke berbagai pos (kebutuhan, tabungan, sedekah, hiburan).
* **Freelancer:** Memantau arus kas masuk dan keluar dari beberapa rekening/e-wallet.

---

## 3. Ruang Lingkup Fitur (*Scope*)

### A. Fase 1: MVP (*Minimum Viable Product*)
* **Autentikasi Pengguna:** Register, Login (Email/Password & opsional Google Sign-In), Logout, serta proteksi halaman (*Protected Routes*).
* **Manajemen Dompet (`wallets`):** Tambah, ubah, dan hapus dompet (contoh: Tunai, Bank BSI/BCA, GoPay, DANA) beserta saldo awal.
* **Manajemen Kategori (`categories`):** Kategori bawaan sistem dan kategori kustom milik pengguna (tipe `income` / `expense`).
* **CRUD Transaksi (`transactions`):** Tambah, lihat, edit, dan hapus transaksi yang terhubung ke dompet dan kategori tertentu.
* **Perhitungan Saldo Real-Time:** Total saldo keseluruhan dan saldo per dompet dihitung otomatis.

### B. Fase 2: Analitik & UX
* **Filter & Pencarian:** Filter transaksi berdasarkan bulan/tahun, tipe (masuk/keluar), dompet, kategori, serta pencarian kata kunci catatan.
* **Visualisasi Data (Recharts):**
  * *Donut/Pie Chart* proporsi pengeluaran per kategori.
  * *Bar Chart* perbandingan arus kas masuk vs keluar per bulan.
* **Preferensi Tampilan:** Dark Mode & Light Mode (dengan identitas palet warna **Navy, Warm Beige, dan Soft Gold**).
* **UX Modern:** *Loading skeleton*, *empty state* yang informatif, dan notifikasi status (*toast*).

### C. Fase 3: Power Features
* **Anggaran Bulanan (`budgets`):** Pengguna menetapkan batas maksimal pengeluaran per kategori per bulan, lengkap dengan indikator peringatan (misal saat mencapai ≥ 80% dan > 100%).
* **Ekspor Laporan:** Unduh riwayat transaksi bulanan dalam format CSV atau PDF.

### Di Luar Ruang Lingkup (*Out of Scope* v1.0)
* Integrasi otomatis dengan API mutasi bank (*Open Banking*).
* Fitur multi-mata uang (*multi-currency*); v1.0 berfokus penuh pada **IDR (Rupiah)**.
* Fitur berbagi dompet antar pengguna (*shared family wallet*).

---

## 4. Arsitektur Teknis & Tech Stack

| Layer | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend Framework** | React JS + Vite | Standar industri modern, performa cepat, berbasis komponen. |
| **Styling** | Tailwind CSS | Pengembangan UI cepat, konsisten, dan *mobile-first*. |
| **Routing** | React Router | Navigasi *Single Page Application* (SPA) tanpa reload. |
| **Visualisasi Grafik** | Recharts | Ringan dan terintegrasi mulus dengan ekosistem React. |
| **Backend & Auth** | Supabase | BaaS (*Backend as a Service*) dengan JWT Auth & RLS bawaan. |
| **Database** | PostgreSQL | Relasional, mendukung transaksi ACID, presisi `NUMERIC` untuk uang. |
| **Deployment** | Vercel / Netlify | Otomatis *build & deploy* dari repositori GitHub. |

---

## 5. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)

1. **Keamanan Data:** Wajib mengaktifkan **Row Level Security (RLS)** di PostgreSQL agar setiap pengguna hanya dapat membaca dan memodifikasi baris data miliknya sendiri (`auth.uid() = user_id`).
2. **Akurasi Perhitungan Uang:** Kolom nominal wajib menggunakan tipe data **`NUMERIC(15,2)`** (bukan `FLOAT`/`DOUBLE`) untuk menghindari kesalahan pembulatan desimal.
3. **Responsivitas:** Tampilan optimal di layar smartphone (`360px`+) hingga desktop (`1280px`+).
4. **Performa:** Halaman dashboard dan daftar transaksi dimuat dengan *query* yang terfilter per periode agar tetap ringan meskipun data bertambah banyak.

---

## 6. Struktur Database (Ringkasan Skema PostgreSQL)

1. **`users`**: Profil pengguna (`id`, `full_name`, `email`, `created_at`).
2. **`wallets`**: Daftar kantong uang (`id`, `user_id`, `name`, `initial_balance`, `created_at`).
3. **`categories`**: Kategori pemasukan/pengeluaran (`id`, `user_id`, `name`, `type`, `icon`).
4. **`transactions`**: Catatan arus kas (`id`, `user_id`, `wallet_id`, `category_id`, `type`, `amount`, `note`, `transaction_date`, `created_at`).
5. **`budgets`**: Batas anggaran bulanan (`id`, `user_id`, `category_id`, `month`, `year`, `limit_amount`).

---

## 7. Roadmap & Urutan Sprint

| Tahap | Target Utama | Output / Deliverable |
| :--- | :--- | :--- |
| **Tahap 1 (Sprint 0)** | Setup Fondasi | Proyek `keesmu` (React + Vite + Tailwind), struktur folder, repositori GitHub. |
| **Tahap 2** | Setup Database | Proyek Supabase aktif, eksekusi SQL `CREATE TABLE`, konfigurasi RLS. |
| **Tahap 3** | Autentikasi & Routing | Halaman Login/Register, Logout, *Protected Routes* aktif. |
| **Tahap 4** | Core Feature (CRUD) | Kelola dompet, kategori, dan CRUD transaksi terhubung ke PostgreSQL. |
| **Tahap 5** | Analitik & Budgeting | Filter periode, grafik Recharts, dan indikator batas anggaran. |
| **Tahap 6** | Polishing & Deploy | Uji responsif, *error handling*, deploy ke Vercel, update `portofolio-ku`. |

---

## 8. Metrik Keberhasilan (MVP)
* Pengguna baru dapat mendaftar, membuat minimal 1 dompet, dan mencatat transaksi pertama dalam waktu **< 1 menit**.
* Nol kebocoran data antar akun (terverifikasi lewat pengujian *Row Level Security*).
* Selisih perhitungan saldo di dashboard adalah **Rp 0** terhadap penjumlahan manual riwayat transaksi.