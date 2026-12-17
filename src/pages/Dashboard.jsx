import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { formatRupiah } from '../utils/formatRupiah';
import ExpenseChart from '../components/ExpenseChart';
import {
  LogOut,
  Wallet,
  Plus,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Target,
} from 'lucide-react';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function Dashboard({ session }) {
  const userId = session?.user?.id;
  const userName = session?.user?.user_metadata?.full_name || session?.user?.email;

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // State data dari PostgreSQL
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  // State form dompet
  const [walletName, setWalletName] = useState('');
  const [walletBalance, setWalletBalance] = useState('');

  // State form transaksi
  const [txType, setTxType] = useState('expense');
  const [txWalletId, setTxWalletId] = useState('');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDate, setTxDate] = useState(now.toISOString().split('T')[0]);
  const [submitting, setSubmitting] = useState(false);

  // State form budget
  const [budgetCatId, setBudgetCatId] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');

  const fetchAllData = async () => {
    setLoading(true);
    const [resWallets, resCategories, resTx, resBudgets] = await Promise.all([
      supabase.from('wallets').select('*').order('created_at', { ascending: true }),
      supabase.from('categories').select('*').order('name', { ascending: true }),
      supabase
        .from('transactions')
        .select('*, wallets(name), categories(name)')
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
      if (resWallets.data.length > 0 && !txWalletId) {
        setTxWalletId(resWallets.data[0].id);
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

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const filteredCategories = categories.filter((c) => c.type === txType);

  useEffect(() => {
    if (filteredCategories.length > 0) {
      setTxCategoryId(filteredCategories[0].id);
    }
  }, [txType, categories]);

  // Filter transaksi sesuai bulan & tahun yang dipilih
  const monthlyTransactions = transactions.filter((t) => {
    const d = new Date(t.transaction_date);
    return d.getMonth() + 1 === Number(selectedMonth) && d.getFullYear() === Number(selectedYear);
  });

  // Perhitungan Saldo Keseluruhan (semua waktu)
  const totalInitialBalance = wallets.reduce((acc, w) => acc + Number(w.initial_balance), 0);
  const allTimeIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const allTimeExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const totalBalance = totalInitialBalance + allTimeIncome - allTimeExpense;

  // Perhitungan Pemasukan & Pengeluaran Bulan Terpilih
  const monthlyIncome = monthlyTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthlyExpense = monthlyTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);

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

  const handleDeleteWallet = async (id) => {
    if (!confirm('Hapus dompet ini? Semua transaksi di dalamnya juga akan terhapus.')) return;
    const { error } = await supabase.from('wallets').delete().eq('id', id);
    if (!error) fetchAllData();
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!txWalletId || !txCategoryId || Number(txAmount) <= 0) return;
    setSubmitting(true);
    const { error } = await supabase.from('transactions').insert({
      user_id: userId,
      wallet_id: txWalletId,
      category_id: txCategoryId,
      type: txType,
      amount: Number(txAmount),
      note: txNote.trim(),
      transaction_date: txDate,
    });
    if (!error) {
      setTxAmount('');
      setTxNote('');
      fetchAllData();
    }
    setSubmitting(false);
  };

  const handleDeleteTransaction = async (id) => {
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (!error) fetchAllData();
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!budgetCatId || Number(budgetLimit) <= 0) return;

    const { error } = await supabase.from('budgets').upsert(
      {
        user_id: userId,
        category_id: budgetCatId,
        month: Number(selectedMonth),
        year: Number(selectedYear),
        limit_amount: Number(budgetLimit),
      },
      { onConflict: 'user_id,category_id,month,year' }
    );

    if (!error) {
      setBudgetLimit('');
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
            {/* Filter Bulan & Tahun */}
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
            <p className="text-xs uppercase tracking-widest text-[#C6A75E] mb-1">
              Total Saldo (Semua Dompet)
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">{formatRupiah(totalBalance)}</h2>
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

        {/* Baris Analitik: Grafik Recharts + Anggaran Bulanan */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpenseChart transactions={monthlyTransactions} />

          <div className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                <Target size={18} className="text-[#C6A75E]" />
                Anggaran {NAMA_BULAN[selectedMonth - 1]} {selectedYear}
              </h3>

              <ul className="space-y-3 mb-4 max-h-44 overflow-y-auto pr-1">
                {budgets.length === 0 ? (
                  <li className="text-sm text-[#52607A]">Belum ada batas anggaran bulan ini.</li>
                ) : (
                  budgets.map((b) => {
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

            <form onSubmit={handleSaveBudget} className="flex flex-wrap sm:flex-nowrap gap-2 pt-3 border-t border-[#D6C7B2]">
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
            </form>
          </div>
        </section>

        {/* Konten Utama: Dompet, Form Transaksi, Riwayat */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm h-fit">
            <h3 className="text-lg font-bold mb-4">Dompet Saya</h3>
            <ul className="space-y-2 mb-5">
              {wallets.length === 0 ? (
                <li className="text-sm text-[#52607A]">Belum ada dompet.</li>
              ) : (
                wallets.map((w) => {
                  const masuk = transactions
                    .filter((t) => t.wallet_id === w.id && t.type === 'income')
                    .reduce((a, b) => a + Number(b.amount), 0);
                  const keluar = transactions
                    .filter((t) => t.wallet_id === w.id && t.type === 'expense')
                    .reduce((a, b) => a + Number(b.amount), 0);
                  return (
                    <li
                      key={w.id}
                      className="flex items-center justify-between p-3 bg-white border border-[#D6C7B2] rounded-xl"
                    >
                      <div>
                        <p className="font-semibold text-sm">{w.name}</p>
                        <p className="text-xs text-[#52607A]">
                          {formatRupiah(Number(w.initial_balance) + masuk - keluar)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteWallet(w.id)}
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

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
                  <select
                    value={txCategoryId}
                    onChange={(e) => setTxCategoryId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
                  >
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Nominal (Rp)"
                    min="1"
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D6C7B2] rounded-lg"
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
              <h3 className="text-lg font-bold mb-4">
                Riwayat Transaksi ({NAMA_BULAN[selectedMonth - 1]} {selectedYear})
              </h3>
              {loading ? (
                <p className="text-sm text-[#52607A]">Memuat data...</p>
              ) : monthlyTransactions.length === 0 ? (
                <p className="text-sm text-[#52607A] py-4 text-center">
                  Tidak ada transaksi pada bulan ini.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {monthlyTransactions.map((t) => {
                    const isIncome = t.type === 'income';
                    return (
                      <li
                        key={t.id}
                        className={`flex items-center justify-between gap-3 p-3.5 bg-white border border-[#D6C7B2] rounded-xl border-l-4 ${
                          isIncome ? 'border-l-emerald-500' : 'border-l-rose-500'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-sm">
                            {t.categories?.name || 'Kategori'}{' '}
                            <span className="font-normal text-xs text-[#52607A]">
                              • {t.wallets?.name}
                            </span>
                          </p>
                          <p className="text-xs text-[#52607A]">
                            {t.note || 'Tanpa catatan'} — {t.transaction_date}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {isIncome ? '+' : '-'}{formatRupiah(t.amount)}
                          </span>
                          <button
                            onClick={() => handleDeleteTransaction(t.id)}
                            className="text-rose-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}