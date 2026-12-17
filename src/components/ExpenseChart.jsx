import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatRupiah } from '../utils/formatRupiah';

const COLORS = ['#1F2A44', '#C6A75E', '#E11D48', '#059669', '#2563EB', '#D97706', '#7C3AED', '#64748B'];

export default function ExpenseChart({ transactions }) {
  // Kelompokkan total pengeluaran berdasarkan nama kategori
  const expenseMap = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => {
      const name = t.categories?.name || 'Lainnya';
      acc[name] = (acc[name] || 0) + Number(t.amount);
      return acc;
    }, {});

  const data = Object.entries(expenseMap).map(([name, value]) => ({ name, value }));

  if (data.length === 0) {
    return (
      <div className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm flex items-center justify-center h-64">
        <p className="text-sm text-[#52607A]">Belum ada data pengeluaran pada bulan ini untuk digrafikkan.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#FBF9F5] p-5 rounded-2xl border border-[#D6C7B2] shadow-sm">
      <h3 className="text-lg font-bold mb-2">Proporsi Pengeluaran</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((_entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatRupiah(value)} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}