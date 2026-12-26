'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  SubscriptionPlan,
  TenantSummary,
  TenantType,
  useStore,
} from '@/store/useStore';
import { CURRENCIES, formatClock, formatMoney } from '@/lib/format';
import InstitutionOnboardingModal from '@/components/InstitutionOnboardingModal';
import InstitutionLogo from '@/components/InstitutionLogo';

const TYPE_LABELS: Record<TenantType, { label: string; icon: string }> = {
  restaurant: { label: 'Restaurant', icon: 'fa-solid fa-utensils' },
  hotel_bar: { label: "Bar d'hôtel", icon: 'fa-solid fa-hotel' },
  snack: { label: 'Snack', icon: 'fa-solid fa-burger' },
  lounge: { label: 'Lounge', icon: 'fa-solid fa-martini-glass-citrus' },
  cafe: { label: 'Café', icon: 'fa-solid fa-mug-hot' },
  canteen: { label: 'Cantine', icon: 'fa-solid fa-kitchen-set' },
  wine_cellar: { label: 'Cave à vin', icon: 'fa-solid fa-wine-glass' },
};

const PLAN_STYLE: Record<SubscriptionPlan, string> = {
  essentiel: 'bg-[#EFF1F9] text-[#4E5470]',
  pro: 'bg-[#EEF0FF] text-[#2B2EC0]',
  entreprise: 'bg-[#14162B] text-[#5EDAD0]',
};

