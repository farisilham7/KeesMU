<div align="center">

  # KeesMU
  **Sistem Manajemen Keuangan Pribadi & Pelacakan Arus Kas Berbasis Web**

  ![Version](https://img.shields.io/badge/version-1.0.0-1F2A44?style=for-the-badge)
  ![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)
  ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
  ![Supabase](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
  ![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

  [Live Demo](https://kees-mu.vercel.app) • [Laporkan Bug](https://github.com/farisilham7/keesmu/issues) • [Usulkan Fitur](https://github.com/farisilham7/keesmu/issues)

</div>

---

## Tentang KeesMU

**KeesMU** (terinspirasi dari kata *Kīs* — bahasa Arab untuk kantong uang, dan *Madinatul 'Ulum*) adalah aplikasi web *Full-Stack* manajemen keuangan pribadi yang dirancang untuk menggantikan pencatatan manual dan *spreadsheet* yang rumit. Dibangun dengan arsitektur modern, KeesMU menghadirkan antarmuka yang bersih, responsif, bebas iklan, serta isolasi data yang aman untuk setiap pengguna.

---

## Fitur Utama (v1.0.0)

* **Autentikasi & Proteksi Rute:** Sistem registrasi, login, dan manajemen sesi berbasis Supabase Auth dengan *Protected Routes*.
* **Manajemen Multi-Wallet:** Kelola saldo dari berbagai sumber keuangan (Tunai, Rekening Bank, E-Wallet) secara terpadu dengan kalkulasi saldo otomatis.
* **Pencatatan Transaksi Real-Time:** Tambah dan hapus transaksi pemasukan (*income*) maupun pengeluaran (*expense*) yang terhubung langsung dengan dompet dan kategori.
* **Filter Periode Dinamis:** Seluruh ringkasan arus kas, grafik, anggaran, dan riwayat transaksi menyesuaikan otomatis berdasarkan bulan dan tahun yang dipilih.
* **Analitik & Visualisasi Data:** Grafik *Donut Chart* interaktif menggunakan Recharts untuk memantau proporsi pengeluaran terbesar.
* **Kontrol Anggaran (*Budgeting Limit*):** Tetapkan batas pengeluaran bulanan per kategori lengkap dengan *progress bar* indikator otomatis:
  * **Hijau:** Aman (< 80%)
  * **Kuning:** Peringatan (80% – 99%)
  * **Merah:** Melebihi batas (≥ 100%)
* **Keamanan Data Terisolasi:** Menggunakan **Row Level Security (RLS)** pada PostgreSQL sehingga setiap pengguna hanya dapat mengakses data miliknya sendiri.

---

## Teknologi yang Digunakan (*Tech Stack*)

* **Frontend:** React JS (Vite), React Router DOM
* **Styling & Ikon:** Tailwind CSS, Lucide React
* **Visualisasi Data:** Recharts
* **Backend & Database:** Supabase (BaaS), PostgreSQL dengan *Row Level Security (RLS)*
* **Deployment & Hosting:** Vercel (SPA Routing)

---

## Arsitektur Database

KeesMU menggunakan 5 tabel relasional utama di PostgreSQL:

1. **`auth.users`** — Dikelola oleh Supabase Auth untuk autentikasi dan metadata profil pengguna.
2. **`wallets`** — Menyimpan daftar dompet dan saldo awal milik pengguna.
3. **`categories`** — Menyimpan kategori transaksi (`income` / `expense`).
4. **`transactions`** — Mencatat seluruh riwayat pemasukan dan pengeluaran yang berelasi dengan `wallets` dan `categories`.
5. **`budgets`** — Menyimpan batas maksimal pengeluaran per kategori untuk setiap bulan dan tahun.

---

## Panduan Instalasi & Menjalankan di Lokal

Ikuti 3 tahap berikut untuk menjalankan **KeesMU** di komputermu:

### Tahap 1: Clone Repositori & Instal Dependensi
Clone repositori ini lalu instal seluruh paket yang dibutuhkan:

```bash
git clone https://github.com/farisilham7/keesmu.git
cd keesmu
npm install
```

### Tahap 2: Konfigurasi Environment Variables
Duplikasi file `.env.example` menjadi `.env` di *root* folder proyek, lalu isi kredensial dari proyek Supabase milikmu:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Tahap 3: Jalankan Server Development
Setelah semua dependensi terinstal dan `.env` terkonfigurasi, jalankan perintah berikut:

```bash
npm run dev
```

Buka browser dan akses `http://localhost:5173`.

---

## Roadmap (Rencana v2.0.0)

* [ ] Fitur **Edit** transaksi & dompet
* [ ] **Transfer Antar Dompet** (tanpa memengaruhi perhitungan pemasukan/pengeluaran)
* [ ] **Export Laporan** ke format CSV dan PDF
* [ ] **Pencarian & Filter** riwayat transaksi berdasarkan catatan dan dompet
* [ ] **Transaksi Berulang (*Recurring*)** & **Dark Mode**

---

## Kontributor & Pemilik Proyek

**Muhammad Faris Ilham**
* GitHub: [@farisilham7](https://github.com/farisilham7)
* Live App: [kees-mu.vercel.app](https://kees-mu.vercel.app)

---

<div align="center">
  <sub>Dibangun dengan fokus pada kebersihan kode, pengalaman pengguna, dan keamanan data.</sub>
</div>