'use client';

import { useEffect } from 'react';
import { useStore, AppView } from '@/store/useStore';
import LandingPage from '@/components/LandingPage';
import ServerInterface from '@/components/ServerInterface';
import Kitchen from '@/components/Kitchen';
import Dashboard from '@/components/Dashboard';
import ClientTablet from '@/components/ClientTablet';
import BrandLogo from '@/components/BrandLogo';

const ROLE_TABS: Array<{ id: AppView; label: string; icon: string }> = [
  { id: 'client', label: 'Client', icon: 'fa-solid fa-tablet-screen-button' },
  { id: 'server', label: 'Serveur', icon: 'fa-solid fa-bell-concierge' },
  { id: 'kitchen', label: 'Cuisine', icon: 'fa-solid fa-fire-burner' },
  { id: 'admin', label: 'Admin', icon: 'fa-solid fa-chart-pie' },
];

export default function Home() {
  const { userRole, setUserRole, connectSocket, lastToast, dismissToast } = useStore();

  useEffect(() => {
    connectSocket();
  }, [connectSocket]);

  if (userRole === 'landing') {
    return (
      <>
        <LandingPage onSelectRole={setUserRole} />
        {lastToast && <ToastBanner message={lastToast.message} tone={lastToast.tone} onClose={dismissToast} />}
      </>
    );
  }

  if (userRole === 'client') {
    return (
      <>
        <ClientTablet />
        {lastToast && <ToastBanner message={lastToast.message} tone={lastToast.tone} onClose={dismissToast} />}
      </>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#F7F8F7] overflow-hidden">
      <div className="cameroon-bar h-1 w-full shrink-0" aria-hidden="true" />
      <header className="bg-white border-b border-[#E4E9E6] px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
        </div>

        {/* Fast Role Switcher */}
        <nav className="hidden md:flex items-center gap-1 p-1 bg-[#F2F4F2] rounded-xl">
          {ROLE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setUserRole(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                userRole === t.id
                  ? 'bg-white text-[#007A5E] shadow-xs'
                  : 'text-[#5A6860] hover:text-[#142019]'
              }`}
            >
              <i className={t.icon} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setUserRole('landing')}
          className="px-3.5 py-2 rounded-lg border border-[#E4E9E6] text-xs sm:text-sm font-bold text-[#142019] hover:border-[#007A5E] hover:text-[#007A5E] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Accueil</span>
        </button>
      </header>

      {/* Mobile Bottom Role Switcher Bar */}
      <main className="flex-1 overflow-hidden">
        {userRole === 'server' && <ServerInterface />}
        {userRole === 'kitchen' && <Kitchen />}
        {userRole === 'admin' && <Dashboard />}
      </main>

      <nav className="md:hidden bg-white border-t border-[#E4E9E6] grid grid-cols-4 h-14 shrink-0">
        {ROLE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setUserRole(t.id)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer ${
              userRole === t.id ? 'text-[#007A5E]' : 'text-[#5A6860]'
            }`}
          >
            <i className={`${t.icon} text-sm`} aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {lastToast && <ToastBanner message={lastToast.message} tone={lastToast.tone} onClose={dismissToast} />}
    </div>
  );
}

function ToastBanner({
  message,
  tone,
  onClose,
}: {
  message: string;
  tone: 'success' | 'info' | 'warning';
  onClose: () => void;
}) {
  const styles =
    tone === 'success'
      ? 'bg-[#007A5E] text-white'
      : tone === 'warning'
        ? 'bg-[#CE1126] text-white'
        : 'bg-[#142019] text-white';

  const icon =
    tone === 'success'
      ? 'fa-solid fa-circle-check'
      : tone === 'warning'
        ? 'fa-solid fa-triangle-exclamation'
        : 'fa-solid fa-circle-info';

  return (
    <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[calc(100%-2rem)] animate-fade-in">
      <div className={`${styles} rounded-xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 text-sm font-bold`}>
        <span className="inline-flex items-center gap-2.5">
          <i className={icon} aria-hidden="true" />
          <span>{message}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-white/80 hover:text-white cursor-pointer"
          aria-label="Fermer la notification"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