export default function SuperAdminInterface() {
  const {
    tenants,
    activeTenantId,
    notifications,
    switchTenant,
    updateTenant,
    deleteTenant,
    resendNotification,
  } = useStore();

  const [tab, setTab] = useState<'tenants' | 'messages' | 'analytics'>('tenants');
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'sms' | 'whatsapp'>('all');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [defaultCurrency, setDefaultCurrency] = useState('FCFA');

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q)
    );
  }, [tenants, search]);

  const filteredNotifs = useMemo(() => {
    if (channelFilter === 'all') return notifications;
    return notifications.filter((n) => n.channel === channelFilter);
  }, [notifications, channelFilter]);

  const totalMrr = useMemo(
    () => tenants.filter((t) => t.status === 'active').reduce((s, t) => s + t.monthlyPrice, 0),
    [tenants]
  );
  const totalOrders = useMemo(() => tenants.reduce((s, t) => s + t.ordersCount, 0), [tenants]);
  const totalNetworkRevenue = useMemo(() => tenants.reduce((s, t) => s + t.revenue, 0), [tenants]);

  const chartData = useMemo(
    () =>
      tenants.map((t) => ({
        name: t.name.length > 14 ? `${t.name.slice(0, 14)}…` : t.name,
        commandes: t.ordersCount,
        ca: t.revenue,
      })),
    [tenants]
  );

  const openWorkspace = (t: TenantSummary, role: 'admin' | 'client' | 'server' | 'kitchen' | 'cashier') => {
    switchTenant(t.id, role);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto bg-[#F6F7FC]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header Hero */}
        <div className="bg-[#14162B] text-white rounded-2xl p-6 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[#BFC2FC]">
              <i className="fa-solid fa-crown mr-1.5 text-[#5EDAD0]" aria-hidden="true" />
              Portail Créateur · Accès complet
            </p>
            <h2 className="text-2xl font-black">Super Administration Multi-Établissements</h2>
            <p className="text-sm text-white/70">
              Gérez toutes les instances clientes (restaurants, caves à vin, bars d’hôtel, snacks), leurs abonnements et le journal SMS & WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnboardingOpen(true)}
            className="px-5 py-3 rounded-xl bg-[#0F9B8E] hover:bg-[#17B0A2] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap self-start md:self-auto"
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
            Nouvelle institution
          </button>
        </div>

        {/* Network KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Institutions actives', value: `${tenants.filter((t) => t.status === 'active').length}/${tenants.length}`, icon: 'fa-solid fa-building', tone: 'bg-[#EEF0FF] text-[#474AF0]' },
            { label: 'Revenu mensuel (MRR)', value: formatMoney(totalMrr, defaultCurrency), icon: 'fa-solid fa-chart-line', tone: 'bg-[#E6F6F4] text-[#0F9B8E]' },
            { label: 'Commandes réseau', value: String(totalOrders), icon: 'fa-solid fa-receipt', tone: 'bg-[#FEF6E4] text-[#9A6700]' },
            { label: 'SMS & WhatsApp', value: String(notifications.length), icon: 'fa-solid fa-paper-plane', tone: 'bg-[#ECEFF7] text-[#14162B]' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#E2E5F0] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5">
              <span className={`w-11 h-11 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#5A607F] truncate">{kpi.label}</p>
                <p className="text-xl sm:text-2xl font-black text-[#14162B] tabular-nums truncate">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#ECEEFF] rounded-xl w-fit">
          {[
            { id: 'tenants', label: 'Établissements', icon: 'fa-solid fa-store', count: tenants.length },
            { id: 'messages', label: 'Journal SMS & WhatsApp', icon: 'fa-brands fa-whatsapp', count: notifications.length },
            { id: 'analytics', label: 'Statistiques réseau', icon: 'fa-solid fa-chart-column', count: null },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-white text-[#474AF0] shadow-xs' : 'text-[#5A607F] hover:text-[#14162B]'
              }`}
            >
              <i className={t.icon} aria-hidden="true" />
              <span>{t.label}</span>
              {t.count !== null && <span className="tabular-nums opacity-70">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* TAB 1: TENANTS */}
        {tab === 'tenants' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative max-w-md w-full">
                <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-[#787E9C] text-xs" aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par nom, ville, type ou gérant..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E5F0] text-sm outline-none focus:border-[#474AF0]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                  aria-label="Devise d’affichage réseau"
                  className="px-3 py-2 rounded-xl bg-white border border-[#CFD2FB] text-xs font-bold text-[#14162B] outline-none focus:border-[#474AF0]"
                >
                  {(['Afrique centrale (CEMAC)', 'Afrique de l’Ouest (UEMOA & CEDEAO)', 'Autres marchés africains', 'International'] as const).map((region) => (
                    <optgroup key={region} label={region}>
                      {CURRENCIES.filter((c) => c.region === region).map((c) => (
                        <option key={c.code} value={c.symbol}>
                          {c.code} · {c.symbol}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="text-xs font-bold text-[#5A607F]">
                  Volume réseau : <span className="text-[#14162B] tabular-nums">{formatMoney(totalNetworkRevenue, defaultCurrency)}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredTenants.map((t) => {
                const typeMeta = TYPE_LABELS[t.type] || TYPE_LABELS.restaurant;
                const isActive = activeTenantId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                      isActive ? 'border-[#474AF0] shadow-sm' : 'border-[#E2E5F0]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <InstitutionLogo
                            logoUrl={t.logoUrl}
                            name={t.name}
                            type={t.type}
                            sizeClass="w-12 h-12"
                            roundedClass="rounded-xl"
                          />
                          <div className="min-w-0">
                            <h3 className="text-base font-black text-[#14162B] truncate">{t.name}</h3>
                            <p className="text-xs text-[#5A607F] truncate">
                              {typeMeta.label} · {t.city}, {t.country}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase whitespace-nowrap ${PLAN_STYLE[t.plan]}`}>
                          {t.plan}
                        </span>
                      </div>

                      <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-xs">
                        <div>
                          <p className="font-black text-[#14162B] tabular-nums">{t.tablesCount}</p>
                          <p className="text-[10px] text-[#5A607F]">Tables</p>
                        </div>
                        <div>
                          <p className="font-black text-[#14162B] tabular-nums">{t.productsCount}</p>
                          <p className="text-[10px] text-[#5A607F]">Produits</p>
                        </div>
                        <div>
                          <p className="font-black text-[#0F9B8E] tabular-nums">{t.ordersCount}</p>
                          <p className="text-[10px] text-[#5A607F]">Commandes</p>
                        </div>
                      </div>

                      <div className="text-xs text-[#5A607F] space-y-1">
                        <p>
                          <i className="fa-regular fa-user mr-1.5 w-3.5 text-center" aria-hidden="true" />
                          {t.ownerName} ({t.ownerEmail})
                        </p>
                        <p className="flex items-center justify-between">
                          <span>
                            <i className="fa-solid fa-coins mr-1.5 w-3.5 text-center" aria-hidden="true" />
                            CA : <strong className="text-[#14162B] tabular-nums">{formatMoney(t.revenue, t.currency)}</strong>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              t.status === 'active'
                                ? 'bg-[#E6F6F4] text-[#0A7A70]'
                                : 'bg-[#FCEEF1] text-[#B63249]'
                            }`}
                          >
                            {t.status === 'active' ? 'Actif' : 'Suspendu'}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <select
                          value={t.plan}
                          onChange={(e) =>
                            updateTenant(t.id, { plan: e.target.value as SubscriptionPlan })
                          }
                          className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-[#CFD2FB] text-xs font-bold bg-white outline-none focus:border-[#474AF0]"
                        >
                          <option value="essentiel">Essentiel (0)</option>
                          <option value="pro">Pro (19 000)</option>
                          <option value="entreprise">Entreprise (39 000)</option>
                        </select>
                        <select
                          value={t.currency}
                          onChange={(e) =>
                            updateTenant(t.id, { currency: e.target.value })
                          }
                          aria-label={`Devise de ${t.name}`}
                          className="px-2 py-1.5 rounded-lg border border-[#CFD2FB] text-xs font-bold bg-white outline-none focus:border-[#474AF0]"
                        >
                          {CURRENCIES.map((c) => (
                            <option key={c.code} value={c.symbol}>
                              {c.code}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateTenant(t.id, {
                              status: t.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E5F0] text-xs font-bold text-[#5A607F] hover:text-[#14162B] cursor-pointer"
                          title={t.status === 'active' ? 'Suspendre' : 'Réactiver'}
                        >
                          <i className={`fa-solid ${t.status === 'active' ? 'fa-pause' : 'fa-play'}`} aria-hidden="true" />
                        </button>
                        {tenants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteTenant(t.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#F5CBD2] text-xs font-bold text-[#B63249] hover:bg-[#FCEEF1] cursor-pointer"
                            title="Supprimer l'espace"
                          >
                            <i className="fa-solid fa-trash-can" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E5F0] space-y-2">
                      <button
                        type="button"
                        onClick={() => openWorkspace(t, 'admin')}
                        className="w-full py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2"
                      >
                        <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                        Ouvrir l’espace (Admin complet)
                      </button>
                      <div className="grid grid-cols-4 gap-1.5 text-[10px] font-bold">
                        {(
                          [
                            { id: 'client', label: 'Client' },
                            { id: 'server', label: 'Serveur' },
                            { id: 'kitchen', label: 'Cuisine' },
                            { id: 'cashier', label: 'Caisse' },
                          ] as const
                        ).map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => openWorkspace(t, r.id)}
                            className="py-1.5 rounded-lg bg-[#F6F7FC] hover:bg-[#EEF0FF] text-[#5A607F] hover:text-[#474AF0] border border-[#E2E5F0] cursor-pointer"
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: GLOBAL SMS & WHATSAPP LOG */}
        {tab === 'messages' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 p-1 bg-white border border-[#E2E5F0] rounded-xl">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'sms', label: 'SMS' },
                    { id: 'whatsapp', label: 'WhatsApp' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setChannelFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      channelFilter === f.id ? 'bg-[#14162B] text-white' : 'text-[#5A607F] hover:bg-[#EEF0FF]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#5A607F]">
                Mode simulation actif (clés Twilio / WhatsApp API configurables dans .env.example)
              </p>
            </div>

            <div className="space-y-3">
              {filteredNotifs.map((n) => (
                <div
                  key={n.id}
                  className="bg-white border border-[#E2E5F0] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 text-white ${
                        n.channel === 'whatsapp' ? 'bg-[#25D366]' : 'bg-[#474AF0]'
                      }`}
                    >
                      <i
                        className={n.channel === 'whatsapp' ? 'fa-brands fa-whatsapp text-lg' : 'fa-solid fa-comment-sms'}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-[#14162B]">{n.title}</span>
                        <span className="px-2 py-0.5 rounded bg-[#EEF0FF] text-[#2B2EC0] text-[10px] font-bold">
                          {n.tenantName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#E6F6F4] text-[#0A7A70] text-[10px] font-bold uppercase">
                          {n.status === 'sent' ? 'Renvoyé' : 'Simulé'}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A607F] tabular-nums">
                        Pour : <strong>{n.recipientName}</strong> ({n.recipientPhone}) · {formatClock(n.createdAt)}
                      </p>
                      <pre className="text-xs text-[#14162B] bg-[#F6F7FC] border border-[#E2E5F0] rounded-xl p-3 whitespace-pre-wrap font-sans leading-relaxed mt-2">
                        {n.body}
                      </pre>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {n.whatsappUrl && (
                      <a
                        href={n.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1DA851] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                        Ouvrir WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => resendNotification(n.id)}
                      className="px-3 py-2 rounded-xl border border-[#E2E5F0] hover:border-[#474AF0] text-xs font-bold text-[#14162B] cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      <i className="fa-solid fa-rotate-right" aria-hidden="true" />
                      Renvoyer
                    </button>
                  </div>
                </div>
              ))}
              {filteredNotifs.length === 0 && (
                <div className="bg-white border border-[#E2E5F0] rounded-2xl py-16 text-center text-[#5A607F]">
                  <i className="fa-solid fa-inbox text-3xl opacity-30 mb-2" aria-hidden="true" />
                  <p className="text-sm font-bold">Aucune notification pour ce filtre.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ANALYTICS */}
        {tab === 'analytics' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="text-base font-black text-[#14162B]">Chiffre d’affaires simulé par établissement</h3>
              <p className="text-xs text-[#5A607F]">Vue consolidée de toutes les instances hébergées sur TableoX.</p>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E5F0" />
                  <XAxis dataKey="name" tick={{ fill: '#5A607F', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#5A607F', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="ca" name="CA (FCFA)" fill="#474AF0" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {onboardingOpen && (
        <InstitutionOnboardingModal
          onClose={() => setOnboardingOpen(false)}
          onCreated={() => setTab('tenants')}
        />
      )}
    </motion.div>
  );
}
