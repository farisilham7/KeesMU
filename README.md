# KeesMU — Manajemen Keuangan Pribadi (v2.0)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-kees--mu.vercel.app-C6A75E?style=for-the-badge&logo=vercel&logoColor=1F2A44)](https://kees-mu.vercel.app)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**KeesMU** adalah aplikasi web manajemen keuangan pribadi modern yang dirancang untuk membantu mencatat pemasukan, pengeluaran, anggaran bulanan, dan perpindahan dana antar dompet secara terstruktur, cepat, dan *real-time*.

---

## ✨ Fitur Utama (v2.0)

* **Global Wallet Filter (Per-Wallet Dashboard)**
  * Beralih secara instan antara tampilan gabungan (**Semua Dompet**) dan detail per dompet (misal: *SeaBank*, *DANA*, *Tunai*) tanpa *reload* halaman.
  * Seluruh kartu ringkasan saldo, grafik *Donut Chart*, anggaran, hingga riwayat transaksi otomatis bereaksi sesuai dompet yang sedang aktif.
* **Transfer Antar Dompet (Accounting-Safe)**
  * Memindahkan saldo antar dompet tanpa mengganggu kalkulasi total *Pemasukan*, *Pengeluaran*, maupun *Donut Chart* kategori bulanan.
  * Mutasi transfer tetap tampil transparan di masing-masing riwayat dompet.
* **Anggaran Fleksibel (Global & Per-Dompet)**
  * Mendukung batas anggaran bulanan secara **Global** (`wallet_id = NULL`) maupun khusus **Per-Dompet** dilengkapi indikator *progress bar* berwarna (*Hijau / Kuning / Merah*).
* **Manajemen CRUD Lengkap (Centered Modal)**
  * Tambah, edit, dan hapus dompet maupun transaksi melalui *centered modal overlay* yang fokus dan responsif di desktop maupun mobile.
* **Pencarian, Filter & Ringkasan Riwayat**
  * Cari mutasi berdasarkan catatan, kategori, atau nama dompet secara instan.
  * Filter berdasarkan tipe transaksi (*Semua / Pemasukan / Pengeluaran / Transfer*).
  * Tombol **Lihat Semua / Ringkas** untuk menjaga halaman tetap bersih saat transaksi menumpuk.
* **Visualisasi Pengeluaran & Multi-Periode**
  * Grafik proporsi pengeluaran interaktif menggunakan **Recharts**.
  * Filter riwayat dan ringkasan berdasarkan **Bulan** dan **Tahun**.
* **Autentikasi & Keamanan Data**
  * Login/Register aman menggunakan **Supabase Auth** dengan isolasi data per pengguna (*Row Level Security*).

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Frontend** | React JS, Vite |
| **Styling & Ikon** | Tailwind CSS, Lucide React |
| **Visualisasi Data** | Recharts |
| **Backend & Database** | Supabase (PostgreSQL, Auth, RLS) |
| **Deployment** | Vercel |

---

## 🗄️ Skema Database Utama (PostgreSQL)

* **`wallets`**: Menyimpan daftar dompet milik user (`id`, `user_id`, `name`, `initial_balance`, `created_at`).
* **`categories`**: Daftar kategori pemasukan & pengeluaran (`id`, `name`, `type`).
* **`transactions`**: Menyimpan seluruh mutasi dengan dukungan *enum* `transaction_type` (`income`, `expense`, `transfer`), `category_id` (*nullable* untuk transfer), dan `transfer_to_wallet_id` (*nullable*).
* **`budgets`**: Batas anggaran bulanan dengan *partial unique index* untuk mendukung anggaran **Global** (`wallet_id IS NULL`) dan **Per-Dompet** (`wallet_id IS NOT NULL`).

---

## 🚀 Cara Menjalankan Secara Lokal

1. **Clone repositori ini**
   ```bash
   git clone https://github.com/farisilham7/KeesMU.git
   cd KeesMU
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Buat file `.env` di folder root proyek, lalu isi kredensial Supabase milikmu:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Jalankan server development**
   ```bash
   npm run dev
   ```

5. **Build untuk produksi**
   ```bash
   npm run build
   ```

---

## 📈 Roadmap Pengembangan

* [x] **v1.0.0** — Autentikasi, Multi-Wallet, Transaksi, Grafik Pengeluaran, dan Anggaran Bulanan Global.
* [x] **v2.0.0** — Per-Wallet Dashboard, Anggaran Per-Dompet, Transfer Antar Dompet, Edit CRUD Modal, dan Search & Filter Riwayat.
* [ ] **v2.1.0** — Export laporan keuangan bulanan ke format **CSV / PDF**.
* [ ] **v2.2.0** — Transaksi berulang (*recurring transactions*) & mode gelap (*Dark Mode*).

---

## 👨‍💻 Author

**Muhammad Faris Ilham**
* GitHub: [@farisilham7](https://github.com/farisilham7)
* Live App: [kees-mu.vercel.app](https://kees-mu.vercel.app)

---

*Dibangun untuk membantu mengelola keuangan pribadi dengan rapi, akurat, dan tanpa ribet.*