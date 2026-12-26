'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { useStore } from '@/store/useStore';
import { formatTimeAgo, formatClock } from '@/lib/format';

const Kitchen3DViewer = dynamic(() => import('@/components/Kitchen3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] rounded-2xl bg-[#281E17] border border-white/10 flex flex-col items-center justify-center gap-2 text-[#E8B98E]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-white/75">Chargement de la cuisine 3D...</span>
    </div>
  ),
});

export default function Kitchen() {
  const { orders, servers, updateOrderStatus, assignOrderServer } = useStore();
  const [ticketFilter, setTicketFilter] = useState<'ALL' | 'KOT' | 'BOT'>('ALL');
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [kdsLayout, setKdsLayout] = useState<'wall' | 'tablet'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1100 ? 'tablet' : 'wall'
  );
  const [tabletTab, setTabletTab] = useState<'active' | 'ready'>('active');
  const [preferredServers, setPreferredServers] = useState<Record<string, string>>({});

  useEffect(() => {
    const syncInitial = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setKdsLayout((prev) => (prev === 'wall' ? 'tablet' : prev));
      }
    };
    syncInitial();
  }, []);

  const activeOrders = useMemo(() => {
    const base = orders.filter((o) => o.status === 'pending' || o.status === 'preparing');
    if (ticketFilter === 'ALL') return base;
    return base.filter((o) =>
      o.items.some((item) => (item.ticketType || 'KOT') === ticketFilter)
    );
  }, [orders, ticketFilter]);

  const finishedOrders = useMemo(
    () => orders.filter((o) => o.status === 'finished'),
    [orders]
  );

  const freeServers = servers.filter((s) => s.available);

  const renderTicketCard = (order: (typeof activeOrders)[number], isWall: boolean) => {
    const isPreparing = order.status === 'preparing';
    const visibleItems =
      ticketFilter === 'ALL'
        ? order.items
        : order.items.filter((i) => (i.ticketType || 'KOT') === ticketFilter);

    return (
      <div
        key={order.id}
        className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
          isPreparing
            ? 'bg-[#34271E] border-[#DF8B42]/70'
            : 'bg-[#281E17] border-white/15'
        }`}
      >
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-xl bg-[#CA6E20] text-white font-black tabular-nums ${
                    isWall ? 'text-base' : 'text-sm'
                  }`}
                >
                  {order.tableId}
                </span>
                <span className="text-xs font-bold text-white/75 tabular-nums">#{order.id}</span>
              </div>
              <p className={`font-bold text-white mt-2 ${isWall ? 'text-base' : 'text-sm'}`}>
                {order.customerName}
              </p>
              <p className="text-xs text-white/65 tabular-nums mt-0.5">
                {order.guestCount} pl. · {formatClock(order.createdAt)} · {formatTimeAgo(order.createdAt)}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-lg text-xs font-black whitespace-nowrap ${
                isPreparing ? 'bg-[#E8B98E] text-[#231A14]' : 'bg-[#FEF6E4] text-[#9A6700]'
              }`}
            >
              {isPreparing ? 'En prépa' : 'En attente'}
            </span>
          </div>

          {order.remarks && (
            <div className="bg-[#FEF6E4]/15 border border-[#F5DDA6]/45 text-[#FCE2A4] rounded-xl px-3.5 py-2.5 text-xs font-bold">
              <i className="fa-solid fa-triangle-exclamation mr-1.5" aria-hidden="true" />
              {order.remarks}
            </div>
          )}

          <ul className="space-y-2.5 bg-black/30 rounded-xl p-3.5">
            {visibleItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span
                  className={`min-w-[32px] h-8 rounded-lg bg-white/15 text-[#E8B98E] font-black flex items-center justify-center tabular-nums ${
                    isWall ? 'text-base' : 'text-sm'
                  }`}
                >
                  {item.quantity}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-bold text-white leading-tight ${
                        isWall ? 'text-base' : 'text-sm'
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-white/10 text-white/80 shrink-0">
                      {item.ticketType === 'BOT' ? 'BOT' : 'KOT'}
                    </span>
                  </div>
                  {item.guestNumber && (
                    <span className="text-[11px] text-white/60">Convive {item.guestNumber}</span>
                  )}
                  {item.selectedOptions && item.selectedOptions.length > 0 && (
                    <div className="text-xs text-[#7BB8CC] font-bold mt-0.5">
                      {item.selectedOptions.map((o) => `+ ${o.name}`).join(' · ')}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5 pt-1">
          {isPreparing && (
            <select
              value={preferredServers[order.id] || ''}
              onChange={(e) =>
                setPreferredServers((prev) => ({ ...prev, [order.id]: e.target.value }))
              }
              className="w-full h-11 min-h-[44px] px-3.5 rounded-xl bg-black/35 border border-white/20 text-xs sm:text-sm font-bold text-white outline-none focus:border-[#E8B98E]"
            >
              <option value="" className="text-black">
                Attribution auto (serveur libre)
              </option>
              {servers.map((s) => (
                <option key={s.id} value={s.id} className="text-black">
                  {s.name} ({s.available ? 'Libre' : 'Occupé'})
                </option>
              ))}
            </select>
          )}

          {order.status === 'pending' ? (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'preparing')}
              className="w-full min-h-[52px] py-3.5 rounded-xl bg-[#CA6E20] hover:bg-[#D97C2E] text-white font-black text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-play text-xs" aria-hidden="true" />
              Commencer
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                updateOrderStatus(order.id, 'finished', preferredServers[order.id] || undefined)
              }
              className="w-full min-h-[52px] py-3.5 rounded-xl bg-[#1E4E5F] hover:bg-[#2B6D84] text-white font-black text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
              Terminer & attribuer
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderFinishedCard = (order: (typeof finishedOrders)[number]) => (
    <div
      key={order.id}
      className="bg-black/25 border border-[#1E4E5F]/50 rounded-2xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-black text-white text-base">
          Table {order.tableId} <span className="text-white/60 font-bold text-xs">· #{order.id}</span>
        </span>
        <span className="text-xs font-bold text-[#7BB8CC] tabular-nums">
          {order.items.reduce((s, i) => s + i.quantity, 0)} art.
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-white/65 font-bold">Serveur :</span>
        <select
          value={order.assignedServerId || ''}
          onChange={(e) => assignOrderServer(order.id, e.target.value)}
          className="bg-white/10 text-white rounded-xl px-3 py-2 min-h-[40px] text-xs font-bold outline-none cursor-pointer"
        >
          {servers.map((s) => (
            <option key={s.id} value={s.id} className="text-black">
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-hidden flex flex-col bg-[#1C140F] text-white"
    >
      {/* KDS Top Toolbar */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#261C15] flex flex-col xl:flex-row xl:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#CA6E20] text-white inline-flex items-center justify-center shrink-0">
            <i className="fa-solid fa-fire-burner text-lg" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-black leading-tight">Écran Préparation (KDS)</h2>
            <p className="text-xs text-white/65 tabular-nums">
              {activeOrders.length} en cours · {finishedOrders.length} prêtes · {freeServers.length} serveurs libres
            </p>
          </div>
        </div>

        <div className="w-full xl:w-auto overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 w-max">
            {/* Hardware Display Profile Switch: Wall Big Screen vs Validation Tablet */}
            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-xl">
              {(
                [
                  { id: 'wall', label: 'Écran Mur', icon: 'fa-solid fa-display' },
                  { id: 'tablet', label: 'Tablette Validation', icon: 'fa-solid fa-tablet-screen-button' },
                ] as const
              ).map((layoutOpt) => (
                <button
                  key={layoutOpt.id}
                  type="button"
                  onClick={() => setKdsLayout(layoutOpt.id)}
                  className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    kdsLayout === layoutOpt.id
                      ? 'bg-[#CA6E20] text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <i className={layoutOpt.icon} aria-hidden="true" />
                  {layoutOpt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-xl">
              {(
                [
                  { id: '2d', label: 'Tickets 2D', icon: 'fa-solid fa-table-cells-large' },
                  { id: '3d', label: 'Cuisine 3D', icon: 'fa-solid fa-cube' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    viewMode === m.id
                      ? 'bg-[#1E4E5F] text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <i className={m.icon} aria-hidden="true" />
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-xl">
              {(
                [
                  { id: 'ALL', label: 'Tous', icon: 'fa-solid fa-layer-group' },
                  { id: 'KOT', label: 'Cuisine (KOT)', icon: 'fa-solid fa-utensils' },
                  { id: 'BOT', label: 'Bar (BOT)', icon: 'fa-solid fa-martini-glass-citrus' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTicketFilter(f.id)}
                  className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    ticketFilter === f.id
                      ? 'bg-[#E8B98E] text-[#231A14]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <i className={f.icon} aria-hidden="true" />
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tablet Validation Status Switcher (replaces cramped bottom drawer on validation tablets) */}
      {kdsLayout === 'tablet' && viewMode === '2d' && (
        <div className="px-4 sm:px-6 py-2.5 bg-[#221812] border-b border-white/10 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTabletTab('active')}
            className={`flex-1 min-h-[46px] px-4 py-2 rounded-xl text-sm font-black inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tabletTab === 'active'
                ? 'bg-[#CA6E20] text-white'
                : 'bg-white/10 text-white/75 hover:text-white'
            }`}
          >
            <i className="fa-solid fa-fire-burner" aria-hidden="true" />
            <span>À valider ({activeOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTabletTab('ready')}
            className={`flex-1 min-h-[46px] px-4 py-2 rounded-xl text-sm font-black inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tabletTab === 'ready'
                ? 'bg-[#1E4E5F] text-white'
                : 'bg-white/10 text-white/75 hover:text-white'
            }`}
          >
            <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
            <span>Prêtes à servir ({finishedOrders.length})</span>
          </button>
        </div>
      )}

      {/* Workspace Body */}
      {kdsLayout === 'tablet' ? (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {viewMode === '3d' ? (
            <Kitchen3DViewer
              orders={orders}
              servers={servers}
              ticketFilter={ticketFilter}
              onUpdateOrderStatus={updateOrderStatus}
              heightClass="h-[460px] md:h-[540px]"
            />
          ) : tabletTab === 'active' ? (
            activeOrders.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-white/45 text-center">
                <i className="fa-solid fa-circle-check text-5xl mb-3 text-[#1E4E5F]" aria-hidden="true" />
                <p className="text-lg font-black text-white">Aucune commande à valider</p>
                <p className="text-sm mt-1">Les nouveaux tickets apparaîtront ici en direct.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {activeOrders.map((order) => renderTicketCard(order, false))}
              </div>
            )
          ) : finishedOrders.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-white/45 text-center">
              <i className="fa-solid fa-bell-concierge text-5xl mb-3 text-[#7BB8CC]/60" aria-hidden="true" />
              <p className="text-lg font-black text-white">Aucune commande prête</p>
              <p className="text-sm mt-1">Validez un ticket en cours pour notifier le serveur.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {finishedOrders.map((order) => renderFinishedCard(order))}
            </div>
          )}
        </div>
      ) : (
        /* Large Wall Display Mode: high-density overview + permanent right rail */
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {viewMode === '3d' ? (
              <div className="space-y-4">
                <Kitchen3DViewer
                  orders={orders}
                  servers={servers}
                  ticketFilter={ticketFilter}
                  onUpdateOrderStatus={updateOrderStatus}
                  heightClass="h-[540px]"
                />
              </div>
            ) : activeOrders.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-white/45 text-center">
                <i className="fa-solid fa-circle-check text-5xl mb-3 text-[#1E4E5F]" aria-hidden="true" />
                <p className="text-lg font-black text-white">Aucune commande en attente</p>
                <p className="text-sm mt-1">Les nouveaux tickets s’afficheront automatiquement ici.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
                {activeOrders.map((order) => renderTicketCard(order, true))}
              </div>
            )}
          </div>

          <aside className="lg:w-80 xl:w-96 bg-[#261C15] border-t lg:border-t-0 lg:border-l border-white/10 p-4 sm:p-5 flex flex-col shrink-0 max-h-[34vh] lg:max-h-none">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-[#7BB8CC] inline-flex items-center gap-2">
                <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
                Prêtes à récupérer
              </h3>
              <span className="text-xs font-black bg-[#1E4E5F] text-white px-2.5 py-0.5 rounded-full tabular-nums">
                {finishedOrders.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {finishedOrders.length === 0 ? (
                <p className="text-xs text-white/45 text-center py-8">
                  Aucune commande en attente d’enlèvement.
                </p>
              ) : (
                finishedOrders.map((order) => renderFinishedCard(order))
              )}
            </div>
          </aside>
        </div>
      )}
    </motion.div>
  );
}
