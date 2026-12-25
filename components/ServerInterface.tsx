'use client';

import { useMemo, useState } from 'react';
import { useStore, Order } from '@/store/useStore';
import { formatFCFA, formatTimeAgo, ORDER_STATUS_META } from '@/lib/format';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';

export default function ServerInterface() {
  const {
    orders,
    tables,
    servers,
    activeServerId,
    setActiveServerId,
    updateOrderStatus,
    assignOrderServer,
    toggleServerAvailability,
    updateTableStatus,
  } = useStore();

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
          : current === 'occupied'
            ? 'vacant'
            : 'vacant';
    updateTableStatus(id, next);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F7F8F7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Prêtes à servir', value: readyOrders.length, icon: 'fa-solid fa-bell-concierge', tone: 'bg-[#EBF5F2] text-[#007A5E]' },
            { label: 'En cuisine', value: inKitchenCount, icon: 'fa-solid fa-fire-burner', tone: 'bg-[#FCEEEF] text-[#CE1126]' },
            { label: 'Serveurs libres', value: `${servers.filter((s) => s.available).length}/${servers.length}`, icon: 'fa-solid fa-user-check', tone: 'bg-[#FEF8DC] text-[#805F00]' },
            { label: 'Servies aujourd’hui', value: orders.filter((o) => o.status === 'served').length, icon: 'fa-solid fa-circle-check', tone: 'bg-[#EEF1EF] text-[#142019]' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#E4E9E6] rounded-2xl p-4 sm:p-5 flex items-center gap-4">
              <span className={`w-11 h-11 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#5A6860] truncate">{kpi.label}</p>
                <p className="text-2xl font-black text-[#142019] tabular-nums">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Team Availability & Filter Bar */}
        <div className="bg-white border border-[#E4E9E6] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#142019]">Équipe en salle & filtrage</h2>
              <p className="text-xs text-[#5A6860]">
                Les commandes terminées en cuisine sont attribuées automatiquement au serveur libre le moins chargé.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveServerId('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer border self-start sm:self-auto ${
                activeServerId === 'all'
                  ? 'bg-[#142019] text-white border-[#142019]'
                  : 'bg-[#F7F8F7] text-[#4A5750] border-[#E4E9E6] hover:border-[#007A5E]'
              }`}
            >
              Tous les serveurs ({orders.filter((o) => o.status === 'finished').length})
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
                      ? 'bg-[#EBF5F2] border-[#007A5E]'
                      : 'bg-[#F7F8F7] border-[#E4E9E6] hover:border-[#B6DDD2]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveServerId(isSelected ? 'all' : srv.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-10 h-10 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                        srv.available ? 'bg-[#007A5E] text-white' : 'bg-[#CBD4CE] text-[#3F4D45]'
                      }`}
                    >
                      {srv.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#142019] truncate">{srv.name}</p>
                      <p className="text-[11px] text-[#5A6860] truncate">
                        {srv.zone} · <span className="tabular-nums font-bold">{assignedCount} à servir</span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleServerAvailability(srv.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer shrink-0 transition-colors ${
                      srv.available
                        ? 'bg-[#007A5E]/15 text-[#00614B] hover:bg-[#CE1126]/15 hover:text-[#A50D1E]'
                        : 'bg-[#FCEEEF] text-[#A50D1E] hover:bg-[#EBF5F2] hover:text-[#00614B]'
                    }`}
                    title="Cliquer pour changer la disponibilité"
                  >
                    {srv.available ? 'Libre' : 'Occupé'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1 bg-[#EBF0ED] rounded-xl w-fit">
          {[
            { id: 'ready', label: 'Prêtes à servir', icon: 'fa-solid fa-bell-concierge', count: readyOrders.length },
            { id: 'tables', label: 'Plan de tables', icon: 'fa-solid fa-chair', count: tables.length },
            { id: 'served', label: 'Historique servies', icon: 'fa-solid fa-clock-rotate-left', count: servedOrders.length },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-white text-[#007A5E] shadow-xs' : 'text-[#4A5750] hover:text-[#142019]'
              }`}
            >
              <i className={t.icon} aria-hidden="true" />
              <span>{t.label}</span>
              <span className="tabular-nums opacity-70">{t.count}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: READY ORDERS */}
        {tab === 'ready' && (
          readyOrders.length === 0 ? (
            <div className="bg-white border border-[#E4E9E6] rounded-2xl py-20 text-center text-[#5A6860]">
              <i className="fa-solid fa-bell-concierge text-4xl mb-3 opacity-25" aria-hidden="true" />
              <p className="text-lg font-black text-[#142019]">Aucune commande en attente de service</p>
              <p className="text-sm mt-1">
                Dès qu’une commande est marquée « Terminée » en cuisine, elle apparaît ici attribuée à un serveur libre.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {readyOrders.map((order) => {
                const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.finished;
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E4E9E6] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#007A5E] transition-colors"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-12 h-12 rounded-xl bg-[#007A5E] text-white font-black text-base flex items-center justify-center shrink-0 tabular-nums">
                            {order.tableId}
                          </span>
                          <div>
                            <h3 className="text-lg font-black text-[#142019] leading-tight">
                              {order.customerName}
                            </h3>
                            <p className="text-xs text-[#5A6860] mt-0.5 tabular-nums">
                              #{order.id} · {order.guestCount} pers. · {formatTimeAgo(order.finishedAt || order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${st.className}`}>
                          {st.short}
                        </span>
                      </div>

                      {/* Assigned Server Selector */}
                      <div className="flex items-center justify-between gap-2 bg-[#F7F8F7] border border-[#E4E9E6] rounded-xl px-3 py-2">
                        <span className="text-xs font-bold text-[#5A6860] whitespace-nowrap">
                          <i className="fa-solid fa-user-tie text-[#007A5E] mr-1.5" aria-hidden="true" />
                          Serveur :
                        </span>
                        <select
                          value={order.assignedServerId || ''}
                          onChange={(e) => assignOrderServer(order.id, e.target.value)}
                          className="text-xs font-black text-[#142019] bg-transparent outline-none cursor-pointer"
                        >
                          {servers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.available ? 'Libre' : 'Occupé'})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Items list */}
                      <ul className="space-y-2.5">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-3 text-sm">
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#E4E9E6] shrink-0">
                              <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            </div>
                            <span className="font-black text-[#007A5E] tabular-nums w-6">{item.quantity}x</span>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-[#142019] truncate">{item.name}</p>
                              <p className="text-[11px] text-[#5A6860]">
                                {item.ticketType === 'BOT' ? 'Bar' : 'Cuisine'}
                                {item.guestNumber ? ` · Convive ${item.guestNumber}` : ''}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {order.remarks && (
                        <div className="bg-[#FEF8DC]/70 border border-[#FCD116]/60 rounded-lg px-3 py-2 text-xs text-[#6B5000] font-bold">
                          <i className="fa-regular fa-note-sticky mr-1.5" aria-hidden="true" />
                          {order.remarks}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#E4E9E6] space-y-2.5">
                      <div className="flex items-center justify-between text-sm font-black">
                        <span className="text-[#5A6860]">Total commande</span>
                        <span className="text-[#CE1126] tabular-nums">{formatFCFA(order.total)}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptView(order)}
                          className="px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-[#142019] hover:bg-[#F2F4F2] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <i className="fa-solid fa-receipt" aria-hidden="true" />
                          Reçu
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'served')}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <i className="fa-solid fa-circle-check" aria-hidden="true" />
                          Marquer comme servie
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* TAB 2: TABLE FLOOR PLAN (inspired by screenshot 2) */}
        {tab === 'tables' && (
          <div className="bg-white border border-[#E4E9E6] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      selectedZone === z ? 'bg-[#142019] text-white' : 'bg-[#F2F4F2] text-[#5A6860]'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#5A6860]">Cliquez sur une table pour changer son statut</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {visibleTables.map((t) => {
                const tableStyle =
                  t.status === 'vacant'
                    ? 'bg-[#EBF5F2] border-[#B6DDD2] text-[#00614B]'
                    : t.status === 'occupied'
                      ? 'bg-[#FCEEEF] border-[#F0C1C7] text-[#A50D1E]'
                      : t.status === 'reserved'
                        ? 'bg-[#FEF8DC] border-[#F2E090] text-[#805F00]'
                        : 'bg-[#EEF1EF] border-[#D4DCD7] text-[#3F4D45]';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => cycleTableStatus(t.id, t.status)}
                    className={`rounded-xl border p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col items-center gap-1.5 ${tableStyle}`}
                  >
                    <span className="text-[10px] font-black uppercase">
                      {t.status === 'vacant'
                        ? 'Libre'
                        : t.status === 'occupied'
                          ? 'Occupée'
                          : t.status === 'reserved'
                            ? 'Réservée'
                            : 'Fusionnée'}
                    </span>
                    <i className="fa-solid fa-chair text-xl" aria-hidden="true" />
                    <span className="text-lg font-black tabular-nums">{t.id}</span>
                    <span className="text-[11px] opacity-80">{t.seats} pl. · {t.zone}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SERVED HISTORY */}
        {tab === 'served' && (
          <div className="bg-white border border-[#E4E9E6] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F8F7] text-[#5A6860] text-xs border-b border-[#E4E9E6]">
                    <th className="py-3.5 px-5 font-bold">Commande</th>
                    <th className="py-3.5 px-4 font-bold">Table</th>
                    <th className="py-3.5 px-4 font-bold">Serveur</th>
                    <th className="py-3.5 px-4 font-bold">Articles</th>
                    <th className="py-3.5 px-4 font-bold text-right">Montant</th>
                    <th className="py-3.5 px-5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EF]">
                  {servedOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FAFBFB]">
                      <td className="py-3.5 px-5 font-black text-[#142019] tabular-nums">#{ord.id}</td>
                      <td className="py-3.5 px-4 font-bold text-[#007A5E]">{ord.tableId}</td>
                      <td className="py-3.5 px-4 text-[#4A5750]">{ord.assignedServerName || 'Non assigné'}</td>
                      <td className="py-3.5 px-4 text-[#5A6860] tabular-nums">
                        {ord.items.reduce((s, i) => s + i.quantity, 0)} articles
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-[#142019] tabular-nums whitespace-nowrap">
                        {formatFCFA(ord.total)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptView(ord)}
                          className="text-xs font-bold text-[#007A5E] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Voir le reçu
                        </button>
                      </td>
                    </tr>
                  ))}
                  {servedOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#5A6860]">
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
          title={`Reçu · Table ${receiptView.tableId}`}
          actionLabel="Fermer"
        />
      )}
    </div>
  );
}
