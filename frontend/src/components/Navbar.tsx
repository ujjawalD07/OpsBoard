import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Bell, Users, User } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const isTeam = user?.account_type === 'team';

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/40 px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-slate-400 bg-slate-800/80 px-2 py-1 rounded">
          ENV: PRODUCTION
        </span>
        {/* Mode badge */}
        <span className={`flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-1 rounded ${
          isTeam
            ? 'bg-violet-500/10 border border-violet-500/30 text-violet-400'
            : 'bg-sky-500/10 border border-sky-500/30 text-sky-400'
        }`}>
          {isTeam ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
          {isTeam ? `TEAM${user?.role === 'admin' ? ' · ADMIN' : ''}` : 'PERSONAL'}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <button
          title="Notifications"
          className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
        >
          <Bell className="w-4 h-4" />
        </button>

        <div className="h-5 w-[1px] bg-slate-800" />

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400">
              <UserIcon className="w-4 h-4" />
            </div>
            <span className="text-xs font-medium">{user?.email}</span>
          </div>

          <button
            onClick={logout}
            title="Log out"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

