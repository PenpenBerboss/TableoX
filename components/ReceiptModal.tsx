'use client';

import { Order, useStore } from '@/store/useStore';
import { formatMoney } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';

interface ReceiptModalProps {
  order: Order;
  onClose: () => void;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function ReceiptModal({
  order,
  onClose,
  title = 'Confirmation de commande',
  actionLabel = 'Terminer',
  onAction,
}: ReceiptModalProps) {
  const { billingSettings } = useStore();
  const currency = billingSettings.currency || 'FCFA';

  const orderTypeLabel =
    order.orderType === 'dine_in'
      ? 'Sur place'
      : order.orderType === 'takeaway'
        ? 'À emporter'
        : 'Livraison';

  const paymentLabel =
    order.paymentMethod === 'mobile'
      ? 'Mobile Money'
      : order.paymentMethod === 'card'
        ? 'Carte bancaire'
        : 'Espèces';

  const formattedDate = new Date(order.createdAt).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const qrPayload =
    billingSettings.qrMode === 'menu'
      ? `${billingSettings.qrBaseUrl}/menu?table=${encodeURIComponent(order.tableId)}`
      : billingSettings.qrMode === 'payment'
        ? `${billingSettings.qrBaseUrl}/pay/${encodeURIComponent(order.id)}?amount=${order.total}`
        : `${billingSettings.qrBaseUrl}/receipt/${encodeURIComponent(order.id)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1830]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-[#E3DBF4]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE5F3] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#F2EDFC] text-[#7C5CBF] inline-flex items-center justify-center">
              <i className="fa-solid fa-receipt text-sm" aria-hidden="true" />
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#1F1830]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-[#655B7A] hover:bg-[#F2EDFC] hover:text-[#1F1830] transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1">
          <div className="rounded-xl overflow-hidden border border-[#E3DBF4]">
            <div className="bg-[#1F1830] text-white px-5 sm:px-6 pt-5 pb-6 relative">
              <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
              <div className="text-center mb-5">
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#C8B8EE] uppercase mb-1">
                  {billingSettings.institutionName}
                </p>
                <h4 className="font-mono text-lg sm:text-xl font-bold tracking-wider">
                  FACTURE #{order.id}
                </h4>
                <p className="text-[11px] text-white/60 mt-1">
                  {billingSettings.address} · NIF : {billingSettings.taxId}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <div className="flex items-center gap-2.5">
                  <i className="fa-regular fa-user text-[#C8B8EE] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">CLIENT</span>
                  <span className="font-bold text-white truncate">{order.customerName}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-phone text-[#C8B8EE] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">TÉL</span>
                  <span className="font-bold text-white tabular-nums">{order.customerPhone || '—'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-regular fa-calendar text-[#C8B8EE] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">DATE</span>
                  <span className="font-bold text-white tabular-nums">{formattedDate}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-tag text-[#C8B8EE] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">SERVICE</span>
                  <span className="font-bold text-[#6CE2C8] uppercase">
                    {orderTypeLabel} · {paymentLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 sm:col-span-2">
                  <i className="fa-solid fa-chair text-[#C8B8EE] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">TABLE</span>
                  <span className="font-bold text-white">
                    {order.tableId}
                    {order.zone ? ` (${order.zone})` : ''}
                  </span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-[#7C5CBF] text-white text-[11px] font-sans font-bold tabular-nums">
                    {order.guestCount} {order.guestCount > 1 ? 'places' : 'place'}
                  </span>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#EAE5F3] text-[#655B7A] bg-[#FAF9FD]">
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ARTICLE</th>
                    <th className="py-3 px-3 font-bold text-right">QTÉ</th>
                    <th className="py-3 px-3 font-bold text-right">P.U.</th>
                    <th className="py-3 px-4 font-bold text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EDFC]">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`} className="text-[#1F1830]">
                      <td className="py-3 px-4 text-[#655B7A] tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-3 font-sans">
                        <div className="font-bold text-[#1F1830] text-sm leading-tight">
                          {item.name}
                          {item.guestNumber ? (
                            <span className="ml-2 text-[11px] font-normal text-[#655B7A]">
                              · Convive {item.guestNumber}
                            </span>
                          ) : null}
                        </div>
                        {item.selectedOptions && item.selectedOptions.length > 0 && (
                          <div className="text-[11px] text-[#655B7A] mt-0.5">
                            {item.selectedOptions.map((o) => `+ ${o.name}`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{item.quantity}</td>
                      <td className="py-3 px-3 text-right text-[#655B7A] tabular-nums whitespace-nowrap">
                        {formatMoney(item.price, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap">
                        {formatMoney(item.price * item.quantity, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals + Real QR Code */}
            <div className="border-t border-dashed border-[#D8CEF0] bg-[#FAF9FD] px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-5">
              {billingSettings.showQrOnReceipt ? (
                <div className="flex items-center gap-3.5">
                  <div className="p-1.5 bg-white rounded-xl border border-[#E3DBF4]">
                    <QrCodeImg value={qrPayload} size={78} darkColor="#1F1830" alt={`QR Code ${order.id}`} />
                  </div>
                  <div className="text-[11px] text-[#655B7A] max-w-[170px] leading-snug">
                    <p className="font-bold text-[#1F1830] mb-0.5">
                      {billingSettings.qrMode === 'menu'
                        ? 'Menu digital'
                        : billingSettings.qrMode === 'payment'
                          ? 'Paiement rapide'
                          : 'Reçu numérique'}
                    </p>
                    <p>{billingSettings.receiptFooter}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#655B7A] max-w-xs">{billingSettings.receiptFooter}</p>
              )}

              <div className="w-full sm:w-56 space-y-1.5 font-mono text-xs shrink-0">
                <div className="flex justify-between text-[#655B7A]">
                  <span>Sous-total</span>
                  <span className="tabular-nums font-bold text-[#1F1830]">
                    {formatMoney(order.subtotal, currency)}
                  </span>
                </div>
                {(order.discount || 0) > 0 && (
                  <div className="flex justify-between text-[#0E9F84]">
                    <span>Remise</span>
                    <span className="tabular-nums">- {formatMoney(order.discount, currency)}</span>
                  </div>
                )}
                {(order.serviceCharge || 0) > 0 && (
                  <div className="flex justify-between text-[#655B7A]">
                    <span>Service ({billingSettings.serviceChargeRate}%)</span>
                    <span className="tabular-nums">+ {formatMoney(order.serviceCharge || 0, currency)}</span>
                  </div>
                )}
                {billingSettings.vatEnabled && (
                  <div className="flex justify-between text-[#655B7A]">
                    <span>
                      TVA {billingSettings.vatRate}%{billingSettings.vatIncluded ? ' incl.' : ''}
                    </span>
                    <span className="tabular-nums">{formatMoney(order.tax || 0, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2.5 mt-2 border-t border-[#D8CEF0] text-sm font-black">
                  <span className="text-[#1F1830]">TOTAL NET</span>
                  <span className="text-[#7C5CBF] tabular-nums">
                    {formatMoney(order.total, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {order.remarks && (
            <div className="bg-[#FEF6E4] border border-[#F5DDA6] rounded-xl px-4 py-3 text-sm text-[#7A5100]">
              <i className="fa-regular fa-comment-dots mr-2" aria-hidden="true" />
              <span className="font-bold">Note : </span>
              {order.remarks}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#EAE5F3] bg-white flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 py-3 px-4 rounded-xl border border-[#E3DBF4] text-[#1F1830] font-bold text-sm hover:bg-[#F2EDFC] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-print" aria-hidden="true" />
            Imprimer
          </button>
          <button
            type="button"
            onClick={onAction || onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-[#7C5CBF] text-white font-bold text-sm hover:bg-[#6343A8] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-circle-check" aria-hidden="true" />
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
