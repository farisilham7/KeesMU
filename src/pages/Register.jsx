import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { Wallet, User, Mail, Lock } from 'lucide-react';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else if (data.session) {
      // Jika konfirmasi email di Supabase dimatikan, langsung masuk dashboard
      navigate('/dashboard');
    } else {
      setMessage({
        type: 'success',
        text: 'Pendaftaran berhasil! Silakan cek inbox emailmu untuk verifikasi akun.',
      });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#E8DCC8] flex items-center justify-center p-4">
      <div className="bg-[#FBF9F5] w-full max-w-md p-8 rounded-2xl border border-[#D6C7B2] shadow-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1F2A44] text-[#C6A75E] mb-3">
            <Wallet size={24} />
          </div>
          <h1 className="text-2xl font-bold text-[#1F2A44]">Daftar Akun KeesMU</h1>
          <p className="text-sm text-[#52607A] mt-1">Mulai catat keuanganmu secara gratis</p>
        </div>

        {message.text && (
          <div
            className={`mb-4 p-3 rounded-lg border text-sm ${
              message.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#1F2A44] mb-1">Nama Lengkap</label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-[#52607A]" size={18} />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Muhammad Faris Ilham"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1F2A44] mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-[#52607A]" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1F2A44] mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-[#52607A]" size={18} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                minLength={6}
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#C6A75E] text-[#1F2A44] font-bold py-2.5 rounded-lg hover:bg-[#1F2A44] hover:text-[#E8DCC8] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Mendaftarkan...' : 'Buat Akun'}
          </button>
        </form>

        <p className="text-center text-sm text-[#52607A] mt-6">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-[#1F2A44] hover:text-[#9E7F3B]">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}