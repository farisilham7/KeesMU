import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { Wallet, Mail, Lock } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg('Email atau password salah. Silakan coba lagi.');
    } else {
      navigate('/dashboard');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#E8DCC8] flex items-center justify-center p-4">
      <div className="bg-[#FBF9F5] w-full max-w-md p-8 rounded-2xl border border-[#D6C7B2] shadow-lg">
        {/* Header Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1F2A44] text-[#C6A75E] mb-3">
            <Wallet size={24} />
          </div>
          <h1 className="text-2xl font-bold text-[#1F2A44]">Masuk ke KeesMU</h1>
          <p className="text-sm text-[#52607A] mt-1">Kelola pundi-pundi keuanganmu dengan rapi</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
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
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D6C7B2] rounded-lg focus:outline-none focus:border-[#C6A75E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1F2A44] text-[#E8DCC8] font-semibold py-2.5 rounded-lg hover:bg-[#324163] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="text-center text-sm text-[#52607A] mt-6">
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-[#1F2A44] hover:text-[#9E7F3B]">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}