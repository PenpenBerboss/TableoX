'use client';

import { Order } from '@/store/useStore';
import { formatFCFA } from '@/lib/format';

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
  actionLabel = 'Nouvelle commande',
  onAction,
}: ReceiptModalProps) {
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

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#142019]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-[#E4E9E6]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E9E6] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EBF5F2] text-[#007A5E] inline-flex items-center justify-center">
              <i className="fa-solid fa-receipt text-sm" aria-hidden="true" />
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#142019]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-[#5A6860] hover:bg-[#F2F4F2] hover:text-[#142019] transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1">
          <div className="rounded-xl overflow-hidden border border-[#E4E9E6]">
            {/* Dark Receipt Header (inspired by attached receipt confirmation screenshot) */}
            <div className="bg-[#142019] text-white px-5 sm:px-6 pt-5 pb-6 relative">
              <div className="cameroon-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
              <div className="text-center mb-5">
                <p className="text-[11px] font-bold tracking-[0.22em] text-[#FCD116] uppercase mb-1">
                  Reçu officiel · MboaEATS
                </p>
                <h4 className="font-mono text-lg sm:text-xl font-bold tracking-wider">
                  COMMANDE #{order.id}
                </h4>
                <div className="flex items-center justify-center gap-3 mt-2.5">
                  <span className="h-px w-12 bg-white/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#CE1126]" />
                  <span className="h-px w-12 bg-white/20" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <div className="flex items-center gap-2.5">
                  <i className="fa-regular fa-user text-[#FCD116] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/60 w-20 shrink-0">CLIENT</span>
                  <span className="font-bold text-white truncate">{order.customerName}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-phone text-[#FCD116] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/60 w-20 shrink-0">TÉLÉPHONE</span>
                  <span className="font-bold text-white tabular-nums">{order.customerPhone || 'Non renseigné'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-regular fa-calendar text-[#FCD116] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/60 w-20 shrink-0">DATE</span>
                  <span className="font-bold text-white tabular-nums">{formattedDate}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-tag text-[#FCD116] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/60 w-20 shrink-0">SERVICE</span>
                  <span className="font-bold text-[#FCD116] uppercase">{orderTypeLabel} · {paymentLabel}</span>
                </div>
                <div className="flex items-center gap-2.5 sm:col-span-2">
                  <i className="fa-solid fa-chair text-[#FCD116] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/60 w-20 shrink-0">TABLE</span>
                  <span className="font-bold text-white">
                    {order.tableId}
                    {order.zone ? ` (${order.zone})` : ''}
                  </span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-[#007A5E] text-white text-[11px] font-sans font-bold tabular-nums">
                    {order.guestCount} {order.guestCount > 1 ? 'couverts' : 'couvert'}
                  </span>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#E4E9E6] text-[#5A6860] bg-[#F7F8F7]">
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ARTICLE</th>
                    <th className="py-3 px-3 font-bold text-right">QTÉ</th>
                    <th className="py-3 px-3 font-bold text-right">P.U.</th>
                    <th className="py-3 px-4 font-bold text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EF]">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`} className="text-[#142019]">
                      <td className="py-3 px-4 text-[#5A6860] tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-3 font-sans">
                        <div className="font-bold text-[#142019] text-sm leading-tight">
                          {item.name}
                          {item.guestNumber ? (
                            <span className="ml-2 text-[11px] font-normal text-[#5A6860]">
                              · Convive {item.guestNumber}
                            </span>
                          ) : null}
                        </div>
                        {item.selectedOptions && item.selectedOptions.length > 0 && (
                          <div className="text-[11px] text-[#5A6860] mt-0.5">
                            {item.selectedOptions.map((o) => `+ ${o.name}`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{item.quantity}</td>
                      <td className="py-3 px-3 text-right text-[#5A6860] tabular-nums whitespace-nowrap">
                        {formatFCFA(item.price)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap">
                        {formatFCFA(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Breakdown */}
            <div className="border-t border-dashed border-[#CBD4CE] bg-[#FAFBFB] px-5 sm:px-6 py-4">
              <div className="max-w-xs ml-auto space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-[#5A6860]">
                  <span>Sous-total</span>
                  <span className="tabular-nums font-bold text-[#142019]">{formatFCFA(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#007A5E]">
                  <span>Remise</span>
                  <span className="tabular-nums">- {formatFCFA(order.discount || 0)}</span>
                </div>
                <div className="flex justify-between text-[#5A6860]">
                  <span>TVA incluse</span>
                  <span className="tabular-nums">+ {formatFCFA(order.tax || 0)}</span>
                </div>
                <div className="flex justify-between pt-2.5 mt-2 border-t border-[#CBD4CE] text-sm font-black">
                  <span className="text-[#142019]">TOTAL NET</span>
                  <span className="text-[#CE1126] tabular-nums">{formatFCFA(order.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {order.remarks && (
            <div className="bg-[#FEF8DC]/60 border border-[#FCD116]/60 rounded-xl px-4 py-3 text-sm text-[#6B5000]">
              <span className="font-bold mr-1.5">
                <i className="fa-regular fa-comment-dots mr-1.5" aria-hidden="true" />
                Note cuisine :
              </span>
              {order.remarks}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E4E9E6] bg-white flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-3 px-4 rounded-xl border border-[#D4DCD7] text-[#142019] font-bold text-sm hover:bg-[#F2F4F2] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-print" aria-hidden="true" />
            Imprimer le reçu
          </button>
          <button
            type="button"
            onClick={onAction || onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-[#007A5E] text-white font-bold text-sm hover:bg-[#00614B] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-circle-check" aria-hidden="true" />
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
