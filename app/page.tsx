'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useStore, AppView } from '@/store/useStore';
import LandingPage from '@/components/LandingPage';
import BrandLogo from '@/components/BrandLogo';
import InstitutionLogo from '@/components/InstitutionLogo';

const WorkspaceFallback = () => (
  <div className="h-full min-h-[260px] flex items-center justify-center bg-[#F6F7FC] text-[#474AF0]">
    <i className="fa-solid fa-spinner fa-spin text-2xl" aria-hidden="true" />
  </div>
);

const ServerInterface = dynamic(() => import('@/components/ServerInterface'), { ssr: false, loading: WorkspaceFallback });
const Kitchen = dynamic(() => import('@/components/Kitchen'), { ssr: false, loading: WorkspaceFallback });
const CashierInterface = dynamic(() => import('@/components/CashierInterface'), { ssr: false, loading: WorkspaceFallback });
const Dashboard = dynamic(() => import('@/components/Dashboard'), { ssr: false, loading: WorkspaceFallback });
const ClientTablet = dynamic(() => import('@/components/ClientTablet'), { ssr: false, loading: WorkspaceFallback });
const SuperAdminInterface = dynamic(() => import('@/components/SuperAdminInterface'), { ssr: false, loading: WorkspaceFallback });

const ROLE_TABS: Array<{ id: AppView; label: string; icon: string }> = [
  { id: 'client', label: 'Client', icon: 'fa-solid fa-tablet-screen-button' },
  { id: 'server', label: 'Serveur', icon: 'fa-solid fa-bell-concierge' },
  { id: 'kitchen', label: 'Cuisine', icon: 'fa-solid fa-fire-burner' },
  { id: 'cashier', label: 'Caisse', icon: 'fa-solid fa-cash-register' },
  { id: 'admin', label: 'Admin', icon: 'fa-solid fa-chart-pie' },
  { id: 'superadmin', label: 'Super Admin', icon: 'fa-solid fa-crown' },
];

export default function Home() {
  const {
    userRole,
    setUserRole,
    connectSocket,
    lastToast,
    dismissToast,
    orders,
    tenants,
    activeTenantId,
    billingSettings,
    switchTenant,
  } = useStore();
  const pendingCashier = orders.filter((o) => o.paymentStatus === 'awaiting_cashier').length;
  const activeTenant = tenants.find((t) => t.id === activeTenantId);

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
        <div className="h-screen flex flex-col bg-[#F6F7FC] overflow-hidden">
          <div className="brand-accent-bar h-1 w-full shrink-0" aria-hidden="true" />
          <header className="bg-white border-b border-[#E2E5F0] px-3 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-2.5 lg:gap-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
              {tenants.length > 0 && userRole !== 'superadmin' && (
                <div className="hidden md:flex items-center gap-2 bg-[#F6F7FC] border border-[#CFD2FB] rounded-xl pl-1.5 pr-2 py-1 min-h-[40px]">
                  <InstitutionLogo
                    logoUrl={billingSettings.logoUrl || activeTenant?.logoUrl}
                    name={billingSettings.institutionName}
                    type={activeTenant?.type}
                    sizeClass="w-7 h-7"
                    roundedClass="rounded-lg"
                  />
                  <select
                    value={activeTenantId}
                    onChange={(e) => switchTenant(e.target.value)}
                    aria-label="Changer d'établissement"
                    className="bg-transparent text-xs font-bold text-[#14162B] outline-none cursor-pointer max-w-[115px] lg:max-w-[165px] truncate"
                  >
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 bg-[#EEF0FF] rounded-xl border border-[#CFD2FB]">
              {ROLE_TABS.map((t) => {
                const active = userRole === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setUserRole(t.id)}
                    className={`relative px-2.5 lg:px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      active ? 'text-[#474AF0]' : 'text-[#5A607F] hover:text-[#14162B]'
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
                    {t.id === 'cashier' && pendingCashier > 0 && (
                      <span className="relative z-10 px-1.5 py-0.5 rounded-full bg-[#474AF0] text-white text-[9px] font-black leading-none tabular-nums">
                        {pendingCashier}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setUserRole('landing')}
              aria-label="Accueil"
              className="px-3 lg:px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2E5F0] text-xs sm:text-sm font-bold text-[#14162B] hover:border-[#474AF0] hover:text-[#474AF0] hover:bg-[#EEF0FF]/50 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span className="hidden lg:inline">Accueil</span>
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
                {userRole === 'cashier' && <CashierInterface />}
                {userRole === 'admin' && <Dashboard />}
                {userRole === 'superadmin' && <SuperAdminInterface />}
              </motion.div>
            </AnimatePresence>
          </main>

          <nav className="md:hidden bg-white border-t border-[#E2E5F0] grid grid-cols-6 h-14 shrink-0">
            {ROLE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setUserRole(t.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors cursor-pointer ${
                  userRole === t.id ? 'text-[#474AF0]' : 'text-[#5A607F]'
                }`}
              >
                <i className={`${t.icon} text-sm`} aria-hidden="true" />
                <span>{t.label}</span>
                {t.id === 'cashier' && pendingCashier > 0 && (
                  <span className="absolute top-1.5 right-3 w-4 h-4 rounded-full bg-[#474AF0] text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                    {pendingCashier}
                  </span>
                )}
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
      ? 'bg-[#0F9B8E] text-white'
      : tone === 'warning'
        ? 'bg-[#D1435B] text-white'
        : 'bg-[#14162B] text-white';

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
