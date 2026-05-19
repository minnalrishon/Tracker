import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, ArrowRight, AlertCircle, Loader2, Eye, EyeOff, User } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import type { CredentialResponse } from '@react-oauth/google';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    const payload = mode === 'login' ? { email, password } : { name, email, password };

    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }

      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify({ name: data.name, email: data.email }));
      navigate('/mutual-funds');
    } catch {
      setError('Connection error. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('http://localhost:5000/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Google login failed.');
        return;
      }

      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify({ name: data.name, email: data.email }));
      navigate('/mutual-funds');
    } catch {
      setError('Google Auth connection error.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Left side */}
      <div className="hidden lg:flex flex-col w-1/2 bg-slate-900 relative overflow-hidden p-12 justify-between">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="z-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Wealth<span className="text-emerald-400">Lens</span></h1>
        </div>

        <div className="z-10 max-w-md">
          <h2 className="text-4xl font-bold mb-6 leading-snug">Precision wealth management for modern investors.</h2>
          <div className="space-y-4">
            {[
              'Track Mutual Funds, Stocks, and Gold',
              'Advanced SIP & Rolling Returns analytics',
              'Multi-fund comparison engine',
            ].map((text) => (
              <div key={text} className="flex items-center gap-3 text-slate-300">
                <Shield className="w-5 h-5 text-emerald-400" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="z-10 text-sm text-slate-500">© 2026 WealthLens — minnal.in</div>
      </div>

      {/* Right side */}
      <div className="flex-1 flex flex-col justify-center items-center p-8">
        <div className="w-full max-w-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
            {/* Tabs */}
            <div className="flex gap-4 mb-8 border-b border-slate-800 pb-1">
              <button 
                onClick={() => { setMode('login'); setError(null); }}
                className={`pb-3 text-sm font-semibold transition-colors relative ${mode === 'login' ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Sign In
                {mode === 'login' && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-emerald-400" />}
              </button>
              <button 
                onClick={() => { setMode('signup'); setError(null); }}
                className={`pb-3 text-sm font-semibold transition-colors relative ${mode === 'signup' ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Create Account
                {mode === 'signup' && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-emerald-400" />}
              </button>
            </div>

            <h2 className="text-2xl font-bold mb-1">{mode === 'login' ? 'Welcome back' : 'Join WealthLens'}</h2>
            <p className="text-slate-400 text-sm mb-6">{mode === 'login' ? 'Access your dashboard' : 'Start your investment journey'}</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg px-4 py-3 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" required value={name} onChange={e => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="block w-full pl-10 pr-3 py-2.5 border border-slate-700 rounded-lg bg-slate-800/50 text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-700 rounded-lg bg-slate-800/50 text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type={showPassword ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-10 py-2.5 border border-slate-700 rounded-lg bg-slate-800/50 text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button 
                type="submit" disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-500 hover:bg-emerald-600 rounded-lg text-sm font-bold transition-all disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (mode === 'login' ? 'Sign In' : 'Create Account')}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="mt-8 relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
              <div className="relative flex justify-center text-xs"><span className="px-3 bg-slate-900 text-slate-500 uppercase">Or continue with</span></div>
            </div>

            <div className="mt-6 flex justify-center">
              <GoogleLogin 
                onSuccess={handleGoogleSuccess} 
                onError={() => setError('Google Authentication failed')}
                theme="filled_black" shape="pill" width="100%"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
