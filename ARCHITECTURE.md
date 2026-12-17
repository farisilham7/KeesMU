erDiagram
    USERS ||--o{ WALLETS : "memiliki"
    USERS ||--o{ CATEGORIES : "membuat"
    USERS ||--o{ TRANSACTIONS : "mencatat"
    USERS ||--o{ BUDGETS : "mengatur"

    WALLETS ||--o{ TRANSACTIONS : "menampung"
    CATEGORIES ||--o{ TRANSACTIONS : "mengelompokkan"
    CATEGORIES ||--o{ BUDGETS : "dibatasi"

    USERS {
        uuid id PK
        varchar full_name
        varchar email
        timestamptz created_at
    }

    WALLETS {
        uuid id PK
        uuid user_id FK
        varchar name
        numeric initial_balance
        timestamptz created_at
    }

    CATEGORIES {
        uuid id PK
        uuid user_id FK
        varchar name
        enum type
        varchar icon
    }

    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        uuid wallet_id FK
        uuid category_id FK
        enum type
        numeric amount
        text note
        date transaction_date
        timestamptz created_at
    }

    BUDGETS {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        smallint month
        smallint year
        numeric limit_amount
    }

flowchart LR
    subgraph USERS ["TABEL: users"]
        u_id["PK: id (UUID)"]
        u_name["full_name (VARCHAR)"]
        u_email["email (VARCHAR UNIQUE)"]
        u_at["created_at (TIMESTAMPTZ)"]
    end

    subgraph WALLETS ["TABEL: wallets"]
        w_id["PK: id (UUID)"]
        w_uid["FK: user_id (UUID)"]
        w_name["name (VARCHAR)"]
        w_bal["initial_balance (NUMERIC)"]
    end

    subgraph CATEGORIES ["TABEL: categories"]
        c_id["PK: id (UUID)"]
        c_uid["FK: user_id (UUID, NULL)"]
        c_name["name (VARCHAR)"]
        c_type["type (ENUM: income/expense)"]
    end

    subgraph TRANSACTIONS ["TABEL: transactions"]
        t_id["PK: id (UUID)"]
        t_uid["FK: user_id (UUID)"]
        t_wid["FK: wallet_id (UUID)"]
        t_cid["FK: category_id (UUID)"]
        t_type["type (ENUM: income/expense)"]
        t_amt["amount (NUMERIC(15,2))"]
        t_note["note (TEXT)"]
        t_date["transaction_date (DATE)"]
    end

    subgraph BUDGETS ["TABEL: budgets"]
        b_id["PK: id (UUID)"]
        b_uid["FK: user_id (UUID)"]
        b_cid["FK: category_id (UUID)"]
        b_m["month (SMALLINT)"]
        b_y["year (SMALLINT)"]
        b_lim["limit_amount (NUMERIC(15,2))"]
    end

    u_id -->|"1 : N"| w_uid
    u_id -->|"1 : N"| c_uid
    u_id -->|"1 : N"| t_uid
    u_id -->|"1 : N"| b_uid
    w_id -->|"1 : N"| t_wid
    c_id -->|"1 : N"| t_cid
    c_id -->|"1 : N"| b_cid

flowchart TD
    A([Mulai]) --> B[User membuka KeesMU]
    B --> C{Sudah Login?}
    C -- Belum --> D[Tampilkan Halaman Login / Register]
    D --> E[User input Email & Password]
    E --> F{Valid?}
    F -- Tidak --> D
    F -- Ya --> G[Tampilkan Dashboard]
    C -- Ya --> G

    G --> H[User klik '+ Tambah Transaksi']
    H --> I[Isi Form: Dompet, Tipe, Kategori, Nominal, Tanggal, Catatan]
    I --> J[Klik 'Simpan Transaksi']
    J --> K{Validasi Frontend?}
    K -- Kosong / Nominal <= 0 --> L[Tampilkan Pesan Error]
    L --> I
    K -- Valid --> M[Kirim Data ke Supabase / PostgreSQL]
    M --> N{RLS & Query Sukses?}
    N -- Gagal --> O[Tampilkan Toast Gagal]
    N -- Sukses --> P[Update State Saldo & Daftar Riwayat]
    P --> Q[Tampilkan Toast Berhasil]
    Q --> R([Selesai])

flowchart LR
    User(("Pengguna (User)"))

    subgraph Sistem ["Sistem Aplikasi KeesMU"]
        UC1(["Register / Login / Logout"])
        UC2(["Kelola Dompet (Multi-Wallet)"])
        UC3(["Kelola Kategori Transaksi"])
        UC4(["Catat, Edit, Hapus Transaksi"])
        UC5(["Lihat Saldo & Grafik Analitik"])
        UC6(["Filter & Cari Riwayat Transaksi"])
        UC7(["Atur Batas Anggaran (Budgeting)"])
    end

    User --- UC1
    User --- UC2
    User --- UC3
    User --- UC4
    User --- UC5
    User --- UC6
    User --- UC7

sequenceDiagram
    actor U as User
    participant FE as Frontend (React + Vite)
    participant Auth as Supabase Auth
    participant DB as PostgreSQL (RLS)

    U->>FE: Isi form transaksi & klik Simpan
    FE->>FE: Validasi input (nominal > 0, field wajib)
    FE->>Auth: Verifikasi JWT Session Token
    Auth-->>FE: Token valid (user_id terverifikasi)
    FE->>DB: INSERT INTO transactions (user_id, wallet_id, ...)
    DB->>DB: Cek kebijakan RLS (auth.uid() = user_id)
    DB-->>FE: 201 Created (Data transaksi tersimpan)
    FE->>FE: Update UI, Total Saldo, & Grafik
    FE-->>U: Tampilkan notifikasi "Transaksi berhasil disimpan"
