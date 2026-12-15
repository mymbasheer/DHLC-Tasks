import React from 'react';
import { useApp } from '../../context/AppContext';

export const Header: React.FC = () => {
  const { 
    user, 
    logout, 
    mobileMenuOpen, 
    setMobileMenuOpen, 
    isDarkMode, 
    toggleTheme, 
    isOnline, 
    syncStatus, 
    pendingOutboxCount, 
    triggerDeltaSync 
  } = useApp();

  if (!user) return null;

  return (
    <header
      className="sticky top-0 z-40 px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-[#d1d7db] dark:border-[#2a3942]"
      style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
    >
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        {/* Hamburger Toggle (Mobile Only) */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors touch-target cursor-pointer flex-shrink-0"
          aria-label="Toggle navigation menu"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Logo mark */}
        <div className="p-2 rounded-xl shadow-md bg-gradient-to-br from-brand-500 via-brand-600 to-emerald-600 flex-shrink-0">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold tracking-tight truncate bg-gradient-to-r from-slate-900 via-brand-600 to-emerald-600 dark:from-white dark:via-brand-400 dark:to-emerald-300 bg-clip-text text-transparent">
            DHLC Tasks
          </h1>
        </div>
      </div>

      <div className="flex items-center space-x-1.5 sm:space-x-3 flex-shrink-0">
        {/* Real-time Delta Sync & Offline State Indicator (Clickable to trigger manual sync) */}
        <button 
          onClick={() => triggerDeltaSync()}
          disabled={syncStatus === 'syncing'}
          className={`flex items-center space-x-1.5 px-2.5 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            isOnline 
              ? (pendingOutboxCount > 0 
                  ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40' 
                  : 'bg-[#d9fdd3] text-[#005c4b] border-[#00a884]/40 dark:bg-[#005c4b]/40 dark:text-[#25d366] dark:border-[#00a884]/40')
              : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40'
          }`}
          title={isOnline ? (syncStatus === 'syncing' ? 'Syncing outbox and pulling deltas...' : 'Click to run Delta Sync now') : 'Offline Mode: Mutations queued in IndexedDB outbox'}
        >
          <span className={`w-2 h-2 rounded-full ${
            syncStatus === 'syncing' 
              ? 'bg-brand-500 animate-spin' 
              : (isOnline && pendingOutboxCount === 0 ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500')
          }`}></span>
          <span className="hidden sm:inline">
            {syncStatus === 'syncing' 
              ? 'Syncing...' 
              : (isOnline 
                  ? (pendingOutboxCount > 0 ? `${pendingOutboxCount} Pending Sync` : 'Cloud Synced') 
                  : `Offline (${pendingOutboxCount} Queued)`)}
          </span>
        </button>

        <div className="hidden sm:flex items-center space-x-2 bg-white dark:bg-[#111b21] px-3 py-1.5 rounded-xl border border-[#d1d7db] dark:border-[#2a3942] text-[#111b21] dark:text-[#e9edef]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          <span className="text-xs font-semibold truncate max-w-[180px]">
            {user.displayName || user.email}
          </span>
        </div>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-all duration-200 touch-target cursor-pointer"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? (
            <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 7a5 5 0 100 10 5 5 0 000-10z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>

        <button
          onClick={logout}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all duration-200 touch-target cursor-pointer"
          title="Sign Out"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>
    </header>
  );
};
