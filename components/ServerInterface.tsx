'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { useStore, Order } from '@/store/useStore';
import {
  formatMoney,
  formatTimeAgo,
  getPaymentLabel,
  ORDER_STATUS_META,
  PAYMENT_PROVIDER_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';

const ServerFloor3DViewer = dynamic(() => import('@/components/ServerFloor3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] rounded-2xl bg-[#FBF1E8] border border-[#F0D5BC] flex flex-col items-center justify-center gap-2 text-[#CA6E20]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-[#6B5B50]">Chargement de la salle 3D...</span>
    </div>
  ),
});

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

  const [tab, setTab] = useState<'ready' | 'tables' | 'floor3d' | 'served'>('ready');
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [receiptView, setReceiptView] = useState<Order | null>(null);

  const floorStaff = useMemo(
    () => servers.filter((s) => !s.roleKey || s.roleKey === 'server'),
    [servers]
  );

  const readyOrders = useMemo(() => {
    const list = orders.filter((o) => o.status === 'finished' || o.paymentStatus === 'awaiting_cashier');
    if (activeServerId === 'all') return list;
    return list.filter((o) => o.assignedServerId === activeServerId);
  }, [orders, activeServerId]);

  const paymentAlertCount = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'awaiting_cashier').length,
    [orders]
  );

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
            ? 'billing'
            : 'vacant';
    updateTableStatus(id, next);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto bg-[#FBF9F6]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Live Payment Sync Alert Banner */}
        {paymentAlertCount > 0 && (
          <div className="bg-[#FFF6EB] border border-[#F5CCA0] rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-sm text-[#9A4E00]">
              <span className="w-9 h-9 rounded-xl bg-[#FF6A00] text-white inline-flex items-center justify-center shrink-0">
                <i className="fa-solid fa-print" aria-hidden="true" />
              </span>
              <p className="font-bold">
                {paymentAlertCount} paiement{paymentAlertCount > 1 ? 's' : ''} client reçu{paymentAlertCount > 1 ? 's' : ''} : tickets prêts à imprimer sur TPE et transmis à la Caisse.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('ready')}
              className="text-xs font-black text-[#C24F00] hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              Voir les factures →
            </button>
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4">
          {[
            { label: 'Prêtes / Paiements', value: readyOrders.length, icon: 'fa-solid fa-bell-concierge', tone: 'bg-[#E8F1F4] text-[#1E4E5F]' },
            { label: 'En cuisine', value: inKitchenCount, icon: 'fa-solid fa-fire-burner', tone: 'bg-[#FBF1E8] text-[#CA6E20]' },
            { label: 'Serveurs libres', value: `${floorStaff.filter((s) => s.available).length}/${floorStaff.length}`, icon: 'fa-solid fa-user-check', tone: 'bg-[#FEF6E4] text-[#9A6700]' },
            { label: 'Servies', value: orders.filter((o) => o.status === 'served').length, icon: 'fa-solid fa-circle-check', tone: 'bg-[#F4EFE9] text-[#231A14]' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#EDE6DE] rounded-2xl p-4 sm:p-5 flex items-center gap-4">
              <span className={`w-11 h-11 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#6B5B50] truncate">{kpi.label}</p>
                <p className="text-2xl font-black text-[#231A14] tabular-nums">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Team Availability Bar */}
        <div className="bg-white border border-[#EDE6DE] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#231A14]">Équipe en salle</h2>
              <p className="text-xs text-[#6B5B50]">
                Attribution automatique dès qu’un plat est prêt ou qu’un paiement client est confirmé.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveServerId('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border self-start sm:self-auto ${
                activeServerId === 'all'
                  ? 'bg-[#231A14] text-white border-[#231A14]'
                  : 'bg-[#FBF9F6] text-[#6B5B50] border-[#EDE6DE] hover:border-[#CA6E20]'
              }`}
            >
              Tous ({orders.filter((o) => o.status === 'finished' || o.paymentStatus === 'awaiting_cashier').length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {floorStaff.map((srv) => {
              const assignedCount = orders.filter(
                (o) => o.assignedServerId === srv.id && (o.status === 'finished' || o.paymentStatus === 'awaiting_cashier')
              ).length;
              const isSelected = activeServerId === srv.id;

              return (
                <div
                  key={srv.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 transition-all ${
                    isSelected
                      ? 'bg-[#FBF1E8] border-[#CA6E20]'
                      : 'bg-[#FBF9F6] border-[#EDE6DE] hover:border-[#E8B98E]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveServerId(isSelected ? 'all' : srv.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-10 h-10 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                        srv.available ? 'bg-[#CA6E20] text-white' : 'bg-[#DBD0C5] text-[#615247]'
                      }`}
                    >
                      {srv.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#231A14] truncate">{srv.name}</p>
                      <p className="text-[11px] text-[#6B5B50] truncate">
                        {srv.zone} · <span className="tabular-nums font-bold">{assignedCount} tâche{assignedCount > 1 ? 's' : ''}</span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleServerAvailability(srv.id)}
                    className={`px-3 py-2 min-h-[38px] rounded-xl text-[11px] font-black cursor-pointer shrink-0 transition-colors ${
                      srv.available
                        ? 'bg-[#E8F1F4] text-[#153A47]'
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
        <div className="w-full overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 p-1 bg-[#F9EEE3] rounded-xl w-max min-w-full sm:min-w-0 sm:w-fit">
            {[
              { id: 'ready', label: 'À servir / Facturer', icon: 'fa-solid fa-bell-concierge', count: readyOrders.length },
              { id: 'tables', label: 'Plan de tables', icon: 'fa-solid fa-chair', count: tables.length },
              { id: 'floor3d', label: 'Salle 3D', icon: 'fa-solid fa-cube', count: floorStaff.length },
              { id: 'served', label: 'Historique', icon: 'fa-solid fa-clock-rotate-left', count: servedOrders.length },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2.5 min-h-[42px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-white text-[#CA6E20] shadow-xs' : 'text-[#6B5B50] hover:text-[#231A14]'
                }`}
              >
                <i className={t.icon} aria-hidden="true" />
                <span>{t.label}</span>
                <span className="tabular-nums opacity-70">{t.count}</span>
              </button>
            ))}
          </div>
        </div>

        {tab === 'ready' && (
          readyOrders.length === 0 ? (
            <div className="bg-white border border-[#EDE6DE] rounded-2xl py-20 text-center text-[#6B5B50]">
              <i className="fa-solid fa-bell-concierge text-4xl mb-3 opacity-25 text-[#CA6E20]" aria-hidden="true" />
              <p className="text-lg font-black text-[#231A14]">Aucune commande prête</p>
              <p className="text-sm mt-1">
                Les commandes terminées en cuisine et paiements clients s’affichent ici en temps réel.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {readyOrders.map((order) => {
                const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.finished;
                const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.unpaid;
                const opMeta = order.paymentProvider ? PAYMENT_PROVIDER_META[order.paymentProvider] : null;
                return (
                  <div
                    key={order.id}
                    className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                      order.paymentStatus === 'awaiting_cashier'
                        ? 'border-[#FF9A4D] shadow-sm'
                        : 'border-[#EDE6DE] hover:border-[#CA6E20]'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-12 h-12 rounded-xl bg-[#CA6E20] text-white font-black text-base flex items-center justify-center shrink-0 tabular-nums">
                            {order.tableId}
                          </span>
                          <div>
                            <h3 className="text-base font-black text-[#231A14] leading-tight">
                              {order.customerName}
                            </h3>
                            <p className="text-xs text-[#6B5B50] mt-0.5 tabular-nums">
                              #{order.id} · {order.guestCount} pl. · {formatTimeAgo(order.finishedAt || order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black whitespace-nowrap ${st.className}`}>
                          {st.short}
                        </span>
                      </div>

                      {/* Synchronized Payment Status Strip */}
                      <div className="bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${opMeta ? opMeta.badgeClass : 'text-[#231A14]'}`}>
                            {getPaymentLabel(order.paymentMethod, order.paymentProvider)}
                          </span>
                          {order.paymentReference && (
                            <p className="font-mono text-[10px] text-[#6B5B50] mt-1 truncate">
                              Réf : {order.paymentReference}
                            </p>
                          )}
                        </div>
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap ${payMeta.className}`}>
                          {payMeta.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl px-3 py-2">
                        <span className="text-xs font-bold text-[#6B5B50] whitespace-nowrap">
                          <i className="fa-solid fa-user-tie text-[#CA6E20] mr-1.5" aria-hidden="true" />
                          Serveur :
                        </span>
                        <select
                          value={order.assignedServerId || ''}
                          onChange={(e) => assignOrderServer(order.id, e.target.value)}
                          className="text-xs font-black text-[#231A14] bg-transparent outline-none cursor-pointer"
                        >
                          {floorStaff.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.available ? 'Libre' : 'Occupé'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <ul className="space-y-2">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-2.5 text-sm">
                            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#EDE6DE] shrink-0">
                              <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            </div>
                            <span className="font-black text-[#CA6E20] tabular-nums w-6">{item.quantity}x</span>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-[#231A14] truncate text-xs sm:text-sm">{item.name}</p>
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

                    <div className="pt-3 border-t border-[#EDE6DE] space-y-2.5">
                      <div className="flex items-center justify-between text-sm font-black">
                        <span className="text-[#6B5B50]">
                          Total {order.receiptPrintedAt ? '· Imprimé' : ''}
                        </span>
                        <span className="text-[#CA6E20] tabular-nums">{formatMoney(order.total, currency)}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptView(order)}
                          className="px-4 py-2.5 min-h-[46px] rounded-xl bg-[#231A14] text-white hover:bg-[#403024] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <i className="fa-solid fa-print" aria-hidden="true" />
                          Ticket TPE
                        </button>
                        {order.status !== 'served' && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, 'served')}
                            className="flex-1 min-h-[46px] py-2.5 px-3 rounded-xl bg-[#1E4E5F] hover:bg-[#153A47] text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <i className="fa-solid fa-circle-check" aria-hidden="true" />
                            Servie
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'tables' && (
          <div className="bg-white border border-[#EDE6DE] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                      selectedZone === z ? 'bg-[#231A14] text-white' : 'bg-[#FBF3EC] text-[#6B5B50]'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#6B5B50]">Cliquez sur une table pour changer son statut</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3.5 md:gap-4">
              {visibleTables.map((t) => {
                const style =
                  t.status === 'vacant'
                    ? 'bg-[#E8F1F4] border-[#C1DAE2] text-[#153A47]'
                    : t.status === 'occupied'
                      ? 'bg-[#FBF1E8] border-[#ECCFB2] text-[#964D12]'
                      : t.status === 'billing'
                        ? 'bg-[#FFF0E6] border-[#F8CCA8] text-[#C24F00]'
                        : t.status === 'reserved'
                          ? 'bg-[#FEF6E4] border-[#F5DDA6] text-[#9A6700]'
                          : 'bg-[#F6F1EC] border-[#E5DBD1] text-[#5F5046]';

                return (
                  <div
                    key={t.id}
                    onClick={() => cycleTableStatus(t.id, t.status)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        cycleTableStatus(t.id, t.status);
                      }
                    }}
                    className={`rounded-2xl border p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col items-center gap-1.5 ${style}`}
                  >
                    <span className="text-[10px] font-black uppercase">
                      {t.status === 'vacant'
                        ? 'Libre'
                        : t.status === 'occupied'
                          ? 'Occupée'
                          : t.status === 'billing'
                            ? 'À encaisser'
                            : t.status === 'reserved'
                              ? 'Réservée'
                              : 'Groupe'}
                    </span>
                    <i className="fa-solid fa-chair text-lg" aria-hidden="true" />
                    <span className="text-lg font-black tabular-nums">{t.id}</span>
                    <span className="text-[11px] opacity-80">{t.seats} pl. · {t.zone}</span>
                    {t.status !== 'vacant' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateTableStatus(t.id, 'vacant');
                        }}
                        className="mt-1 px-3 py-1.5 min-h-[38px] rounded-xl bg-white/90 hover:bg-white text-[#1E4E5F] border border-[#C1DAE2] text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <i className="fa-solid fa-unlock text-[10px]" aria-hidden="true" />
                        <span>Libérer</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'floor3d' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#EDE6DE] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-[#231A14]">Salle & serveurs en 3D</h3>
                <p className="text-xs text-[#6B5B50]">
                  Visualisez en direct le statut des tables et l’équipe de salle (avec plateau orange pour les serveurs ayant des plats prêts).
                </p>
              </div>
              <span className="text-xs font-bold text-[#CA6E20] bg-[#FBF1E8] px-3 py-1.5 rounded-lg self-start sm:self-auto">
                Glisser pour pivoter · Molette pour zoomer
              </span>
            </div>
            <ServerFloor3DViewer tables={tables} servers={servers} orders={orders} heightClass="h-[420px] md:h-[500px]" />
          </div>
        )}

        {tab === 'served' && (
          <div className="bg-white border border-[#EDE6DE] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#FBF9F6] text-[#6B5B50] text-xs border-b border-[#EDE6DE]">
                    <th className="py-3.5 px-5 font-bold">Commande</th>
                    <th className="py-3.5 px-4 font-bold">Table</th>
                    <th className="py-3.5 px-4 font-bold">Paiement</th>
                    <th className="py-3.5 px-4 font-bold">Serveur</th>
                    <th className="py-3.5 px-4 font-bold text-right">Total</th>
                    <th className="py-3.5 px-5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FBF1E8]">
                  {servedOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FBF9F6]">
                      <td className="py-3.5 px-5 font-black text-[#231A14] tabular-nums">#{ord.id}</td>
                      <td className="py-3.5 px-4 font-bold text-[#CA6E20]">{ord.tableId}</td>
                      <td className="py-3.5 px-4 text-xs text-[#6B5B50]">
                        {getPaymentLabel(ord.paymentMethod, ord.paymentProvider)}
                      </td>
                      <td className="py-3.5 px-4 text-[#6B5B50]">{ord.assignedServerName || '-'}</td>
                      <td className="py-3.5 px-4 text-right font-black text-[#231A14] tabular-nums whitespace-nowrap">
                        {formatMoney(ord.total, currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptView(ord)}
                          className="text-xs font-bold text-[#CA6E20] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Facture / TPE
                        </button>
                      </td>
                    </tr>
                  ))}
                  {servedOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#6B5B50]">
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
          title={`Ticket TPE · Table ${receiptView.tableId}`}
          printedBy={receiptView.assignedServerName || 'Serveur'}
          actionLabel="Fermer"
        />
      )}
    </motion.div>
  );
}
