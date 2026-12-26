'use client';

import { Order, useStore } from '@/store/useStore';
import { formatMoney, getPaymentLabel, PAYMENT_STATUS_META } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';
import InstitutionLogo from '@/components/InstitutionLogo';

interface ReceiptModalProps {
  order: Order;
  onClose: () => void;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
  printedBy?: string;
  onPayNow?: () => void;
}

export default function ReceiptModal({
  order,
  onClose,
  title = 'Confirmation de commande',
  actionLabel = 'Terminer',
  onAction,
  printedBy = 'Équipe TableoX',
  onPayNow,
}: ReceiptModalProps) {
  const { billingSettings, notifications, markReceiptPrinted } = useStore();
  const currency = billingSettings.currency || 'FCFA';
  const orderNotifs = notifications.filter((n) => n.orderId === order.id);
  const waNotif = orderNotifs.find((n) => n.channel === 'whatsapp' && n.whatsappUrl);
  const smsNotif = orderNotifs.find((n) => n.channel === 'sms');

  const orderTypeLabel =
    order.orderType === 'dine_in'
      ? 'Sur place'
      : order.orderType === 'takeaway'
        ? 'À emporter'
        : 'Livraison';

  const paymentLabel = getPaymentLabel(order.paymentMethod, order.paymentProvider);
  const payStatusMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.unpaid;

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

  const handlePrint = () => {
    markReceiptPrinted(order.id, printedBy);
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#14162B]/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="printable-receipt bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col border border-[#CFD2FB] my-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E5F0] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center shrink-0">
              <i className="fa-solid fa-receipt text-sm" aria-hidden="true" />
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#14162B] truncate">{title}</h3>
            <span className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap ${payStatusMeta.className}`}>
              <i className={payStatusMeta.icon} aria-hidden="true" />
              {payStatusMeta.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-[#5A607F] hover:bg-[#EEF0FF] hover:text-[#14162B] transition-colors flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1">
          <div className="rounded-xl overflow-hidden border border-[#CFD2FB]">
            <div className="bg-[#14162B] text-white px-5 sm:px-6 pt-5 pb-6 relative">
              <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
              <div className="text-center mb-5 flex flex-col items-center">
                <InstitutionLogo
                  logoUrl={billingSettings.logoUrl}
                  name={billingSettings.institutionName}
                  sizeClass="w-11 h-11"
                  roundedClass="rounded-xl"
                  className="mb-2 border-white/20"
                />
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#B2B5F8] uppercase mb-1">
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
                  <i className="fa-regular fa-user text-[#B2B5F8] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">CLIENT</span>
                  <span className="font-bold text-white truncate">{order.customerName}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-phone text-[#B2B5F8] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">TÉL</span>
                  <span className="font-bold text-white tabular-nums">{order.customerPhone || '-'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-regular fa-calendar text-[#B2B5F8] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">DATE</span>
                  <span className="font-bold text-white tabular-nums">{formattedDate}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-tag text-[#B2B5F8] w-4 text-center" aria-hidden="true" />
                  <span className="text-white/55 w-20 shrink-0">PAIEMENT</span>
                  <span className="font-bold text-[#5EDAD0] uppercase">
                    {paymentLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 sm:col-span-2 flex-wrap">
                  <i
                    className={`fa-solid ${
                      order.orderType === 'delivery'
                        ? 'fa-motorcycle'
                        : order.orderType === 'takeaway'
                          ? 'fa-bag-shopping'
                          : 'fa-chair'
                    } text-[#B2B5F8] w-4 text-center`}
                    aria-hidden="true"
                  />
                  <span className="text-white/55 w-20 shrink-0">
                    {order.orderType === 'delivery' ? 'LIVRAISON' : order.orderType === 'takeaway' ? 'RETRAIT' : 'TABLE'}
                  </span>
                  <span className="font-bold text-white">
                    {order.orderType === 'delivery'
                      ? `${order.deliveryQuarter || order.zone || 'Domicile'}${order.deliveryAddress ? ` (${order.deliveryAddress})` : ''}`
                      : `${order.tableId}${order.zone ? ` (${order.zone})` : ''} · ${orderTypeLabel}`}
                  </span>
                  {order.orderType === 'dine_in' && (
                    <span className="px-2 py-0.5 rounded bg-[#474AF0] text-white text-[11px] font-sans font-bold tabular-nums">
                      {order.guestCount} {order.guestCount > 1 ? 'places' : 'place'}
                    </span>
                  )}
                  {order.reservationCode && (
                    <span className="px-2 py-0.5 rounded bg-white/15 text-[#B2B5F8] text-[11px] font-mono">
                      Résa {order.reservationCode}
                    </span>
                  )}
                </div>
                {order.paymentReference && (
                  <div className="flex items-center gap-2.5 sm:col-span-2">
                    <i className="fa-solid fa-receipt text-[#B2B5F8] w-4 text-center" aria-hidden="true" />
                    <span className="text-white/55 w-20 shrink-0">RÉF.</span>
                    <span className="font-bold text-[#5EDAD0]">{order.paymentReference}</span>
                    {order.cashierName && (
                      <span className="text-white/60 text-[11px]">· Validé par {order.cashierName}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#E2E5F0] text-[#5A607F] bg-[#F6F7FC]">
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ARTICLE</th>
                    <th className="py-3 px-3 font-bold text-right">QTÉ</th>
                    <th className="py-3 px-3 font-bold text-right">P.U.</th>
                    <th className="py-3 px-4 font-bold text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0FF]">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`} className="text-[#14162B]">
                      <td className="py-3 px-4 text-[#5A607F] tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-3 font-sans">
                        <div className="font-bold text-[#14162B] text-sm leading-tight">
                          {item.name}
                          {item.guestNumber ? (
                            <span className="ml-2 text-[11px] font-normal text-[#5A607F]">
                              · Convive {item.guestNumber}
                            </span>
                          ) : null}
                        </div>
                        {item.selectedOptions && item.selectedOptions.length > 0 && (
                          <div className="text-[11px] text-[#5A607F] mt-0.5">
                            {item.selectedOptions.map((o) => `+ ${o.name}`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{item.quantity}</td>
                      <td className="py-3 px-3 text-right text-[#5A607F] tabular-nums whitespace-nowrap">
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

            <div className="border-t border-dashed border-[#A8ACFA] bg-[#F6F7FC] px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-5">
              {billingSettings.showQrOnReceipt ? (
                <div className="flex items-center gap-3.5">
                  <div className="p-1.5 bg-white rounded-xl border border-[#CFD2FB]">
                    <QrCodeImg value={qrPayload} size={78} darkColor="#14162B" alt={`QR Code ${order.id}`} />
                  </div>
                  <div className="text-[11px] text-[#5A607F] max-w-[170px] leading-snug">
                    <p className="font-bold text-[#14162B] mb-0.5">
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
                <p className="text-xs text-[#5A607F] max-w-xs">{billingSettings.receiptFooter}</p>
              )}

              <div className="w-full sm:w-56 space-y-1.5 font-mono text-xs shrink-0">
                <div className="flex justify-between text-[#5A607F]">
                  <span>Sous-total</span>
                  <span className="tabular-nums font-bold text-[#14162B]">
                    {formatMoney(order.subtotal, currency)}
                  </span>
                </div>
                {(order.discount || 0) > 0 && (
                  <div className="flex justify-between text-[#0F9B8E]">
                    <span>Remise</span>
                    <span className="tabular-nums">- {formatMoney(order.discount, currency)}</span>
                  </div>
                )}
                {(order.serviceCharge || 0) > 0 && (
                  <div className="flex justify-between text-[#5A607F]">
                    <span>Service ({billingSettings.serviceChargeRate}%)</span>
                    <span className="tabular-nums">+ {formatMoney(order.serviceCharge || 0, currency)}</span>
                  </div>
                )}
                {billingSettings.vatEnabled && (
                  <div className="flex justify-between text-[#5A607F]">
                    <span>
                      TVA {billingSettings.vatRate}%{billingSettings.vatIncluded ? ' incl.' : ''}
                    </span>
                    <span className="tabular-nums">{formatMoney(order.tax || 0, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2.5 mt-2 border-t border-[#A8ACFA] text-sm font-black">
                  <span className="text-[#14162B]">TOTAL NET</span>
                  <span className="text-[#474AF0] tabular-nums">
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

          {(smsNotif || waNotif) && (
            <div className="bg-[#E6F6F4] border border-[#B2E0DA] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#0A7A70]">
              <div className="flex flex-wrap items-center gap-3 font-bold">
                {smsNotif && (
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-comment-sms" aria-hidden="true" />
                    SMS envoyé (simulé)
                  </span>
                )}
                {waNotif && (
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-brands fa-whatsapp text-sm" aria-hidden="true" />
                    Récap WhatsApp prêt
                  </span>
                )}
              </div>
              {waNotif?.whatsappUrl && (
                <a
                  href={waNotif.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1DA851] text-white font-bold inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                >
                  <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                  Ouvrir sur WhatsApp
                </a>
              )}
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#E2E5F0] bg-white flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="sm:flex-1 min-w-[140px] py-3 px-4 rounded-xl border border-[#CFD2FB] text-[#14162B] font-bold text-sm hover:bg-[#EEF0FF] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-print shrink-0" aria-hidden="true" />
            <span>Imprimer (TPE)</span>
          </button>
          {onPayNow && order.paymentStatus === 'unpaid' && (
            <button
              type="button"
              onClick={onPayNow}
              className="sm:flex-1 min-w-[155px] py-3 px-4 rounded-xl bg-[#0F9B8E] text-white font-bold text-sm hover:bg-[#0A7A70] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-qrcode shrink-0" aria-hidden="true" />
              <span>Payer maintenant</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAction || onClose}
            className="sm:flex-1 min-w-[155px] py-3 px-4 rounded-xl bg-[#474AF0] text-white font-bold text-sm hover:bg-[#3437D6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-circle-check shrink-0" aria-hidden="true" />
            <span>{actionLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
