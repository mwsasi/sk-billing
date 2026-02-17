
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const { loginAsGuest } = useAuth();
  
  const [email, setEmail] = useState('admin@sk-erp.com');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      if (data?.user) navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-indigo-100 rounded-full blur-[150px] -ml-64 -mt-64 opacity-50"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-rose-100 rounded-full blur-[150px] -mr-64 -mb-64 opacity-50"></div>

      <div className="w-full max-w-lg z-10 animate-in fade-in zoom-in duration-700">
        <div className="bg-white rounded-[3.5rem] shadow-2xl overflow-hidden border border-slate-200 p-12 lg:p-16">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white rounded-[2rem] text-4xl font-black shadow-2xl shadow-indigo-600/40 mb-8 transform hover:scale-105 transition-transform">
              SK
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">Cloud Core</h1>
            <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">Access Secure Terminal</p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-100 text-rose-600 p-4 rounded-2xl text-xs font-bold mb-8 text-center animate-in shake">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Operator ID</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none transition-all text-slate-900 font-bold shadow-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Security Key</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none transition-all text-slate-900 font-bold shadow-sm"
              />
            </div>

            <div className="pt-4 space-y-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/20 transition-all text-sm"
              >
                {loading ? 'Authenticating...' : 'Establish Connection'}
              </button>
              
              <button
                type="button"
                onClick={() => { loginAsGuest(); navigate('/'); }}
                className="w-full py-4 bg-white text-slate-500 rounded-[1.5rem] font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all border border-slate-200 shadow-sm"
              >
                Demo Guest Terminal
              </button>
            </div>
          </form>

          <div className="mt-12 text-center">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-loose">
               Default Admin Account Provisioned<br/>
               <span className="text-indigo-600/60">admin@sk-erp.com / admin123</span>
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
