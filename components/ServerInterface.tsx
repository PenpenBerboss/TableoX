'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useStore, Order } from '@/store/useStore';
import { formatMoney, formatTimeAgo, ORDER_STATUS_META } from '@/lib/format';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';

export default function ServerInterface() {
  const {
    orders,
    tables,
    servers,
    billingSettings,
    activeServerId,
    setActiveServerId,
    updateOrderStatus,
    assignOrderServer,
    toggleServerAvailability,
    updateTableStatus,
  } = useStore();

  const currency = billingSettings.currency || 'FCFA';

  const [tab, setTab] = useState<'ready' | 'tables' | 'served'>('ready');
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [receiptView, setReceiptView] = useState<Order | null>(null);

  const readyOrders = useMemo(() => {
    const list = orders.filter((o) => o.status === 'finished');
    if (activeServerId === 'all') return list;
    return list.filter((o) => o.assignedServerId === activeServerId);
  }, [orders, activeServerId]);

  const inKitchenCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders]
  );

  const servedOrders = useMemo(() => {
    const list = orders.filter((o) => o.status === 'served');
    if (activeServerId === 'all') return list;
    return list.filter((o) => o.assignedServerId === activeServerId);
  }, [orders, activeServerId]);

  const zones = useMemo(
    () => ['Toutes', ...Array.from(new Set(tables.map((t) => t.zone)))],
    [tables]
  );

  const visibleTables = useMemo(
    () => (selectedZone === 'Toutes' ? tables : tables.filter((t) => t.zone === selectedZone)),
    [tables, selectedZone]
  );

  const cycleTableStatus = (id: string, current: string) => {
    const next =
      current === 'vacant'
        ? 'reserved'
        : current === 'reserved'
          ? 'occupied'
          : 'vacant';
    updateTableStatus(id, next);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto bg-[#FAF9FD]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Prêtes à servir', value: readyOrders.length, icon: 'fa-solid fa-bell-concierge', tone: 'bg-[#E8F7F4] text-[#0E9F84]' },
            { label: 'En cuisine', value: inKitchenCount, icon: 'fa-solid fa-fire-burner', tone: 'bg-[#F2EDFC] text-[#7C5CBF]' },
            { label: 'Équipe libre', value: `${servers.filter((s) => s.available).length}/${servers.length}`, icon: 'fa-solid fa-user-check', tone: 'bg-[#FEF6E4] text-[#9A6700]' },
            { label: 'Servies', value: orders.filter((o) => o.status === 'served').length, icon: 'fa-solid fa-circle-check', tone: 'bg-[#F2F0F7] text-[#1F1830]' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#EAE5F3] rounded-2xl p-4 sm:p-5 flex items-center gap-4">
              <span className={`w-11 h-11 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#655B7A] truncate">{kpi.label}</p>
                <p className="text-2xl font-black text-[#1F1830] tabular-nums">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Team Availability Bar */}
        <div className="bg-white border border-[#EAE5F3] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#1F1830]">Équipe en salle</h2>
              <p className="text-xs text-[#655B7A]">
                Attribution automatique dès qu’une commande est terminée en cuisine.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveServerId('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border self-start sm:self-auto ${
                activeServerId === 'all'
                  ? 'bg-[#1F1830] text-white border-[#1F1830]'
                  : 'bg-[#FAF9FD] text-[#655B7A] border-[#EAE5F3] hover:border-[#7C5CBF]'
              }`}
            >
              Tous ({orders.filter((o) => o.status === 'finished').length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {servers.map((srv) => {
              const assignedCount = orders.filter(
                (o) => o.assignedServerId === srv.id && o.status === 'finished'
              ).length;
              const isSelected = activeServerId === srv.id;

              return (
                <div
                  key={srv.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 transition-all ${
                    isSelected
                      ? 'bg-[#F2EDFC] border-[#7C5CBF]'
                      : 'bg-[#FAF9FD] border-[#EAE5F3] hover:border-[#C8B8EE]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveServerId(isSelected ? 'all' : srv.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-10 h-10 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                        srv.available ? 'bg-[#7C5CBF] text-white' : 'bg-[#D5CFE0] text-[#5B5270]'
                      }`}
                    >
                      {srv.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#1F1830] truncate">{srv.name}</p>
                      <p className="text-[11px] text-[#655B7A] truncate">
                        {srv.zone} · <span className="tabular-nums font-bold">{assignedCount} à servir</span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleServerAvailability(srv.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer shrink-0 transition-colors ${
                      srv.available
                        ? 'bg-[#E8F7F4] text-[#0A7E68]'
                        : 'bg-[#FCEEF1] text-[#B63249]'
                    }`}
                  >
                    {srv.available ? 'Libre' : 'Occupé'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F0ECFA] rounded-xl w-fit">
          {[
            { id: 'ready', label: 'Prêtes à servir', icon: 'fa-solid fa-bell-concierge', count: readyOrders.length },
            { id: 'tables', label: 'Plan de tables', icon: 'fa-solid fa-chair', count: tables.length },
            { id: 'served', label: 'Historique', icon: 'fa-solid fa-clock-rotate-left', count: servedOrders.length },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-white text-[#7C5CBF] shadow-xs' : 'text-[#655B7A] hover:text-[#1F1830]'
              }`}
            >
              <i className={t.icon} aria-hidden="true" />
              <span>{t.label}</span>
              <span className="tabular-nums opacity-70">{t.count}</span>
            </button>
          ))}
        </div>

        {tab === 'ready' && (
          readyOrders.length === 0 ? (
            <div className="bg-white border border-[#EAE5F3] rounded-2xl py-20 text-center text-[#655B7A]">
              <i className="fa-solid fa-bell-concierge text-4xl mb-3 opacity-25 text-[#7C5CBF]" aria-hidden="true" />
              <p className="text-lg font-black text-[#1F1830]">Aucune commande prête</p>
              <p className="text-sm mt-1">
                Les commandes terminées en cuisine s’affichent ici dès qu’elles sont attribuées.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {readyOrders.map((order) => {
                const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.finished;
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#EAE5F3] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#7C5CBF] transition-colors"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-12 h-12 rounded-xl bg-[#7C5CBF] text-white font-black text-base flex items-center justify-center shrink-0 tabular-nums">
                            {order.tableId}
                          </span>
                          <div>
                            <h3 className="text-lg font-black text-[#1F1830] leading-tight">
                              {order.customerName}
                            </h3>
                            <p className="text-xs text-[#655B7A] mt-0.5 tabular-nums">
                              #{order.id} · {order.guestCount} pl. · {formatTimeAgo(order.finishedAt || order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${st.className}`}>
                          {st.short}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-[#FAF9FD] border border-[#EAE5F3] rounded-xl px-3 py-2">
                        <span className="text-xs font-bold text-[#655B7A] whitespace-nowrap">
                          <i className="fa-solid fa-user-tie text-[#7C5CBF] mr-1.5" aria-hidden="true" />
                          Serveur :
                        </span>
                        <select
                          value={order.assignedServerId || ''}
                          onChange={(e) => assignOrderServer(order.id, e.target.value)}
                          className="text-xs font-black text-[#1F1830] bg-transparent outline-none cursor-pointer"
                        >
                          {servers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.available ? 'Libre' : 'Occupé'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <ul className="space-y-2.5">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-3 text-sm">
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#EAE5F3] shrink-0">
                              <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            </div>
                            <span className="font-black text-[#7C5CBF] tabular-nums w-6">{item.quantity}x</span>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-[#1F1830] truncate">{item.name}</p>
                              <p className="text-[11px] text-[#655B7A]">
                                {item.ticketType === 'BOT' ? 'Bar' : 'Cuisine'}
                                {item.guestNumber ? ` · Convive ${item.guestNumber}` : ''}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {order.remarks && (
                        <div className="bg-[#FEF6E4] border border-[#F5DDA6] rounded-lg px-3 py-2 text-xs text-[#7A5100] font-bold">
                          <i className="fa-regular fa-note-sticky mr-1.5" aria-hidden="true" />
                          {order.remarks}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#EAE5F3] space-y-2.5">
                      <div className="flex items-center justify-between text-sm font-black">
                        <span className="text-[#655B7A]">Total</span>
                        <span className="text-[#7C5CBF] tabular-nums">{formatMoney(order.total, currency)}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptView(order)}
                          className="px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-[#1F1830] hover:bg-[#F2EDFC] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <i className="fa-solid fa-receipt" aria-hidden="true" />
                          Reçu
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'served')}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-[#0E9F84] hover:bg-[#0A7E68] text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <i className="fa-solid fa-circle-check" aria-hidden="true" />
                          Marquer servie
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'tables' && (
          <div className="bg-white border border-[#EAE5F3] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      selectedZone === z ? 'bg-[#1F1830] text-white' : 'bg-[#F4F1FA] text-[#655B7A]'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#655B7A]">Cliquez sur une table pour changer son statut</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {visibleTables.map((t) => {
                const style =
                  t.status === 'vacant'
                    ? 'bg-[#E8F7F4] border-[#C5EAE2] text-[#0A7E68]'
                    : t.status === 'occupied'
                      ? 'bg-[#F2EDFC] border-[#DFD2F8] text-[#5B3E9E]'
                      : t.status === 'reserved'
                        ? 'bg-[#FEF6E4] border-[#F5DDA6] text-[#9A6700]'
                        : 'bg-[#F4F2F7] border-[#E0DAE8] text-[#5A526B]';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => cycleTableStatus(t.id, t.status)}
                    className={`rounded-2xl border p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col items-center gap-1.5 ${style}`}
                  >
                    <span className="text-[10px] font-black uppercase">
                      {t.status === 'vacant'
                        ? 'Libre'
                        : t.status === 'occupied'
                          ? 'Occupée'
                          : t.status === 'reserved'
                            ? 'Réservée'
                            : 'Groupe'}
                    </span>
                    <i className="fa-solid fa-chair text-lg" aria-hidden="true" />
                    <span className="text-lg font-black tabular-nums">{t.id}</span>
                    <span className="text-[11px] opacity-80">{t.seats} pl. · {t.zone}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'served' && (
          <div className="bg-white border border-[#EAE5F3] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#FAF9FD] text-[#655B7A] text-xs border-b border-[#EAE5F3]">
                    <th className="py-3.5 px-5 font-bold">Commande</th>
                    <th className="py-3.5 px-4 font-bold">Table</th>
                    <th className="py-3.5 px-4 font-bold">Serveur</th>
                    <th className="py-3.5 px-4 font-bold">Articles</th>
                    <th className="py-3.5 px-4 font-bold text-right">Total</th>
                    <th className="py-3.5 px-5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EDFC]">
                  {servedOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FAF9FD]">
                      <td className="py-3.5 px-5 font-black text-[#1F1830] tabular-nums">#{ord.id}</td>
                      <td className="py-3.5 px-4 font-bold text-[#7C5CBF]">{ord.tableId}</td>
                      <td className="py-3.5 px-4 text-[#655B7A]">{ord.assignedServerName || '—'}</td>
                      <td className="py-3.5 px-4 text-[#655B7A] tabular-nums">
                        {ord.items.reduce((s, i) => s + i.quantity, 0)} articles
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-[#1F1830] tabular-nums whitespace-nowrap">
                        {formatMoney(ord.total, currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptView(ord)}
                          className="text-xs font-bold text-[#7C5CBF] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Voir le reçu
                        </button>
                      </td>
                    </tr>
                  ))}
                  {servedOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#655B7A]">
                        Aucune commande servie pour ce filtre.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {receiptView && (
        <ReceiptModal
          order={receiptView}
          onClose={() => setReceiptView(null)}
          title={`Facture · Table ${receiptView.tableId}`}
          actionLabel="Fermer"
        />
      )}
    </motion.div>
  );
}
