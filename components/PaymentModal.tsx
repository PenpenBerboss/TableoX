'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Order, PaymentProvider, useStore } from '@/store/useStore';
import { formatMoney, PAYMENT_PROVIDER_META } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';

interface PaymentModalProps {
  order: Order;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function PaymentModal({ order, onClose, onSuccess }: PaymentModalProps) {
  const { billingSettings, notifications, confirmClientPayment } = useStore();
  const currency = billingSettings.currency || 'FCFA';
  const waNotif = notifications.find((n) => n.orderId === order.id && n.channel === 'whatsapp');

  const [provider, setProvider] = useState<PaymentProvider>(
    order.paymentProvider || (order.paymentMethod === 'card' ? 'card' : order.paymentMethod === 'cash' ? 'cash' : 'orange_money')
  );
  const [phone, setPhone] = useState(order.paymentPhone || order.customerPhone || '');
  const [reference, setReference] = useState('');
  const [step, setStep] = useState<'pay' | 'done'>(
    order.paymentStatus === 'awaiting_cashier' || order.paymentStatus === 'paid' ? 'done' : 'pay'
  );

  const providers: PaymentProvider[] = ['orange_money', 'mtn_momo', 'card', 'cash'];
  const currentMeta = PAYMENT_PROVIDER_META[provider];

  const qrData = `${billingSettings.qrBaseUrl}/pay/${order.id}?provider=${provider}&amount=${order.total}`;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    confirmClientPayment({
      orderId: order.id,
      provider,
      phone: phone.trim(),
      reference: reference.trim(),
    });
    setStep('done');
    if (onSuccess) onSuccess();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#231A14]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Paiement sécurisé"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-[#F0D5BC] max-h-[88vh] flex flex-col my-auto"
      >
        <div className="px-6 py-4 border-b border-[#EDE6DE] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E8F1F4] text-[#1E4E5F] inline-flex items-center justify-center">
              <i className="fa-solid fa-qrcode" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#231A14]">Règlement · #{order.id}</h3>
              <p className="text-[11px] text-[#6B5B50]">
                Table {order.tableId} · Synchronisé avec Serveur & Caisse
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-[#FBF1E8] text-[#6B5B50] flex items-center justify-center cursor-pointer"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5 flex-1">
          {step === 'done' ? (
            <div className="text-center space-y-4 py-2">
              <div
                className={`w-16 h-16 rounded-2xl inline-flex items-center justify-center text-3xl mx-auto ${
                  order.paymentStatus === 'paid'
                    ? 'bg-[#E8F1F4] text-[#1E4E5F]'
                    : 'bg-[#FEF6E4] text-[#9A6700]'
                }`}
              >
                <i
                  className={`fa-solid ${
                    order.paymentStatus === 'paid' ? 'fa-circle-check' : 'fa-hourglass-half'
                  }`}
                  aria-hidden="true"
                />
              </div>

              <div>
                <h4 className="text-xl font-black text-[#231A14]">
                  {order.paymentStatus === 'paid'
                    ? 'Paiement validé par la Caisse'
                    : 'Paiement transmis au Serveur & à la Caisse'}
                </h4>
                <p className="text-sm text-[#6B5B50] mt-2 leading-relaxed">
                  {order.paymentStatus === 'paid'
                    ? 'Votre transaction est confirmée. Merci pour votre visite !'
                    : 'Votre dépôt a été notifié instantanément à votre serveur (pour impression immédiate du ticket) et à la caisse pour validation finale.'}
                </p>
              </div>

              <div className="bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6B5B50]">Opérateur</span>
                  <span className="font-bold text-[#231A14]">{currentMeta.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B5B50]">Montant</span>
                  <span className="font-black text-[#CA6E20] tabular-nums">{formatMoney(order.total, currency)}</span>
                </div>
                {order.paymentReference && (
                  <div className="flex justify-between">
                    <span className="text-[#6B5B50]">Référence</span>
                    <span className="font-mono font-bold text-[#231A14]">{order.paymentReference}</span>
                  </div>
                )}
                {order.assignedServerName && (
                  <div className="flex justify-between">
                    <span className="text-[#6B5B50]">Serveur notifié</span>
                    <span className="font-bold text-[#1E4E5F]">{order.assignedServerName}</span>
                  </div>
                )}
              </div>

              <div className="bg-[#E8F1F4] border border-[#C1DAE2] rounded-xl p-3 text-xs text-[#153A47] font-bold flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <i className="fa-solid fa-comment-sms" aria-hidden="true" />
                  SMS & WhatsApp envoyés (simulation)
                </span>
                {waNotif?.whatsappUrl && (
                  <a
                    href={waNotif.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-[#25D366] text-white inline-flex items-center gap-1"
                  >
                    <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                    Voir sur WhatsApp
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white font-bold text-sm cursor-pointer"
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-5">
              <div className="bg-[#231A14] text-white rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-[#EBC19B] font-bold uppercase">Montant à régler</p>
                  <p className="text-2xl font-black tabular-nums">{formatMoney(order.total, currency)}</p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold">
                  Table {order.tableId}
                </span>
              </div>

              <div>
                <p className="text-xs font-bold text-[#6B5B50] mb-2">Choisissez votre moyen de paiement</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {providers.map((id) => {
                    const meta = PAYMENT_PROVIDER_META[id];
                    const active = provider === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setProvider(id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          active
                            ? 'bg-[#FBF1E8] border-[#CA6E20] text-[#231A14] shadow-xs'
                            : 'bg-white border-[#EDE6DE] text-[#6B5B50] hover:border-[#CA6E20]'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs shrink-0"
                          style={{ backgroundColor: meta.color }}
                        >
                          <i className={meta.icon} aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#FBF9F6] border border-[#EDE6DE] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="p-2 bg-white rounded-xl border border-[#F0D5BC] shrink-0">
                  <QrCodeImg value={qrData} size={112} darkColor="#231A14" alt={`QR paiement ${order.id}`} />
                </div>
                <div className="text-xs text-[#6B5B50] space-y-1.5 text-center sm:text-left">
                  <p className="font-bold text-[#231A14] text-sm">
                    Scannez avec {currentMeta.label}
                  </p>
                  <p className="leading-relaxed">
                    Après validation du dépôt, le serveur assigné reçoit votre reçu à imprimer et la caisse valide la
                    transaction en temps réel.
                  </p>
                </div>
              </div>

              {(provider === 'orange_money' || provider === 'mtn_momo') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#231A14] mb-1">
                      N° {currentMeta.label}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+237 6XX XX XX XX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#231A14] mb-1">
                      Réf. transaction (optionnel)
                    </label>
                    <input
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Ex : OM-849201"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm font-mono outline-none focus:border-[#CA6E20]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#1E4E5F] hover:bg-[#153A47] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <i className="fa-solid fa-check-double" aria-hidden="true" />
                Confirmer mon paiement {currentMeta.label}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
