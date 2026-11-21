import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, ArrowRight, Users, User } from 'lucide-react';

type AccountMode = 'personal' | 'team';

export const RegisterPage: React.FC = () => {
  const [mode, setMode] = useState<AccountMode>('personal');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const payload: { email: string; password: string; account_type: AccountMode; invite_code?: string } = {
        email,
        password,
        account_type: mode,
      };
      if (mode === 'team' && inviteCode) {
        payload.invite_code = inviteCode;
      }
      const data = await authApi.register(payload);
      login(data.token, data.user);
      navigate('/');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      setError(error.response?.data?.error?.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <ShieldCheck className="w-7 h-7" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-white">
          Create OpsBoard Account
        </h2>
        <p className="mt-1 text-center text-xs text-slate-400">
          Choose how you want to use OpsBoard
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-900 border border-slate-800 py-8 px-4 shadow-xl sm:rounded-xl sm:px-10">

          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setMode('personal')}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-xs font-medium transition-all ${
                mode === 'personal'
                  ? 'bg-sky-500/10 border-sky-500 text-sky-300'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              <User className="w-5 h-5" />
              <span>Personal</span>
              <span className="text-[10px] font-normal opacity-70 text-center leading-tight">
                Your own private dashboard
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('team')}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-xs font-medium transition-all ${
                mode === 'team'
                  ? 'bg-violet-500/10 border-violet-500 text-violet-300'
                  : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Team</span>
              <span className="text-[10px] font-normal opacity-70 text-center leading-tight">
                Shared team dashboard
              </span>
            </button>
          </div>

          {/* Mode description */}
          <div className={`mb-5 p-3 rounded-lg text-[11px] leading-relaxed ${
            mode === 'personal'
              ? 'bg-sky-500/5 border border-sky-500/20 text-sky-300'
              : 'bg-violet-500/5 border border-violet-500/20 text-violet-300'
          }`}>
            {mode === 'personal'
              ? '🙋 Personal mode: Only you see your services. Register freely, no invite needed.'
              : '👥 Team mode: All team members share the same dashboard. First signup becomes admin and sets the invite code for others.'}
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-medium text-slate-300">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dev@company.com"
                className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Invite code — only shown for team mode and not the first user */}
            {mode === 'team' && (
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Invite Code{' '}
                  <span className="text-slate-500 font-normal">(leave blank if you are the first admin)</span>
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Ask your team admin for this"
                  className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500 font-mono"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-lg text-xs font-semibold text-white focus:outline-none transition-colors shadow-sm ${
                mode === 'team'
                  ? 'bg-violet-600 hover:bg-violet-500'
                  : 'bg-sky-500 hover:bg-sky-400'
              }`}
            >
              {loading ? 'Creating account...' : mode === 'team' ? 'Join / Create Team' : 'Create Personal Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-sky-400 hover:text-sky-300 font-medium">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
