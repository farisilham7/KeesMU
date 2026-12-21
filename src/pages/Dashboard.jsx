import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { formatRupiah } from '../utils/formatRupiah';
import ExpenseChart from '../components/ExpenseChart';
import { exportToExcel, exportToPDF } from '../utils/exportReport';
import {
  LogOut,
  Wallet,
  Plus,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Target,
  Layers,
  ChevronDown,
  ChevronUp,
  Pencil,
  X,
  Search,
  FileDown,
  FileSpreadsheet,
  Upload,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const MAX_UPLOAD_MB = 10;

// Helper: Kompres gambar otomatis di browser (HTML5 Canvas) sebelum upload ke Supabase
const compressImage = (file, maxWidth = 1200, quality = 0.75) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Gagal mengompres gambar.'));
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
  });

// Helper: Ambil path file dari public URL Supabase Storage untuk keperluan hapus
const getStoragePathFromUrl = (url) => {
  if (!url) return null;
  const marker = '/object/public/receipts/';
  const idx = url.indexOf(marker);
  return idx !== -1 ? url.slice(idx + marker.length) : null;
};

export default function Dashboard({ session }) {
  const userId = session?.user?.id;
  const userName = session?.user?.user_metadata?.full_name || session?.user?.email;

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // State Filter Dompet Aktif (null = Semua Dompet / Global)
  const [selectedWalletId, setSelectedWalletId] = useState(null);

  // State data dari PostgreSQL
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  // State untuk meringkas riwayat transaksi (default tampil 3 terbaru)
  const [showAllTx, setShowAllTx] = useState(false);

  // State Ringkas Dompet & Modal Quick Search Dompet (Command Palette)
  const [showAllWallets, setShowAllWallets] = useState(false);
  const [isWalletSearchOpen, setIsWalletSearchOpen] = useState(false);
  const [walletSearchQuery, setWalletSearchQuery] = useState('');

  // State Pencarian & Filter Riwayat Transaksi
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'income' | 'expense' | 'transfer'

  // State form dompet
  const [walletName, setWalletName] = useState('');
  const [walletBalance, setWalletBalance] = useState('');

  // State form transaksi
  const [txType, setTxType] = useState('expense');
  const [txWalletId, setTxWalletId] = useState('');
  const [txToWalletId, setTxToWalletId] = useState('');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDate, setTxDate] = useState(now.toISOString().split('T')[0]);
  const [txReceiptFile, setTxReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // State form budget
  const [budgetCatId, setBudgetCatId] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');

  // State untuk input kategori kustom ("Lainnya (Ketik sendiri)")
  const [txCustomCat, setTxCustomCat] = useState('');
  const [budgetCustomCat, setBudgetCustomCat] = useState('');

  // State Modal Edit Dompet
  const [editingWallet, setEditingWallet] = useState(null);
  const [editWalletName, setEditWalletName] = useState('');
  const [editWalletBalance, setEditWalletBalance] = useState('');

  // State Modal Edit Transaksi
  const [editingTx, setEditingTx] = useState(null);
  const [editTxType, setEditTxType] = useState('expense');
  const [editTxWalletId, setEditTxWalletId] = useState('');
  const [editTxToWalletId, setEditTxToWalletId] = useState('');
  const [editTxCategoryId, setEditTxCategoryId] = useState('');
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxDate, setEditTxDate] = useState('');
  const [editTxNote, setEditTxNote] = useState('');
  const [editTxReceiptFile, setEditTxReceiptFile] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // State Modal Preview Bukti Transaksi (Lightbox)
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState(null);

  const fetchAllData = async () => {
    setLoading(true);
    const [resWallets, resCategories, resTx, resBudgets] = await Promise.all([
      supabase.from('wallets').select('*').order('created_at', { ascending: true }),
      supabase.from('categories').select('*').order('name', { ascending: true }),
      supabase
        .from('transactions')
        .select('*, wallets!transactions_wallet_id_fkey(name), categories(name)')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('budgets')
        .select('*, categories(name)')
        .eq('month', selectedMonth)
        .eq('year', selectedYear),
    ]);

    if (resWallets.data) {
      setWallets(resWallets.data);
      if (selectedWalletId && !resWallets.data.some((w) => w.id === selectedWalletId)) {
        setSelectedWalletId(null);
      }
      if (resWallets.data.length > 0 && !txWalletId) {
        setTxWalletId(selectedWalletId || resWallets.data[0].id);
      }
    }
    if (resCategories.data) {
      setCategories(resCategories.data);
      const expenseCats = resCategories.data.filter((c) => c.type === 'expense');
      if (expenseCats.length > 0 && !budgetCatId) {
        setBudgetCatId(expenseCats[0].id);
      }
    }
    if (resTx.data) setTransactions(resTx.data);
    if (resBudgets.data) setBudgets(resBudgets.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (selectedWalletId) {
      setTxWalletId(selectedWalletId);
    }
  }, [selectedWalletId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsWalletSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsWalletSearchOpen(false);
        setPreviewReceiptUrl(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const filteredCategories = categories.filter((c) => c.type === txType);

  useEffect(() => {
    if (filteredCategories.length > 0 && txCategoryId !== '__custom__') {
      setTxCategoryId(filteredCategories[0].id);
    }
  }, [txType, categories]);

  const activeWallet = wallets.find((w) => w.id === selectedWalletId) || null;
  const getWalletName = (id) => wallets.find((w) => w.id === id)?.name || 'Dompet';

  const displayedWallets = showAllWallets
    ? wallets
    : wallets.filter((w, index) => index < 3 || w.id === selectedWalletId);

  const quickSearchWallets = wallets.filter((w) =>
    w.name.toLowerCase().includes(walletSearchQuery.trim().toLowerCase())
  );

  const getWalletBalance = (wallet) => {
    const masuk = transactions
      .filter((t) => t.wallet_id === wallet.id && t.type === 'income')
      .reduce((a, b) => a + Number(b.amount), 0);
    const keluar = transactions
      .filter((t) => t.wallet_id === wallet.id && t.type === 'expense')
      .reduce((a, b) => a + Number(b.amount), 0);
    const transferKeluar = transactions
      .filter((t) => t.wallet_id === wallet.id && t.type === 'transfer')
      .reduce((a, b) => a + Number(b.amount), 0);
    const transferMasuk = transactions
      .filter((t) => t.transfer_to_wallet_id === wallet.id && t.type === 'transfer')
      .reduce((a, b) => a + Number(b.amount), 0);

    return Number(wallet.initial_balance) + masuk - keluar + transferMasuk - transferKeluar;
  };

  const monthlyTransactionsAll = transactions.filter((t) => {
    const d = new Date(t.transaction_date);
    return d.getMonth() + 1 === Number(selectedMonth) && d.getFullYear() === Number(selectedYear);
  });

  const monthlyTransactions = selectedWalletId
    ? monthlyTransactionsAll.filter(
        (t) => t.wallet_id === selectedWalletId || t.transfer_to_wallet_id === selectedWalletId
      )
    : monthlyTransactionsAll;

  const chartTransactions = monthlyTransactions.filter((t) => t.type !== 'transfer');

  const activeBudgets = budgets.filter((b) =>
    selectedWalletId ? b.wallet_id === selectedWalletId : !b.wallet_id
  );

  const displayedBalance = activeWallet
    ? getWalletBalance(activeWallet)
    : wallets.reduce((acc, w) => acc + getWalletBalance(w), 0);

  const monthlyIncome = monthlyTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthlyExpense = monthlyTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const filteredHistoryTransactions = monthlyTransactions.filter((t) => {
    const matchType = filterType === 'all' || t.type === filterType;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchType;

    const noteText = (t.note || '').toLowerCase();
    const categoryText = (t.type === 'transfer' ? 'transfer dompet' : t.categories?.name || '').toLowerCase();
    const walletText = getWalletName(t.wallet_id).toLowerCase();
    const toWalletText = t.transfer_to_wallet_id ? getWalletName(t.transfer_to_wallet_id).toLowerCase() : '';

    const matchSearch =
      noteText.includes(q) ||
      categoryText.includes(q) ||
      walletText.includes(q) ||
      toWalletText.includes(q);

    return matchType && matchSearch;
  });

  const displayedTransactions = showAllTx
    ? filteredHistoryTransactions
    : filteredHistoryTransactions.slice(0, 3);

  // Validasi & pemilihan file bukti
  const handleSelectReceiptFile = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      alert('Format file harus PNG atau JPEG.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      alert(`Ukuran file maksimal ${MAX_UPLOAD_MB} MB.`);
      e.target.value = '';
      return;
    }

    setter(file);
  };

  // Kompres & Upload bukti ke Supabase Storage
  const uploadReceiptToStorage = async (file) => {
    const compressedBlob = await compressImage(file);
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, compressedBlob, { contentType: 'image/jpeg' });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
    return data.publicUrl;
  };

  // Handlers
  const handleAddWallet = async (e) => {
    e.preventDefault();
    if (!walletName.trim()) return;
    const { error } = await supabase.from('wallets').insert({
      user_id: userId,
      name: walletName.trim(),
      initial_balance: Number(walletBalance) || 0,
    });
    if (!error) {
      setWalletName('');
      setWalletBalance('');
      fetchAllData();
    }
  };

  const handleDeleteWallet = async (e, id) => {
    e.stopPropagation();
    if (!confirm('Hapus dompet ini? Semua transaksi di dalamnya juga akan terhapus.')) return;
    const { error } = await supabase.from('wallets').delete().eq('id', id);
    if (!error) {
      if (selectedWalletId === id) setSelectedWalletId(null);
      fetchAllData();
    }
  };

  const getOrCreateCategory = async (selectedId, customName, type) => {
    if (selectedId !== '__custom__') return selectedId;

    const cleanName = customName.trim();
    if (!cleanName) {
      alert('Silakan ketik nama kategori baru.');
      return null;
    }

    const existing = categories.find(
      (c) => c.type === type && c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing.id;

    const { data, error } = await supabase
      .from('categories')
      .insert({ name: cleanName, type })
      .select()
      .single();

    if (error) {
      alert(`Gagal membuat kategori baru: ${error.message}`);
      return null;
    }
    return data.id;
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!txWalletId || Number(txAmount) <= 0) return;

    if (txType === 'transfer') {
      if (!txToWalletId) {
        alert('Pilih dompet tujuan transfer.');
        return;
      }
      if (txWalletId === txToWalletId) {
        alert('Dompet asal dan dompet tujuan tidak boleh sama.');
        return;
      }
    } else if (!txCategoryId) {
      return;
    }

    setSubmitting(true);

    let finalCategoryId = null;
    if (txType !== 'transfer') {
      finalCategoryId = await getOrCreateCategory(txCategoryId, txCustomCat, txType);
      if (!finalCategoryId) {
        setSubmitting(false);
        return;
      }
    }

    let receiptUrl = null;
    if (txReceiptFile) {
      try {
        receiptUrl = await uploadReceiptToStorage(txReceiptFile);
      } catch (err) {
        alert(`Gagal upload bukti: ${err.message}`);
        setSubmitting(false);
        return;
      }
    }

    const payload = {
      user_id: userId,
      wallet_id: txWalletId,
      category_id: txType === 'transfer' ? null : finalCategoryId,
      transfer_to_wallet_id: txType === 'transfer' ? txToWalletId : null,
      type: txType,
      amount: Number(txAmount),
      note: txNote.trim(),
      transaction_date: txDate,
      receipt_url: receiptUrl,
    };

    const { error } = await supabase.from('transactions').insert(payload);
    if (error) {
      console.error('Error simpan transaksi:', error);
      alert(`Gagal menyimpan transaksi: ${error.message}`);
    } else {
      setTxAmount('');
      setTxNote('');
      setTxCustomCat('');
      setTxReceiptFile(null);
      if (txCategoryId === '__custom__') setTxCategoryId(finalCategoryId);
      fetchAllData();
    }
    setSubmitting(false);
  };

  const handleDeleteTransaction = async (tx) => {
    const { error } = await supabase.from('transactions').delete().eq('id', tx.id);
    if (!error) {
      if (tx.receipt_url) {
        const path = getStoragePathFromUrl(tx.receipt_url);
        if (path) {
          await supabase.storage.from('receipts').remove([path]);
        }
      }
      fetchAllData();
    }
  };

  // --- EDIT DOMPET ---
  const openEditWallet = (e, wallet) => {
    e.stopPropagation();
    setEditingWallet(wallet);
    setEditWalletName(wallet.name);
    setEditWalletBalance(String(wallet.initial_balance));
  };

  const handleUpdateWallet = async (e) => {
    e.preventDefault();
    if (!editingWallet || !editWalletName.trim()) return;
    setSavingEdit(true);

    const { error } = await supabase
      .from('wallets')
      .update({
        name: editWalletName.trim(),
        initial_balance: Number(editWalletBalance) || 0,
      })
      .eq('id', editingWallet.id);

    if (error) {
      alert(`Gagal memperbarui dompet: ${error.message}`);
    } else {
      setEditingWallet(null);
      fetchAllData();
    }
    setSavingEdit(false);
  };

  // --- EDIT TRANSAKSI ---
  const openEditTx = (tx) => {
    setEditingTx(tx);
    setEditTxType(tx.type);
    setEditTxWalletId(tx.wallet_id);
    setEditTxToWalletId(tx.transfer_to_wallet_id || '');
    setEditTxCategoryId(tx.category_id || '');
    setEditTxAmount(String(tx.amount));
    setEditTxDate(tx.transaction_date);
    setEditTxNote(tx.note || '');
    setEditTxReceiptFile(null);
  };

  const handleUpdateTransaction = async (e) => {
    e.preventDefault();
    if (!editingTx || !editTxWalletId || Number(editTxAmount) <= 0) return;

    if (editTxType === 'transfer') {
      if (!editTxToWalletId) {
        alert('Pilih dompet tujuan transfer.');
        return;
      }
      if (editTxWalletId === editTxToWalletId) {
        alert('Dompet asal dan tujuan tidak boleh sama.');
        return;
      }
    } else if (!editTxCategoryId) {
      alert('Pilih kategori transaksi.');
      return;
    }

    setSavingEdit(true);

    let updatedReceiptUrl = editingTx.receipt_url || null;
    if (editTxReceiptFile) {
      try {
        updatedReceiptUrl = await uploadReceiptToStorage(editTxReceiptFile);
        if (editingTx.receipt_url) {
          const oldPath = getStoragePathFromUrl(editingTx.receipt_url);
          if (oldPath) {
            await supabase.storage.from('receipts').remove([oldPath]);
          }
        }
      } catch (err) {
        alert(`Gagal upload bukti baru: ${err.message}`);
        setSavingEdit(false);
        return;
      }
    }

    const { error } = await supabase
      .from('transactions')
      .update({
        wallet_id: editTxWalletId,
        category_id: editTxType === 'transfer' ? null : editTxCategoryId,
        transfer_to_wallet_id: editTxType === 'transfer' ? editTxToWalletId : null,
        type: editTxType,
        amount: Number(editTxAmount),
        note: editTxNote.trim(),
        transaction_date: editTxDate,
        receipt_url: updatedReceiptUrl,
      })
      .eq('id', editingTx.id);

    if (error) {
      alert(`Gagal memperbarui transaksi: ${error.message}`);
    } else {
      setEditingTx(null);
      setEditTxReceiptFile(null);
      fetchAllData();
    }
    setSavingEdit(false);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!budgetCatId || Number(budgetLimit) <= 0) return;

    const finalCatId = await getOrCreateCategory(budgetCatId, budgetCustomCat, 'expense');
    if (!finalCatId) return;

    const existing = activeBudgets.find((b) => b.category_id === finalCatId);

    let result;
    if (existing) {
      result = await supabase
        .from('budgets')
        .update({ limit_amount: Number(budgetLimit) })
        .eq('id', existing.id);
    } else {
      result = await supabase.from('budgets').insert({
        user_id: userId,
        category_id: finalCatId,
        wallet_id: selectedWalletId || null,
        month: Number(selectedMonth),
        year: Number(selectedYear),
        limit_amount: Number(budgetLimit),
      });
    }

    if (result.error) {
      console.error('Error simpan anggaran:', result.error);
      alert(`Gagal menyimpan anggaran: ${result.error.message}`);
    } else {
      setBudgetLimit('');
      setBudgetCustomCat('');
      if (budgetCatId === '__custom__') setBudgetCatId(finalCatId);
      fetchAllData();
    }
  };

  const handleDeleteBudget = async (id) => {
    const { error } = await supabase.from('budgets').delete().eq('id', id);
    if (!error) fetchAllData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const periodLabel = `${NAMA_BULAN[selectedMonth - 1]} ${selectedYear}`;
  const walletLabel = activeWallet ? activeWallet.name : 'Semua Dompet';

  const handleExportExcel = () => {
    exportToExcel({
      transactions: filteredHistoryTransactions,
      getWalletName,
      periodLabel,
      walletLabel,
      totalIncome: monthlyIncome,
      totalExpense: monthlyExpense,
      displayedBalance,
      userName,
    });
  };

  const handleExportPDF = () => {
    exportToPDF({
      transactions: filteredHistoryTransactions,
      getWalletName,
      periodLabel,
      walletLabel,
      totalIncome: monthlyIncome,
      totalExpense: monthlyExpense,
      displayedBalance,
      userName,
    });
  };

  return (
    <div className="min-h-screen bg-[#E8DCC8] text-[#1F2A44] pb-12">
      {/* Header */}
      <header className="bg-[#1F2A44] text-[#E8DCC8] px-6 py-4 shadow-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="text-[#C6A75E]" size={24} />
            <span className="font-bold text-xl tracking-tight">KeesMU</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setWalletSearchQuery('');
                setIsWalletSearchOpen(true);
              }}
              className="flex items-center gap-1.5 bg-[#324163] text-[#E8DCC8] text-xs sm:text-sm px-3 py-1.5 rounded-lg border border-[#C6A75E]/40 hover:border-[#C6A75E] hover:bg-[#3e5078] transition-colors cursor-pointer"
              title="Cari & pindah dompet cepat (Ctrl + K)"
            >
              <Search size={14} className="text-[#C6A75E]" />
              <span className="hidden sm:inline">Cari Dompet</span>
            </button>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-[#324163] text-[#E8DCC8] text-sm px-3 py-1.5 rounded-lg border border-[#C6A75E]/40 focus:outline-none"
            >
              {NAMA_BULAN.map((nama, idx) => (
                <option key={nama} value={idx + 1}>
                  {nama}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-20 bg-[#324163] text-[#E8DCC8] text-sm px-2.5 py-1.5 rounded-lg border border-[#C6A75E]/40 focus:outline-none"
            />

            <span className="hidden md:inline text-sm text-[#E8DCC8]/80">{userName}</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm border border-[#C6A75E] text-[#C6A75E] px-3 py-1.5 rounded-lg hover:bg-[#C6A75E] hover:text-[#1F2A44] transition-colors cursor-pointer"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Kartu Ringkasan */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#1F2A44] text-[#E8DCC8] p-6 rounded-2xl shadow-md">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs uppercase tracking-widest text-[#C6A75E]">
                {activeWallet ? `Saldo — ${activeWallet.name}` : 'Total Saldo (Semua Dompet)'}
              </p>
              {activeWallet && (
                <button
                  onClick={() => setSelectedWalletId(null)}
                  className="text-[11px] bg-[#C6A75E]/20 text-[#C6A75E] px-2 py-0.5 rounded-full hover:bg-[#C6A75E] hover:text-[#1F2A44] transition-colors cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">{formatRupiah(displayedBalance)}</h2>
          </div>

          <div className="bg-[#FBF9F5] p-6 rounded-2xl border border-[#D6C7B2] shadow-sm">
            <p className="text-xs uppercase tracking-widest text-[#52607A] mb-1 flex items-center gap-1">
              <ArrowDownLeft size={14} className="text-emerald-600" /> Pemasukan ({NAMA_BULAN[selectedMonth - 1]})
            </p>
            <h2 className="text-2xl font-bold text-emerald-600">+{formatRupiah(monthlyIncome)}</h2>
          </div>

          <div className="bg-[#FBF9F5] p-6 rounded-2xl border border-[#D6C7B2] shadow-sm">
            <p className="text-xs uppercase tracking-widest text-[#52607A] mb-1 flex items-center gap-1">
              <ArrowUpRight size={14} className="text-rose-600" /> Pengeluaran ({NAMA_BULAN[selectedMonth - 1]})
            </p>
            <h2 className="text-2xl font-bold text-rose-600">-{formatRupiah(monthlyExpense)}</h2>
          </div>
        </section>

        {/* Baris Analitik */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpenseChart transactions={chartTransactions} />

          <div className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Target size={18} className="text-[#C6A75E]" />
                  Anggaran {NAMA_BULAN[selectedMonth - 1]} {selectedYear}
                </span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#E8DCC8] text-[#1F2A44]">
                  {activeWallet ? activeWallet.name : 'Global'}
                </span>
              </h3>

              <ul className="space-y-3 mb-4 max-h-44 overflow-y-auto pr-1">
                {activeBudgets.length === 0 ? (
                  <li className="text-sm text-[#52607A]">
                    Belum ada batas anggaran {activeWallet ? `untuk dompet ${activeWallet.name}` : 'global'} bulan ini.
                  </li>
                ) : (
                  activeBudgets.map((b) => {
                    const terpakai = monthlyTransactions
                      .filter((t) => t.type === 'expense' && t.category_id === b.category_id)
                      .reduce((acc, t) => acc + Number(t.amount), 0);
                    const limit = Number(b.limit_amount);
                    const persen = Math.min(Math.round((terpakai / limit) * 100), 100);
                    const barColor =
                      persen >= 100 ? 'bg-rose-600' : persen >= 80 ? 'bg-amber-500' : 'bg-emerald-600';

                    return (
                      <li key={b.id} className="text-sm">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-semibold">{b.categories?.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[#52607A]">
                              {formatRupiah(terpakai)} / {formatRupiah(limit)} ({persen}%)
                            </span>
                            <button
                              onClick={() => handleDeleteBudget(b.id)}
                              className="text-rose-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-[#E8DCC8] rounded-full overflow-hidden">
                          <div className={`h-full ${barColor} transition-all`} style={{ width: `${persen}%` }} />
                        </div>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-2 pt-3 border-t border-[#D6C7B2]">
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <select
                  value={budgetCatId}
                  onChange={(e) => setBudgetCatId(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs bg-white border border-[#D6C7B2] rounded-lg"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="__custom__">Lainnya (Ketik sendiri)</option>
                </select>
                <input
                  type="number"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  placeholder="Batas (Rp)"
                  min="1"
                  required
                  className="w-28 px-2.5 py-2 text-xs bg-white border border-[#D6C7B2] rounded-lg"
                />
                <button
                  type="submit"
                  className="bg-[#1F2A44] text-[#E8DCC8] text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[#324163] cursor-pointer"
                >
                  Simpan
                </button>
              </div>

              {budgetCatId === '__custom__' && (
                <input
                  type="text"
                  value={budgetCustomCat}
                  onChange={(e) => setBudgetCustomCat(e.target.value)}
                  placeholder="Ketik nama kategori baru (misal: Kosan, Listrik)"
                  required
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#C6A75E] rounded-lg focus:outline-none"
                />
              )}
            </form>
          </div>
        </section>

        {/* Konten Utama */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm h-fit">
            <h3 className="text-lg font-bold mb-4">Dompet Saya</h3>

            <ul className="space-y-2 mb-5">
              <li
                onClick={() => setSelectedWalletId(null)}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                  selectedWalletId === null
                    ? 'bg-[#C6A75E]/15 border-2 border-[#C6A75E] shadow-sm'
                    : 'bg-white border border-[#D6C7B2] hover:border-[#C6A75E]/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Layers size={16} className="text-[#1F2A44]" />
                  <div>
                    <p className="font-semibold text-sm">Semua Dompet</p>
                    <p className="text-xs text-[#52607A]">
                      {formatRupiah(wallets.reduce((acc, w) => acc + getWalletBalance(w), 0))}
                    </p>
                  </div>
                </div>
                {selectedWalletId === null && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1F2A44] text-[#C6A75E] px-2 py-0.5 rounded-full">
                    Aktif
                  </span>
                )}
              </li>

              {wallets.length === 0 ? (
                <li className="text-sm text-[#52607A] pt-2">Belum ada dompet.</li>
              ) : (
                displayedWallets.map((w) => {
                  const isActive = selectedWalletId === w.id;
                  return (
                    <li
                      key={w.id}
                      onClick={() => setSelectedWalletId(w.id)}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                        isActive
                          ? 'bg-[#C6A75E]/15 border-2 border-[#C6A75E] shadow-sm'
                          : 'bg-white border border-[#D6C7B2] hover:border-[#C6A75E]/70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm">{w.name}</p>
                          {isActive && (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1F2A44] text-[#C6A75E] px-2 py-0.5 rounded-full">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#52607A]">
                          {formatRupiah(getWalletBalance(w))}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => openEditWallet(e, w)}
                          className="text-[#52607A] hover:text-[#1F2A44] p-1 cursor-pointer"
                          title="Edit dompet"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteWallet(e, w.id)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Hapus dompet"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
            {wallets.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllWallets(!showAllWallets)}
                className="w-full mb-4 py-1.5 text-xs font-semibold text-[#52607A] hover:text-[#1F2A44] bg-white border border-dashed border-[#D6C7B2] hover:border-[#C6A75E] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                {showAllWallets ? (
                  <>
                    Ringkas daftar dompet <ChevronUp size={14} />
                  </>
                ) : (
                  <>
                    Lihat Semua Dompet ({wallets.length}) <ChevronDown size={14} />
                  </>
                )}
              </button>
            )}

            <form onSubmit={handleAddWallet} className="space-y-3 pt-4 border-t border-[#D6C7B2]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#52607A]">
                Tambah Dompet Baru
              </p>
              <input
                type="text"
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                placeholder="Nama (misal: Tunai, BSI)"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
              />
              <input
                type="number"
                value={walletBalance}
                onChange={(e) => setWalletBalance(e.target.value)}
                placeholder="Saldo awal (opsional)"
                min="0"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
              />
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1 bg-[#1F2A44] text-[#E8DCC8] text-sm font-semibold py-2 rounded-lg hover:bg-[#324163] cursor-pointer"
              >
                <Plus size={16} /> Tambah Dompet
              </button>
            </form>
          </section>

          <div className="lg:col-span-2 space-y-6">
            <section className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm">
              <h3 className="text-lg font-bold mb-4">Catat Transaksi Baru</h3>
              {wallets.length === 0 ? (
                <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                  Tambahkan minimal 1 dompet terlebih dahulu.
                </p>
              ) : (
                <form onSubmit={handleAddTransaction} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  >
                    <option value="expense">Pengeluaran (-)</option>
                    <option value="income">Pemasukan (+)</option>
                    <option value="transfer">Transfer Antar Dompet (↔)</option>
                  </select>
                  <select
                    value={txWalletId}
                    onChange={(e) => setTxWalletId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                  {txType === 'transfer' ? (
                    <select
                      value={txToWalletId}
                      onChange={(e) => setTxToWalletId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                    >
                      <option value="">-- Pilih Dompet Tujuan --</option>
                      {wallets
                        .filter((w) => w.id !== txWalletId)
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            Ke: {w.name}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <div className="space-y-2">
                      <select
                        value={txCategoryId}
                        onChange={(e) => setTxCategoryId(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                      >
                        {filteredCategories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                        <option value="__custom__">Lainnya (Ketik sendiri)</option>
                      </select>
                      {txCategoryId === '__custom__' && (
                        <input
                          type="text"
                          value={txCustomCat}
                          onChange={(e) => setTxCustomCat(e.target.value)}
                          placeholder="Ketik nama kategori baru..."
                          required
                          className="w-full px-3 py-2 text-sm bg-white border border-[#C6A75E] rounded-lg focus:outline-none"
                        />
                      )}
                    </div>
                  )}
                  <input
                    type="number"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Nominal (Rp)"
                    min="1"
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg h-fit"
                  />
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  />
                  <input
                    type="text"
                    value={txNote}
                    onChange={(e) => setTxNote(e.target.value)}
                    placeholder="Catatan (opsional)"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  />

                  {/* Upload Bukti Opsional (PNG/JPEG, Auto-Compress) */}
                  <div className="sm:col-span-2">
                    {txReceiptFile ? (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                        <span className="flex items-center gap-2 truncate">
                          <ImageIcon size={15} className="shrink-0 text-emerald-600" />
                          <span className="truncate font-medium">{txReceiptFile.name}</span>
                          <span className="text-emerald-600/80 shrink-0">
                            ({(txReceiptFile.size / 1024 / 1024).toFixed(2)} MB — otomatis dikompres)
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setTxReceiptFile(null)}
                          className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer shrink-0"
                          title="Batalkan file"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#52607A] bg-white border border-dashed border-[#D6C7B2] hover:border-[#C6A75E] hover:text-[#1F2A44] rounded-lg cursor-pointer transition-colors">
                        <Upload size={14} className="text-[#C6A75E]" />
                        <span>Upload Bukti / Struk (Opsional — PNG/JPG, maks {MAX_UPLOAD_MB} MB)</span>
                        <input
                          type="file"
                          accept="image/png, image/jpeg"
                          onChange={(e) => handleSelectReceiptFile(e, setTxReceiptFile)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#C6A75E] text-[#1F2A44] font-bold py-2.5 rounded-lg hover:bg-[#1F2A44] hover:text-[#E8DCC8] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <section className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-lg font-bold">
                  Riwayat Transaksi ({NAMA_BULAN[selectedMonth - 1]} {selectedYear})
                  {activeWallet && (
                    <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-[#E8DCC8] text-[#1F2A44]">
                      {activeWallet.name}
                    </span>
                  )}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                    title="Export ke Excel (.xlsx) siap cetak"
                  >
                    <FileSpreadsheet size={14} /> Excel
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPDF}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-rose-600/40 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                    title="Export Laporan ke PDF"
                  >
                    <FileDown size={14} /> PDF
                  </button>

                  {filteredHistoryTransactions.length > 3 && (
                    <button
                      onClick={() => setShowAllTx(!showAllTx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#D6C7B2] bg-white text-[#1F2A44] hover:border-[#C6A75E] hover:bg-[#E8DCC8]/40 transition-colors cursor-pointer"
                    >
                      {showAllTx ? (
                        <>
                          Ringkas <ChevronUp size={14} />
                        </>
                      ) : (
                        <>
                          Lihat Semua ({filteredHistoryTransactions.length}) <ChevronDown size={14} />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 mb-4">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52607A]"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari catatan, kategori, atau dompet..."
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52607A] hover:text-[#1F2A44] cursor-pointer"
                      title="Hapus pencarian"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="sm:w-44 px-3 py-2 text-xs sm:text-sm bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
                >
                  <option value="all">Semua Tipe</option>
                  <option value="expense">Pengeluaran (-)</option>
                  <option value="income">Pemasukan (+)</option>
                  <option value="transfer">Transfer (↔)</option>
                </select>
              </div>

              {loading ? (
                <p className="text-sm text-[#52607A]">Memuat data...</p>
              ) : filteredHistoryTransactions.length === 0 ? (
                <p className="text-sm text-[#52607A] py-4 text-center">
                  Tidak ada transaksi {activeWallet ? `untuk ${activeWallet.name}` : ''} pada bulan ini.
                </p>
              ) : (
                <>
                  <ul className="space-y-2.5">
                    {displayedTransactions.map((t) => {
                      const isIncome = t.type === 'income';
                      const isTransfer = t.type === 'transfer';
                      const isTransferIn =
                        isTransfer && activeWallet && t.transfer_to_wallet_id === activeWallet.id;

                      const borderClass = isTransfer
                        ? 'border-l-indigo-500'
                        : isIncome
                        ? 'border-l-emerald-500'
                        : 'border-l-rose-500';

                      const amountClass = isTransfer
                        ? isTransferIn
                          ? 'text-emerald-600'
                          : 'text-indigo-600'
                        : isIncome
                        ? 'text-emerald-600'
                        : 'text-rose-600';

                      const prefix = isTransfer ? (isTransferIn ? '+' : '↔ ') : isIncome ? '+' : '-';

                      return (
                        <li
                          key={t.id}
                          className={`flex items-center justify-between gap-3 p-3.5 bg-white border border-[#D6C7B2] rounded-xl border-l-4 ${borderClass}`}
                        >
                          <div>
                            <p className="font-semibold text-sm">
                              {isTransfer ? 'Transfer Dompet' : t.categories?.name || 'Kategori'}{' '}
                              <span className="font-normal text-xs text-[#52607A]">
                                •{' '}
                                {isTransfer
                                  ? `${getWalletName(t.wallet_id)} → ${getWalletName(
                                      t.transfer_to_wallet_id
                                    )}`
                                  : getWalletName(t.wallet_id)}
                              </span>
                            </p>
                            <p className="text-xs text-[#52607A]">
                              {t.note || 'Tanpa catatan'} — {t.transaction_date}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <span className={`font-bold text-sm mr-1 ${amountClass}`}>
                              {prefix}
                              {formatRupiah(t.amount)}
                            </span>
                            {t.receipt_url && (
                              <button
                                onClick={() => setPreviewReceiptUrl(t.receipt_url)}
                                className="text-[#C6A75E] hover:text-[#1F2A44] p-1 cursor-pointer"
                                title="Lihat bukti transaksi"
                              >
                                <ImageIcon size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => openEditTx(t)}
                              className="text-[#52607A] hover:text-[#1F2A44] p-1 cursor-pointer"
                              title="Edit transaksi"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteTransaction(t)}
                              className="text-rose-400 hover:text-rose-600 p-1 cursor-pointer"
                              title="Hapus transaksi"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {filteredHistoryTransactions.length > 3 && (
                    <button
                      onClick={() => setShowAllTx(!showAllTx)}
                      className="w-full mt-3 py-2 text-xs font-semibold text-[#52607A] hover:text-[#1F2A44] bg-white border border-dashed border-[#D6C7B2] hover:border-[#C6A75E] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
                    >
                      {showAllTx ? (
                        <>
                          Sembunyikan sebagian <ChevronUp size={14} />
                        </>
                      ) : (
                        <>
                          Tampilkan {filteredHistoryTransactions.length - 3} transaksi lainnya <ChevronDown size={14} />
                        </>
                      )}
                    </button>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* MODAL EDIT DOMPET */}
      {editingWallet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setEditingWallet(null)}
        >
          <div
            className="w-full max-w-md bg-[#FBF9F5] border border-[#D6C7B2] rounded-2xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#1F2A44]">Edit Dompet</h3>
              <button
                onClick={() => setEditingWallet(null)}
                className="text-[#52607A] hover:text-[#1F2A44] p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateWallet} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">
                  Nama Dompet
                </label>
                <input
                  type="text"
                  value={editWalletName}
                  onChange={(e) => setEditWalletName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">
                  Saldo Awal (Rp)
                </label>
                <input
                  type="number"
                  value={editWalletBalance}
                  onChange={(e) => setEditWalletBalance(e.target.value)}
                  min="0"
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingWallet(null)}
                  className="px-4 py-2 text-sm font-medium text-[#52607A] bg-white border border-[#D6C7B2] rounded-lg hover:bg-[#E8DCC8]/40 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 text-sm font-bold bg-[#1F2A44] text-[#E8DCC8] rounded-lg hover:bg-[#324163] disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT TRANSAKSI */}
      {editingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setEditingTx(null)}
        >
          <div
            className="w-full max-w-lg bg-[#FBF9F5] border border-[#D6C7B2] rounded-2xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#1F2A44]">Edit Transaksi</h3>
              <button
                onClick={() => setEditingTx(null)}
                className="text-[#52607A] hover:text-[#1F2A44] p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateTransaction} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">Tipe</label>
                <select
                  value={editTxType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setEditTxType(nextType);
                    if (nextType !== 'transfer') {
                      const firstCat = categories.find((c) => c.type === nextType);
                      if (firstCat) setEditTxCategoryId(firstCat.id);
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                >
                  <option value="expense">Pengeluaran (-)</option>
                  <option value="income">Pemasukan (+)</option>
                  <option value="transfer">Transfer Antar Dompet (↔)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">
                  {editTxType === 'transfer' ? 'Dompet Asal' : 'Dompet'}
                </label>
                <select
                  value={editTxWalletId}
                  onChange={(e) => setEditTxWalletId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">
                  {editTxType === 'transfer' ? 'Dompet Tujuan' : 'Kategori'}
                </label>
                {editTxType === 'transfer' ? (
                  <select
                    value={editTxToWalletId}
                    onChange={(e) => setEditTxToWalletId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  >
                    <option value="">-- Pilih Tujuan --</option>
                    {wallets
                      .filter((w) => w.id !== editTxWalletId)
                      .map((w) => (
                        <option key={w.id} value={w.id}>Ke: {w.name}</option>
                      ))}
                  </select>
                ) : (
                  <select
                    value={editTxCategoryId}
                    onChange={(e) => setEditTxCategoryId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  >
                    {categories
                      .filter((c) => c.type === editTxType)
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  value={editTxAmount}
                  onChange={(e) => setEditTxAmount(e.target.value)}
                  min="1"
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">Tanggal</label>
                <input
                  type="date"
                  value={editTxDate}
                  onChange={(e) => setEditTxDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52607A] mb-1">Catatan</label>
                <input
                  type="text"
                  value={editTxNote}
                  onChange={(e) => setEditTxNote(e.target.value)}
                  placeholder="Catatan (opsional)"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                />
              </div>

              {/* Upload / Ganti Bukti di Modal Edit */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#52607A] mb-1">
                  Bukti / Struk (Opsional)
                </label>
                {editTxReceiptFile ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                    <span className="flex items-center gap-2 truncate">
                      <ImageIcon size={15} className="shrink-0 text-emerald-600" />
                      <span className="truncate font-medium">{editTxReceiptFile.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditTxReceiptFile(null)}
                      className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#52607A] bg-white border border-dashed border-[#D6C7B2] hover:border-[#C6A75E] hover:text-[#1F2A44] rounded-lg cursor-pointer transition-colors">
                    <Upload size={14} className="text-[#C6A75E]" />
                    <span>
                      {editingTx.receipt_url
                        ? 'Ganti Bukti / Struk (PNG/JPG)'
                        : 'Upload Bukti / Struk (PNG/JPG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg"
                      onChange={(e) => handleSelectReceiptFile(e, setEditTxReceiptFile)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="px-4 py-2 text-sm font-medium text-[#52607A] bg-white border border-[#D6C7B2] rounded-lg hover:bg-[#E8DCC8]/40 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 text-sm font-bold bg-[#C6A75E] text-[#1F2A44] rounded-lg hover:bg-[#1F2A44] hover:text-[#E8DCC8] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW BUKTI TRANSAKSI (LIGHTBOX) */}
      {previewReceiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPreviewReceiptUrl(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-[#FBF9F5] border border-[#D6C7B2] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#1F2A44] text-[#E8DCC8]">
              <span className="text-sm font-bold flex items-center gap-2">
                <ImageIcon size={16} className="text-[#C6A75E]" /> Bukti Transaksi
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewReceiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs bg-[#C6A75E] text-[#1F2A44] font-semibold px-2.5 py-1 rounded-lg hover:bg-[#E8DCC8] transition-colors"
                >
                  <ExternalLink size={13} /> Buka Penuh
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewReceiptUrl(null)}
                  className="text-[#E8DCC8]/80 hover:text-white p-1 cursor-pointer"
                  title="Tutup (Esc)"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#E8DCC8]/40 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewReceiptUrl}
                alt="Bukti Transaksi"
                className="max-h-[68vh] w-auto rounded-lg object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL QUICK SEARCH DOMPET / COMMAND PALETTE (Ctrl + K) */}
      {isWalletSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 pt-20 sm:pt-28"
          onClick={() => setIsWalletSearchOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#FBF9F5] border border-[#D6C7B2] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 bg-white border-b border-[#D6C7B2]">
              <Search size={18} className="text-[#C6A75E] shrink-0" />
              <input
                type="text"
                autoFocus
                value={walletSearchQuery}
                onChange={(e) => setWalletSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickSearchWallets.length > 0) {
                    setSelectedWalletId(quickSearchWallets[0].id);
                    setIsWalletSearchOpen(false);
                  }
                }}
                placeholder="Ketik nama dompet (misal: SeaBank, Gina)..."
                className="w-full text-sm text-[#1F2A44] bg-transparent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsWalletSearchOpen(false)}
                className="text-[#52607A] hover:text-[#1F2A44] p-1 cursor-pointer"
                title="Tutup (Esc)"
              >
                <X size={18} />
              </button>
            </div>

            <ul className="max-h-72 overflow-y-auto p-2 space-y-1">
              {!walletSearchQuery.trim() && (
                <li
                  onClick={() => {
                    setSelectedWalletId(null);
                    setIsWalletSearchOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                    selectedWalletId === null
                      ? 'bg-[#C6A75E]/20 text-[#1F2A44]'
                      : 'hover:bg-[#E8DCC8]/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers size={16} className="text-[#1F2A44]" />
                    <span className="text-sm font-semibold">Semua Dompet (Global)</span>
                  </div>
                  <span className="text-xs font-medium text-[#52607A]">
                    {formatRupiah(wallets.reduce((acc, w) => acc + getWalletBalance(w), 0))}
                  </span>
                </li>
              )}

              {quickSearchWallets.length === 0 ? (
                <li className="text-center text-xs text-[#52607A] py-6">
                  Dompet &quot;{walletSearchQuery}&quot; tidak ditemukan.
                </li>
              ) : (
                quickSearchWallets.map((w) => {
                  const isActive = selectedWalletId === w.id;
                  return (
                    <li
                      key={w.id}
                      onClick={() => {
                        setSelectedWalletId(w.id);
                        setIsWalletSearchOpen(false);
                      }}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#C6A75E]/20 text-[#1F2A44] border border-[#C6A75E]/50'
                          : 'hover:bg-[#E8DCC8]/50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{w.name}</span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1F2A44] text-[#C6A75E] px-2 py-0.5 rounded-full">
                            Aktif
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-[#52607A]">
                        {formatRupiah(getWalletBalance(w))}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="px-4 py-2 bg-[#E8DCC8]/30 border-t border-[#D6C7B2] flex items-center justify-between text-[11px] text-[#52607A]">
              <span>Tekan <strong>Enter</strong> untuk pilih hasil teratas</span>
              <span><strong>Esc</strong> untuk tutup</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}