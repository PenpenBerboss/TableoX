'use client';

import { motion } from 'motion/react';
import { Order, useStore } from '@/store/useStore';
import { formatMoney, PAYMENT_STATUS_META } from '@/lib/format';
import InstitutionLogo from '@/components/InstitutionLogo';

interface DeliveryTrackerModalProps {
  order: Order;
  institutionName: string;
  logoUrl?: string;
  currency: string;
  onClose: () => void;
  onPayNow?: () => void;
}

const STAGES: Array<{
  id: Order['status'];
  label: string;
  hint: string;
  icon: string;
}> = [
  { id: 'pending', label: 'Confirmée', hint: 'Commande transmise', icon: 'fa-solid fa-receipt' },
  { id: 'preparing', label: 'En cuisine', hint: 'Préparation en cours', icon: 'fa-solid fa-fire-burner' },
  { id: 'finished', label: 'En route', hint: 'Coursier en chemin', icon: 'fa-solid fa-motorcycle' },
  { id: 'served', label: 'Livrée', hint: 'Commande remise', icon: 'fa-solid fa-house-circle-check' },
];

export default function DeliveryTrackerModal({
  order,
  institutionName,
  logoUrl,
  currency,
  onClose,
  onPayNow,
}: DeliveryTrackerModalProps) {
  const { updateOrderStatus, notifications } = useStore();
  const stageIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.id === order.status)
  );
  const progressPct = (stageIdx / (STAGES.length - 1)) * 100;

  const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.unpaid;
  const waNotif = notifications.find(
    (n) => n.orderId === order.id && n.channel === 'whatsapp' && n.whatsappUrl
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#231A14]/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Suivi de livraison #${order.id}`}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-[#F0D5BC] max-h-[88vh] flex flex-col my-auto"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EDE6DE] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <InstitutionLogo
              logoUrl={logoUrl}
              name={institutionName}
              sizeClass="w-10 h-10"
              roundedClass="rounded-xl"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-[#231A14] truncate">
                  Suivi livraison · #{order.id}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${payMeta.className}`}
                >
                  <i className={payMeta.icon} aria-hidden="true" />
                  {payMeta.label}
                </span>
              </div>
              <p className="text-xs text-[#6B5B50] truncate">
                {institutionName} · {order.deliveryQuarter || order.zone || 'Livraison locale'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-[#6B5B50] hover:bg-[#FBF1E8] hover:text-[#231A14] flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
          {/* Clean 2D Animated Route Progress Track */}
          <div className="bg-[#FBF9F6] border border-[#F0D5BC] rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#231A14] text-white inline-flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-store text-sm" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B5B50]">Départ</p>
                  <p className="text-xs font-black text-[#231A14] truncate">{institutionName}</p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-lg bg-[#E8F1F4] text-[#153A47] text-[11px] font-black inline-flex items-center gap-1.5 shrink-0">
                <i className="fa-solid fa-clock" aria-hidden="true" />
                {STAGES[stageIdx]?.label}
              </span>

              <div className="flex items-center gap-2.5 min-w-0 text-right">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B5B50]">Destination</p>
                  <p className="text-xs font-black text-[#CA6E20] truncate">
                    {order.deliveryQuarter || 'Adresse client'}
                  </p>
                </div>
                <span className="w-9 h-9 rounded-xl bg-[#CA6E20] text-white inline-flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-location-dot text-sm" aria-hidden="true" />
                </span>
              </div>
            </div>

            {/* Linear Track */}
            <div className="relative pt-4 pb-2 px-3">
              <div className="h-2 rounded-full bg-[#EDE6DE] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#CA6E20] to-[#1E4E5F]"
                  initial={false}
                  animate={{ width: `${Math.max(8, progressPct)}%` }}
                  transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                />
              </div>
              <motion.div
                className="absolute top-0 -translate-x-1/2 w-8 h-8 rounded-full bg-white border-2 border-[#CA6E20] text-[#CA6E20] shadow-md flex items-center justify-center"
                initial={false}
                animate={{ left: `calc(${progressPct}% * 0.92 + 4%)` }}
                transition={{ type: 'spring', stiffness: 200, damping: 24 }}
              >
                <i className="fa-solid fa-motorcycle text-xs" aria-hidden="true" />
              </motion.div>
            </div>

            {/* 4 Step Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STAGES.map((st, idx) => {
                const active = idx === stageIdx;
                const completed = idx < stageIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateOrderStatus(order.id, st.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#CA6E20] border-[#CA6E20] text-white shadow-sm'
                        : completed
                          ? 'bg-[#E8F1F4] border-[#C1DAE2] text-[#153A47]'
                          : 'bg-white border-[#EDE6DE] text-[#6B5B50] hover:border-[#CA6E20]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <i className={`${st.icon} text-sm`} aria-hidden="true" />
                      {completed && <i className="fa-solid fa-check text-xs" aria-hidden="true" />}
                    </div>
                    <p className="text-xs font-black leading-tight">{st.label}</p>
                    <p className={`text-[10px] mt-0.5 ${active ? 'text-white/85' : 'opacity-75'}`}>
                      {st.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Delivery Details Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white border border-[#EDE6DE] rounded-xl p-4 space-y-2 text-xs">
              <p className="font-black text-[#231A14] inline-flex items-center gap-2">
                <i className="fa-solid fa-user text-[#CA6E20]" aria-hidden="true" />
                Coordonnées destinataire
              </p>
              <p className="text-[#231A14] font-bold">{order.customerName || 'Client livraison'}</p>
              <p className="text-[#6B5B50] inline-flex items-center gap-1.5">
                <i className="fa-solid fa-phone text-[#1E4E5F]" aria-hidden="true" />
                <span>{order.customerPhone || 'Non renseigné'}</span>
              </p>
              <p className="text-[#6B5B50] inline-flex items-start gap-1.5">
                <i className="fa-solid fa-map-pin text-[#CA6E20] mt-0.5" aria-hidden="true" />
                <span>
                  {order.deliveryQuarter || 'Quartier non précisé'}
                  {order.deliveryAddress ? `, ${order.deliveryAddress}` : ''}
                </span>
              </p>
              {order.deliveryNote && (
                <p className="text-[#7A5100] bg-[#FEF6E4] border border-[#F5DDA6] rounded-lg px-2.5 py-1.5">
                  <i className="fa-regular fa-comment-dots mr-1.5" aria-hidden="true" />
                  {order.deliveryNote}
                </p>
              )}
            </div>

            <div className="bg-white border border-[#EDE6DE] rounded-xl p-4 flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-1.5">
                <p className="font-black text-[#231A14] inline-flex items-center gap-2">
                  <i className="fa-solid fa-bag-shopping text-[#1E4E5F]" aria-hidden="true" />
                  Résumé de la commande
                </p>
                <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                  {order.items.map((it, idx) => (
                    <div key={`${it.productId}-${idx}`} className="flex justify-between gap-2 text-[#6B5B50]">
                      <span className="truncate">
                        {it.quantity}x {it.name}
                      </span>
                      <span className="font-bold text-[#231A14] tabular-nums shrink-0">
                        {formatMoney(it.price * it.quantity, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-2.5 border-t border-[#EDE6DE] flex items-center justify-between text-sm font-black">
                <span className="text-[#231A14]">Total à régler</span>
                <span className="text-[#CA6E20] tabular-nums">{formatMoney(order.total, currency)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#EDE6DE] bg-white flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {waNotif?.whatsappUrl && (
            <a
              href={waNotif.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1DA851] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <i className="fa-brands fa-whatsapp text-base" aria-hidden="true" />
              <span>Récap WhatsApp</span>
            </a>
          )}
          {onPayNow && order.paymentStatus === 'unpaid' && (
            <button
              type="button"
              onClick={onPayNow}
              className="px-5 py-2.5 rounded-xl bg-[#1E4E5F] hover:bg-[#153A47] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-qrcode" aria-hidden="true" />
              <span>Payer maintenant</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-circle-check" aria-hidden="true" />
            <span>Fermer</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
