'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useStore, Order, RestaurantTable } from '@/store/useStore';
import {
  formatMoney,
  formatTimeAgo,
  getPaymentLabel,
  PAYMENT_PROVIDER_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import ReceiptModal from '@/components/ReceiptModal';
import ReservationModal from '@/components/ReservationModal';

export default function CashierInterface() {
  const {
    orders,
    tables,
    reservations,
    events,
    billingSettings,
    validateCashierPayment,
    updateTableStatus,
    addTable,
    updateTable,
    deleteTable,
    updateReservationStatus,
  } = useStore();

  const currency = billingSettings.currency || 'FCFA';

  const [tab, setTab] = useState<'transactions' | 'reservations' | 'tables' | 'journal'>('transactions');
  const [txFilter, setTxFilter] = useState<'awaiting_cashier' | 'paid' | 'all'>('awaiting_cashier');
  const [resSearch, setResSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState('Toutes');
  const [receiptView, setReceiptView] = useState<Order | null>(null);
  const [newResOpen, setNewResOpen] = useState(false);

  // Table add/edit state
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [tableForm, setTableForm] = useState({ id: '', label: '', zone: 'Salle principale', seats: '4' });

  const awaitingCount = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'awaiting_cashier').length,
    [orders]
  );

  const totalPaidAmount = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0),
    [orders]
  );

  const mobileMoneyTotal = useMemo(
    () =>
      orders
        .filter((o) => o.paymentProvider === 'orange_money' || o.paymentProvider === 'mtn_momo')
        .reduce((s, o) => s + o.total, 0),
    [orders]
  );

  const cardCashTotal = useMemo(
    () =>
      orders
        .filter((o) => o.paymentProvider === 'card' || o.paymentProvider === 'cash')
        .reduce((s, o) => s + o.total, 0),
    [orders]
  );

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return orders;
    return orders.filter((o) => o.paymentStatus === txFilter);
  }, [orders, txFilter]);

  const filteredReservations = useMemo(() => {
    const q = resSearch.trim().toLowerCase();
    if (!q) return reservations;
    return reservations.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.tableId.toLowerCase().includes(q)
    );
  }, [reservations, resSearch]);

  const zones = useMemo(
    () => ['Toutes', ...Array.from(new Set(tables.map((t) => t.zone)))],
    [tables]
  );

  const visibleTables = useMemo(
    () => (selectedZone === 'Toutes' ? tables : tables.filter((t) => t.zone === selectedZone)),
    [tables, selectedZone]
  );

  const openTableModal = (tbl?: RestaurantTable) => {
    if (tbl) {
      setEditingTable(tbl);
      setTableForm({
        id: tbl.id,
        label: tbl.label,
        zone: tbl.zone,
        seats: String(tbl.seats),
      });
    } else {
      setEditingTable(null);
      setTableForm({ id: `T${tables.length + 1}`, label: `Table ${tables.length + 1}`, zone: 'Salle principale', seats: '4' });
    }
    setTableModalOpen(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: RestaurantTable = {
      id: tableForm.id.trim().toUpperCase(),
      label: tableForm.label.trim() || `Table ${tableForm.id}`,
      zone: tableForm.zone.trim() || 'Salle principale',
      seats: Math.max(1, Math.min(8, parseInt(tableForm.seats, 10) || 4)),
      status: editingTable ? editingTable.status : 'vacant',
    };
    if (editingTable) updateTable(payload);
    else addTable(payload);
    setTableModalOpen(false);
  };

  const cycleStatus = (t: RestaurantTable) => {
    const order: RestaurantTable['status'][] = ['vacant', 'reserved', 'occupied', 'billing'];
    const idx = order.indexOf(t.status);
    updateTableStatus(t.id, order[(idx + 1) % order.length]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="h-full overflow-y-auto bg-[#F6F7FC]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4">
          {[
            { label: 'À valider en Caisse', value: awaitingCount, icon: 'fa-solid fa-hourglass-half', tone: 'bg-[#FEF6E4] text-[#9A6700]' },
            { label: 'Encaissé & Validé', value: formatMoney(totalPaidAmount, currency), icon: 'fa-solid fa-circle-check', tone: 'bg-[#E6F6F4] text-[#0F9B8E]' },
            { label: 'Orange / MTN MoMo', value: formatMoney(mobileMoneyTotal, currency), icon: 'fa-solid fa-mobile-screen', tone: 'bg-[#E8EAFF] text-[#2F32C7]' },
            { label: 'Carte & Espèces', value: formatMoney(cardCashTotal, currency), icon: 'fa-solid fa-cash-register', tone: 'bg-[#EEF0FF] text-[#474AF0]' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#E2E5F0] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5">
              <span className={`w-11 h-11 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#5A607F] truncate">{kpi.label}</p>
                <p className="text-lg sm:text-xl font-black text-[#14162B] tabular-nums truncate">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Workspace Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-auto overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1.5 p-1 bg-[#ECEEFF] rounded-xl w-max">
              {[
                { id: 'transactions', label: 'Transactions', icon: 'fa-solid fa-cash-register', count: awaitingCount },
                { id: 'reservations', label: 'Réservations', icon: 'fa-regular fa-calendar-check', count: reservations.filter((r) => r.status === 'confirmed').length },
                { id: 'tables', label: 'Tables', icon: 'fa-solid fa-chair', count: tables.length },
                { id: 'journal', label: 'Journal live', icon: 'fa-solid fa-wave-square', count: events.length },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`px-3.5 py-2 min-h-[42px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                    tab === t.id ? 'bg-white text-[#474AF0] shadow-xs' : 'text-[#5A607F] hover:text-[#14162B]'
                  }`}
                >
                  <i className={t.icon} aria-hidden="true" />
                  <span>{t.label}</span>
                  {t.count > 0 && <span className="tabular-nums opacity-75">({t.count})</span>}
                </button>
              ))}
            </div>
          </div>

          {tab === 'reservations' && (
            <button
              type="button"
              onClick={() => setNewResOpen(true)}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Nouvelle réservation
            </button>
          )}
          {tab === 'tables' && (
            <button
              type="button"
              onClick={() => openTableModal()}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Ajouter une table
            </button>
          )}
        </div>

        {/* TRANSACTIONS TAB */}
        {tab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'awaiting_cashier', label: `À valider (${awaitingCount})` },
                { id: 'paid', label: 'Validées' },
                { id: 'all', label: 'Toutes les commandes' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTxFilter(f.id as typeof txFilter)}
                  className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer border ${
                    txFilter === f.id
                      ? 'bg-[#14162B] text-white border-[#14162B]'
                      : 'bg-white text-[#5A607F] border-[#E2E5F0] hover:border-[#474AF0]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredTx.length === 0 ? (
              <div className="bg-white border border-[#E2E5F0] rounded-2xl py-16 text-center text-[#5A607F]">
                <i className="fa-solid fa-cash-register text-4xl mb-3 opacity-25 text-[#474AF0]" aria-hidden="true" />
                <p className="font-bold text-[#14162B]">Aucune transaction dans ce filtre</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTx.map((order) => {
                  const pMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.unpaid;
                  const opMeta = order.paymentProvider ? PAYMENT_PROVIDER_META[order.paymentProvider] : null;
                  return (
                    <div
                      key={order.id}
                      className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                        order.paymentStatus === 'awaiting_cashier'
                          ? 'border-[#D99B26] shadow-sm'
                          : 'border-[#E2E5F0]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-[#14162B] tabular-nums">#{order.id}</span>
                              <span className="px-2 py-0.5 rounded bg-[#EEF0FF] text-[#474AF0] text-xs font-bold">
                                Table {order.tableId}
                              </span>
                            </div>
                            <p className="text-xs text-[#5A607F] mt-0.5">
                              {order.customerName} · {formatTimeAgo(order.clientPaidAt || order.createdAt)}
                            </p>
                          </div>
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap ${pMeta.className}`}>
                            <i className={pMeta.icon} aria-hidden="true" />
                            {pMeta.label}
                          </span>
                        </div>

                        <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-xl p-3 space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5A607F]">Moyen</span>
                            <span className={`px-2 py-0.5 rounded font-bold ${opMeta ? opMeta.badgeClass : 'text-[#14162B]'}`}>
                              {getPaymentLabel(order.paymentMethod, order.paymentProvider)}
                            </span>
                          </div>
                          {order.paymentReference && (
                            <div className="flex justify-between">
                              <span className="text-[#5A607F]">Référence</span>
                              <span className="font-mono font-bold text-[#14162B]">{order.paymentReference}</span>
                            </div>
                          )}
                          {order.paymentPhone && (
                            <div className="flex justify-between">
                              <span className="text-[#5A607F]">Téléphone</span>
                              <span className="tabular-nums font-semibold text-[#14162B]">{order.paymentPhone}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-[#5A607F]">Serveur</span>
                            <span className="font-semibold text-[#14162B]">
                              {order.assignedServerName || 'Non assigné'}
                            </span>
                          </div>
                          {order.receiptPrintedAt && (
                            <div className="flex justify-between text-[#0F9B8E]">
                              <span>Ticket TPE</span>
                              <span className="font-bold">Imprimé</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-[#E2E5F0]">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-[#5A607F]">Montant TTC</span>
                          <span className="text-lg font-black text-[#474AF0] tabular-nums">
                            {formatMoney(order.total, currency)}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptView(order)}
                            className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#CFD2FB] text-[#14162B] hover:bg-[#EEF0FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <i className="fa-solid fa-print" aria-hidden="true" />
                            Facture
                          </button>
                          {order.paymentStatus !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => validateCashierPayment(order.id, 'Caisse principale')}
                              className="flex-1 min-h-[44px] py-2.5 px-3 rounded-xl bg-[#0F9B8E] hover:bg-[#0A7A70] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <i className="fa-solid fa-check-double" aria-hidden="true" />
                              Valider l’encaissement
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* RESERVATIONS TAB */}
        {tab === 'reservations' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E2E5F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-base font-black text-[#14162B]">
                Réservations & Accueil ({filteredReservations.length})
              </h3>
              <div className="relative w-full sm:w-72">
                <i className="fa-solid fa-magnifying-glass text-xs text-[#8F95B0] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Rechercher code TB-XXXX, nom..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F6F7FC] text-[#5A607F] text-xs border-b border-[#E2E5F0]">
                    <th className="py-3.5 px-5 font-bold">Code</th>
                    <th className="py-3.5 px-4 font-bold">Client</th>
                    <th className="py-3.5 px-4 font-bold">Date / Heure</th>
                    <th className="py-3.5 px-4 font-bold">Table</th>
                    <th className="py-3.5 px-4 font-bold">Statut</th>
                    <th className="py-3.5 px-5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0FF]">
                  {filteredReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F6F7FC]">
                      <td className="py-3.5 px-5 font-mono font-black text-[#474AF0]">{r.code}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#14162B]">{r.customerName}</p>
                        <p className="text-xs text-[#5A607F]">{r.customerPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[#5A607F] tabular-nums">
                        {r.date} à {r.time}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#14162B]">
                        {r.tableId} ({r.guestCount} pl.)
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            r.status === 'checked_in'
                              ? 'bg-[#E6F6F4] text-[#0A7A70]'
                              : r.status === 'confirmed'
                                ? 'bg-[#FEF6E4] text-[#9A6700]'
                                : r.status === 'cancelled'
                                  ? 'bg-[#FCEEF1] text-[#B63249]'
                                  : 'bg-[#ECEFF7] text-[#5A607F]'
                          }`}
                        >
                          {r.status === 'checked_in'
                            ? 'Installé'
                            : r.status === 'confirmed'
                              ? 'Confirmée'
                              : r.status === 'cancelled'
                                ? 'Annulée'
                                : 'Terminée'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                        {r.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => updateReservationStatus(r.id, 'checked_in')}
                            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#0F9B8E] text-white text-xs font-bold cursor-pointer hover:bg-[#0A7A70]"
                          >
                            Installer
                          </button>
                        )}
                        {r.status !== 'cancelled' && r.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => updateReservationStatus(r.id, 'cancelled')}
                            className="px-3 py-2 min-h-[40px] rounded-xl border border-[#E2E5F0] text-[#D1435B] text-xs font-bold cursor-pointer hover:bg-[#FCEEF1]"
                          >
                            Annuler
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABLES MANAGEMENT TAB */}
        {tab === 'tables' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                      selectedZone === z ? 'bg-[#14162B] text-white' : 'bg-[#F1F3FF] text-[#5A607F]'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#5A607F]">Cliquez sur le statut pour le modifier en direct</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {visibleTables.map((t) => {
                const badge =
                  t.status === 'vacant'
                    ? 'bg-[#E6F6F4] text-[#0A7A70]'
                    : t.status === 'occupied'
                      ? 'bg-[#EEF0FF] text-[#2B2EC0]'
                      : t.status === 'billing'
                        ? 'bg-[#E8EAFF] text-[#2F32C7]'
                        : t.status === 'reserved'
                          ? 'bg-[#FEF6E4] text-[#9A6700]'
                          : 'bg-[#ECEFF7] text-[#4E5470]';

                const statusLabel =
                  t.status === 'vacant'
                    ? 'Libre'
                    : t.status === 'occupied'
                      ? 'Occupée'
                      : t.status === 'billing'
                        ? 'À encaisser'
                        : t.status === 'reserved'
                          ? 'Réservée'
                          : 'Groupe';

                return (
                  <div
                    key={t.id}
                    className="border border-[#E2E5F0] rounded-2xl p-4 bg-[#F6F7FC] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-lg font-black text-[#14162B]">{t.label}</p>
                        <p className="text-xs text-[#5A607F]">
                          {t.zone} · {t.seats} places
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => cycleStatus(t)}
                        className={`px-3 py-1.5 min-h-[36px] rounded-xl text-[11px] font-black cursor-pointer ${badge}`}
                      >
                        {statusLabel}
                      </button>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-[#E2E5F0]">
                      <button
                        type="button"
                        onClick={() => openTableModal(t)}
                        className="flex-1 min-h-[40px] py-2 rounded-xl bg-white border border-[#E2E5F0] text-xs font-bold text-[#474AF0] hover:bg-[#EEF0FF] cursor-pointer"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTable(t.id)}
                        className="px-3.5 min-h-[40px] py-2 rounded-xl bg-white border border-[#E2E5F0] text-xs font-bold text-[#D1435B] hover:bg-[#FCEEF1] cursor-pointer"
                        aria-label={`Supprimer ${t.label}`}
                      >
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LIVE SHARED COMMUNICATION JOURNAL */}
        {tab === 'journal' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-3">
            <h3 className="text-base font-black text-[#14162B] mb-2">
              Flux partagé temps réel (Caisse · Serveurs · Cuisine · Réservations)
            </h3>
            {events.length === 0 ? (
              <p className="text-sm text-[#5A607F] py-8 text-center">Aucun événement enregistré.</p>
            ) : (
              <div className="divide-y divide-[#EEF0FF]">
                {events.map((ev) => {
                  const evtStyle =
                    ev.type === 'payment_client'
                      ? { icon: 'fa-solid fa-mobile-screen', box: 'text-[#474AF0] bg-[#E8EAFF]' }
                      : ev.type === 'payment_validated'
                        ? { icon: 'fa-solid fa-circle-check', box: 'text-[#0F9B8E] bg-[#E6F6F4]' }
                        : ev.type === 'reservation' || ev.type === 'checkin'
                          ? { icon: 'fa-regular fa-calendar-check', box: 'text-[#474AF0] bg-[#EEF0FF]' }
                          : ev.type === 'print'
                            ? { icon: 'fa-solid fa-print', box: 'text-[#14162B] bg-[#ECEFF7]' }
                            : { icon: 'fa-solid fa-fire-burner', box: 'text-[#9A6700] bg-[#FEF6E4]' };

                  return (
                    <div key={ev.id} className="py-3.5 flex items-start gap-3.5">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${evtStyle.box}`}>
                        <i className={`${evtStyle.icon} text-sm`} aria-hidden="true" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#14162B]">{ev.title}</p>
                          <span className="text-[11px] text-[#5A607F] whitespace-nowrap tabular-nums">
                            {formatTimeAgo(ev.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#5A607F] mt-0.5 leading-relaxed">{ev.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {receiptView && (
        <ReceiptModal
          order={receiptView}
          onClose={() => setReceiptView(null)}
          title={`Facture #${receiptView.id}`}
          printedBy="Caisse principale"
          actionLabel="Fermer"
        />
      )}

      {newResOpen && <ReservationModal onClose={() => setNewResOpen(false)} />}

      {tableModalOpen && (
        <div
          onClick={() => setTableModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#14162B]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm border border-[#CFD2FB] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-5 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
              <h4 className="font-bold text-[#14162B]">{editingTable ? 'Modifier la table' : 'Nouvelle table'}</h4>
              <button type="button" onClick={() => setTableModalOpen(false)} className="w-8 h-8 rounded-lg hover:bg-[#EEF0FF] flex items-center justify-center cursor-pointer">
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveTable} className="p-5 space-y-3.5 overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Code (ex : T13)</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingTable)}
                  value={tableForm.id}
                  onChange={(e) => setTableForm({ ...tableForm, id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0] disabled:bg-[#F1F3FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Nom affiché</label>
                <input
                  type="text"
                  required
                  value={tableForm.label}
                  onChange={(e) => setTableForm({ ...tableForm, label: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Zone</label>
                  <input
                    type="text"
                    required
                    value={tableForm.zone}
                    onChange={(e) => setTableForm({ ...tableForm, zone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Places (1-8)</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    required
                    value={tableForm.seats}
                    onChange={(e) => setTableForm({ ...tableForm, seats: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setTableModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-bold cursor-pointer">
                  Annuler
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#474AF0] text-white text-sm font-bold cursor-pointer">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
