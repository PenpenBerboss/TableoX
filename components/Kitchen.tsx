'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/store/useStore';
import { formatTimeAgo, formatClock } from '@/lib/format';

export default function Kitchen() {
  const { orders, servers, updateOrderStatus, assignOrderServer } = useStore();
  const [ticketFilter, setTicketFilter] = useState<'ALL' | 'KOT' | 'BOT'>('ALL');
  const [preferredServers, setPreferredServers] = useState<Record<string, string>>({});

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

  return (
    <div className="h-full overflow-hidden flex flex-col bg-[#121915] text-white">
      {/* KDS Top Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-white/10 bg-[#18221D] flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="w-10 h-10 rounded-xl bg-[#CE1126] text-white inline-flex items-center justify-center shrink-0">
            <i className="fa-solid fa-fire-burner text-lg" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-black leading-tight">Poste Cuisine & Bar (KDS)</h2>
            <p className="text-xs text-white/65 tabular-nums">
              {activeOrders.length} en cours · {finishedOrders.length} prêtes · {freeServers.length} serveurs libres
            </p>
          </div>
        </div>

        {/* KOT / BOT Filter Segmented Control (inspired by screenshot 2) */}
        <div className="flex items-center gap-1 p-1 bg-white/10 rounded-lg self-start md:self-auto">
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
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                ticketFilter === f.id
                  ? 'bg-[#FCD116] text-[#142019]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <i className={f.icon} aria-hidden="true" />
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Area */}
      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* Active Orders Board */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeOrders.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-white/45 text-center">
              <i className="fa-solid fa-circle-check text-5xl mb-3 text-[#007A5E]" aria-hidden="true" />
              <p className="text-lg font-black text-white">Tout est à jour en cuisine</p>
              <p className="text-sm mt-1">Les nouvelles commandes des tablettes apparaîtront ici instantanément.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {activeOrders.map((order) => {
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
                        ? 'bg-[#261A17] border-[#CE1126]/60'
                        : 'bg-[#1B2620] border-white/10'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-[#007A5E] text-white text-sm font-black tabular-nums">
                              {order.tableId}
                            </span>
                            <span className="text-xs font-bold text-white/70 tabular-nums">
                              #{order.id}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-white mt-2">{order.customerName}</p>
                          <p className="text-[11px] text-white/60 tabular-nums mt-0.5">
                            {order.guestCount} {order.guestCount > 1 ? 'personnes' : 'personne'} · {formatClock(order.createdAt)} · {formatTimeAgo(order.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${
                            isPreparing
                              ? 'bg-[#CE1126] text-white'
                              : 'bg-[#FCD116] text-[#142019]'
                          }`}
                        >
                          {isPreparing ? 'En prépa' : 'En attente'}
                        </span>
                      </div>

                      {order.remarks && (
                        <div className="bg-[#FCD116]/15 border border-[#FCD116]/40 text-[#FCD116] rounded-xl px-3 py-2 text-xs font-bold">
                          <i className="fa-solid fa-triangle-exclamation mr-1.5" aria-hidden="true" />
                          {order.remarks}
                        </div>
                      )}

                      <ul className="space-y-2.5 bg-black/25 rounded-xl p-3.5">
                        {visibleItems.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span className="min-w-[28px] h-7 rounded-lg bg-white/15 text-[#FCD116] font-black text-sm flex items-center justify-center tabular-nums">
                              {item.quantity}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-white leading-tight">
                                  {item.name}
                                </span>
                                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-white/10 text-white/75 shrink-0">
                                  {item.ticketType === 'BOT' ? 'BOT' : 'KOT'}
                                </span>
                              </div>
                              {item.guestNumber && (
                                <span className="text-[11px] text-white/55">Convive {item.guestNumber}</span>
                              )}
                              {item.selectedOptions && item.selectedOptions.length > 0 && (
                                <div className="text-[11px] text-[#FCD116] font-bold mt-0.5">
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
                          className="w-full px-3 py-2 rounded-lg bg-black/35 border border-white/15 text-xs font-bold text-white outline-none focus:border-[#FCD116]"
                        >
                          <option value="" className="text-black">
                            Attribution auto (serveur libre le moins chargé)
                          </option>
                          {servers.map((s) => (
                            <option key={s.id} value={s.id} className="text-black">
                              Attribuer à {s.name} ({s.available ? 'Libre' : 'Occupé'})
                            </option>
                          ))}
                        </select>
                      )}

                      {order.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                          className="w-full py-3 rounded-xl bg-[#FCD116] hover:bg-[#e5be12] text-[#142019] font-black text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <i className="fa-solid fa-play text-xs" aria-hidden="true" />
                          Commencer la préparation
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatus(order.id, 'finished', preferredServers[order.id] || undefined)
                          }
                          className="w-full py-3 rounded-xl bg-[#007A5E] hover:bg-[#009472] text-white font-black text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <i className="fa-solid fa-circle-check" aria-hidden="true" />
                          Terminer & attribuer au serveur
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Ready for Pickup by Servers */}
        <aside className="lg:w-80 xl:w-96 bg-[#18221D] border-t lg:border-t-0 lg:border-l border-white/10 p-4 sm:p-5 flex flex-col shrink-0 max-h-[38vh] lg:max-h-none">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-[#FCD116] inline-flex items-center gap-2">
              <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
              Prêtes à récupérer
            </h3>
            <span className="text-xs font-black bg-[#007A5E] text-white px-2.5 py-0.5 rounded-full tabular-nums">
              {finishedOrders.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {finishedOrders.length === 0 ? (
              <p className="text-xs text-white/45 text-center py-8">
                Aucune commande en attente d’enlèvement.
              </p>
            ) : (
              finishedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-black/25 border border-[#007A5E]/40 rounded-xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-white text-sm">
                      Table {order.tableId} <span className="text-white/55 font-bold">· #{order.id}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#FCD116] tabular-nums">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} art.
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-white/60">Serveur :</span>
                    <select
                      value={order.assignedServerId || ''}
                      onChange={(e) => assignOrderServer(order.id, e.target.value)}
                      className="bg-white/10 text-white rounded-md px-2 py-1 text-[11px] font-bold outline-none cursor-pointer"
                    >
                      {servers.map((s) => (
                        <option key={s.id} value={s.id} className="text-black">
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
