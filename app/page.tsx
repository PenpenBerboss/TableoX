'use client';

import { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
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

  return (
    <MotionConfig reducedMotion="user">
      {userRole === 'landing' ? (
        <LandingPage onSelectRole={setUserRole} />
      ) : userRole === 'client' ? (
        <ClientTablet />
      ) : (
        <div className="h-screen flex flex-col bg-[#FAF9FD] overflow-hidden">
          <div className="brand-accent-bar h-1 w-full shrink-0" aria-hidden="true" />
          <header className="bg-white border-b border-[#EAE5F3] px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
            </div>

            <nav className="hidden md:flex items-center gap-1 p-1 bg-[#F2EDFC] rounded-xl border border-[#E3DBF4]">
              {ROLE_TABS.map((t) => {
                const active = userRole === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setUserRole(t.id)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      active ? 'text-[#7C5CBF]' : 'text-[#655B7A] hover:text-[#1F1830]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="shell-role-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <i className={`${t.icon} relative z-10`} aria-hidden="true" />
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="px-3.5 py-2 rounded-lg border border-[#EAE5F3] text-xs sm:text-sm font-bold text-[#1F1830] hover:border-[#7C5CBF] hover:text-[#7C5CBF] hover:bg-[#F2EDFC]/50 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span>Accueil</span>
            </button>
          </header>

          <main className="flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={userRole}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                {userRole === 'server' && <ServerInterface />}
                {userRole === 'kitchen' && <Kitchen />}
                {userRole === 'admin' && <Dashboard />}
              </motion.div>
            </AnimatePresence>
          </main>

          <nav className="md:hidden bg-white border-t border-[#EAE5F3] grid grid-cols-4 h-14 shrink-0">
            {ROLE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setUserRole(t.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  userRole === t.id ? 'text-[#7C5CBF]' : 'text-[#655B7A]'
                }`}
              >
                <i className={`${t.icon} text-sm`} aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      <AnimatePresence>
        {lastToast && (
          <ToastBanner
            key={`${lastToast.tone}-${lastToast.message}`}
            message={lastToast.message}
            tone={lastToast.tone}
            onClose={dismissToast}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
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
      ? 'bg-[#0E9F84] text-white'
      : tone === 'warning'
        ? 'bg-[#D1435B] text-white'
        : 'bg-[#1F1830] text-white';

  const icon =
    tone === 'success'
      ? 'fa-solid fa-circle-check'
      : tone === 'warning'
        ? 'fa-solid fa-triangle-exclamation'
        : 'fa-solid fa-circle-info';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[calc(100%-2rem)]"
    >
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
    </motion.div>
  );
}
