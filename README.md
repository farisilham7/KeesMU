# KeesMU — Aplikasi Manajemen Keuangan Pribadi

**KeesMU** adalah aplikasi web manajemen keuangan pribadi modern yang membantu mencatat pemasukan, pengeluaran, transfer antar dompet, anggaran bulanan, hingga melampirkan bukti transaksi (struk/transfer) secara rapi, cepat, dan aman.

🌐 **Live Demo:** [kees-mu.vercel.app](https://kees-mu.vercel.app)

---

## ✨ Fitur Utama

- **Manajemen Multi-Dompet:** Tambah, edit, hapus, dan pantau saldo tiap dompet secara *real-time* (termasuk mode tampilan **Semua Dompet / Global**).
- **Ringkas Daftar Dompet (*Show Less*):** Panel **Dompet Saya** otomatis menampilkan 3 dompet pertama ditambah dompet yang sedang **AKTIF** dengan tombol **Lihat Semua Dompet / Ringkas** agar tampilan tetap proporsional.
- **Quick Search Dompet (`Ctrl + K`):** Pindah antar dompet secara instan melalui *Command Palette* di header.
- **Pencatatan Transaksi Lengkap:**
  - Mendukung **Pemasukan (+)**, **Pengeluaran (-)**, dan **Transfer Antar Dompet (↔)**.
  - **Kategori Kustom:** Pilih **`Lainnya (Ketik sendiri)`** langsung dari dropdown pada form **Transaksi** maupun **Anggaran** untuk membuat kategori baru secara otomatis.
  - **Upload Bukti Transaksi (PNG/JPEG):** Lampirkan foto struk atau bukti transfer (opsional, maks **10 MB**) dengan **kompresi otomatis di sisi browser** (*HTML5 Canvas*) agar teks tetap tajam namun hemat kuota penyimpanan.
  - **Preview Bukti (*Lightbox Modal*):** Ikon lihat bukti hanya muncul pada transaksi yang memiliki lampiran, lengkap dengan tombol **Buka Penuh** dan pintasan **`Esc`** untuk menutup.
  - **Pembersihan File Otomatis:** File gambar di Supabase Storage ikut terhapus otomatis saat transaksi dihapus atau bukti diganti.
- **Anggaran Bulanan (*Budgeting*):** Atur batas pengeluaran per kategori (global atau per dompet) lengkap dengan *progress bar* indikator warna.
- **Analitik & Visualisasi:** Grafik pengeluaran interaktif menggunakan Recharts yang terfilter otomatis sesuai bulan, tahun, dan dompet aktif.
- **Pencarian, Filter & Export Laporan Siap Cetak:**
  - Cari transaksi berdasarkan catatan, kategori, atau nama dompet serta filter berdasarkan tipe.
  - Export laporan keuangan bulanan ke **Excel (`.xlsx`)** berdesain profesional (siap cetak *landscape*) menggunakan `exceljs` dan **PDF** menggunakan `jspdf`.

---

## 🛠️ Tech Stack

- **Frontend:** React JS, Vite, Tailwind CSS, Lucide React
- **Visualisasi Data:** Recharts
- **Export Laporan:** ExcelJS (`exceljs`), jsPDF (`jspdf` & `jspdf-autotable`)
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security, Storage)
- **Deployment:** Vercel

---

## ⚙️ Persiapan Lokal & Konfigurasi Supabase

1. **Clone & install dependensi:**
   ```bash
   git clone https://github.com/farisilham7/KeesMU.git
   cd KeesMU
   npm install
   ```

2. **Environment Variables (`.env`):**
   Buat file `.env` di root folder proyek dan isi dengan kredensial Supabase kamu:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Konfigurasi Database & RLS (SQL Editor):**
   Jalankan query SQL berikut di **Supabase → SQL Editor**:
   ```sql
   -- Tambah kolom bukti transaksi
   ALTER TABLE transactions
   ADD COLUMN IF NOT EXISTS receipt_url TEXT;

   -- Izinkan user login menambah kategori kustom
   CREATE POLICY "Users can insert categories"
   ON categories
   FOR INSERT
   TO authenticated
   WITH CHECK (true);
   ```

4. **Konfigurasi Supabase Storage (Bucket `receipts`):**
   - Buat bucket baru di **Supabase → Storage** dengan nama **`receipts`** dan aktifkan mode **Public bucket**.
   - Jalankan policy *Storage* berikut di **SQL Editor**:
     ```sql
     CREATE POLICY "Users can upload own receipts"
     ON storage.objects
     FOR INSERT
     TO authenticated
     WITH CHECK (
       bucket_id = 'receipts'
       AND (storage.foldername(name))[1] = auth.uid()::text
     );

     CREATE POLICY "Anyone can view receipts"
     ON storage.objects
     FOR SELECT
     TO public
     USING (bucket_id = 'receipts');

     CREATE POLICY "Users can delete own receipts"
     ON storage.objects
     FOR DELETE
     TO authenticated
     USING (
       bucket_id = 'receipts'
       AND (storage.foldername(name))[1] = auth.uid()::text
     );
     ```

5. **Jalankan server lokal:**
   ```bash
   npm run dev
   ```

---

## 📦 Build & Deploy ke Vercel

```bash
npm run build
git add .
git commit -m "docs: update README.md with complete v2.2 features"
git push origin main
```

Vercel akan otomatis mendeteksi *push* ke branch `main` dan memperbarui aplikasi di produksi.

---

## 🗺️ Roadmap Selanjutnya

- [ ] Transaksi Berulang (*Recurring Transactions*)
- [ ] Dukungan Tema Gelap (*Dark Mode*)

---

## 👨‍💻 Author

**Muhammad Faris Ilham**

- GitHub: [@farisilham7](https://github.com/farisilham7)
- Live App: [kees-mu.vercel.app](https://kees-mu.vercel.app)

*Dibangun untuk membantu mengelola keuangan pribadi dengan rapi, akurat, dan tanpa ribet.*