'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useStore, Reservation } from '@/store/useStore';
import QrCodeImg from '@/components/QrCodeImg';

interface ReservationModalProps {
  onClose: () => void;
  onUseNow?: (reservation: Reservation) => void;
}

export default function ReservationModal({ onClose, onUseNow }: ReservationModalProps) {
  const { tables, billingSettings, activeReservation, createReservation, clearActiveReservation } = useStore();

  const today = new Date().toISOString().slice(0, 10);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('20:00');
  const [guestCount, setGuestCount] = useState(4);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submittedAt, setSubmittedAt] = useState<number | null>(null);

  const matchingTables = useMemo(
    () =>
      tables.filter(
        (t) => t.status === 'vacant' && t.seats >= guestCount
      ),
    [tables, guestCount]
  );

  const allAvailableTables = useMemo(
    () => tables.filter((t) => t.status === 'vacant'),
    [tables]
  );

  const showConfirmation = Boolean(activeReservation && submittedAt !== null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Veuillez renseigner votre nom complet et votre téléphone.');
      return;
    }
    setError('');
    const chosen =
      tables.find((t) => t.id === selectedTableId) ||
      matchingTables[0] ||
      allAvailableTables[0] ||
      tables[0];

    clearActiveReservation();
    createReservation({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      date,
      time,
      guestCount,
      tableId: chosen ? chosen.id : 'T1',
      zone: chosen ? chosen.zone : 'Salle principale',
      notes: notes.trim(),
    });
    setSubmittedAt(Date.now());
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#231A14]/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Réserver une table"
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
            <span className="w-9 h-9 rounded-xl bg-[#FBF1E8] text-[#CA6E20] inline-flex items-center justify-center">
              <i className="fa-regular fa-calendar-check" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#231A14]">
                {showConfirmation ? 'Réservation confirmée' : 'Réserver une table'}
              </h3>
              <p className="text-[11px] text-[#6B5B50]">{billingSettings.institutionName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-[#FBF1E8] text-[#6B5B50] hover:text-[#231A14] flex items-center justify-center cursor-pointer"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 flex-1">
          {showConfirmation && activeReservation ? (
            <div className="text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-[#E8F1F4] text-[#1E4E5F] inline-flex items-center justify-center text-2xl mx-auto">
                <i className="fa-solid fa-circle-check" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#CA6E20]">
                  Votre code d’accès personnel
                </p>
                <p className="text-4xl font-black text-[#231A14] tracking-wider mt-1 font-mono tabular-nums">
                  {activeReservation.code}
                </p>
                <p className="text-sm text-[#6B5B50] mt-2">
                  Présentez ce code ou ce QR code à votre arrivée pour ouvrir directement la{' '}
                  <span className="font-bold text-[#231A14]">Table {activeReservation.tableId}</span>.
                </p>
              </div>

              <div className="inline-flex p-3 bg-[#FBF9F6] rounded-2xl border border-[#F0D5BC]">
                <QrCodeImg
                  value={`${billingSettings.qrBaseUrl}/checkin/${activeReservation.code}`}
                  size={150}
                  darkColor="#231A14"
                  alt={`QR Code ${activeReservation.code}`}
                />
              </div>

              <div className="bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6B5B50]">Invité</span>
                  <span className="font-bold text-[#231A14]">{activeReservation.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B5B50]">Date & Heure</span>
                  <span className="font-bold text-[#231A14] tabular-nums">
                    {activeReservation.date} à {activeReservation.time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B5B50]">Emplacement</span>
                  <span className="font-bold text-[#CA6E20]">
                    Table {activeReservation.tableId} · {activeReservation.zone} ({activeReservation.guestCount} pers.)
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-3 rounded-xl border border-[#F0D5BC] text-[#231A14] text-sm font-bold hover:bg-[#FBF1E8] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <i className="fa-solid fa-print" aria-hidden="true" />
                  Imprimer le pass
                </button>
                {onUseNow ? (
                  <button
                    type="button"
                    onClick={() => onUseNow(activeReservation)}
                    className="flex-1 py-3 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                    Ouvrir ma table maintenant
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white text-sm font-bold cursor-pointer"
                  >
                    Terminé
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#231A14] mb-1">Nom complet *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex : Laure Nkeng"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#231A14] mb-1">Téléphone *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+237 6XX XX XX XX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#231A14] mb-1">E-mail (optionnel)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="client@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#231A14] mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#F0D5BC] text-xs font-medium outline-none focus:border-[#CA6E20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#231A14] mb-1">Heure</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#F0D5BC] text-xs font-medium outline-none focus:border-[#CA6E20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#231A14] mb-1">Convives</label>
                  <select
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#F0D5BC] text-sm bg-white outline-none focus:border-[#CA6E20]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} {n > 1 ? 'pers.' : 'pers.'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#231A14] mb-1">
                  Table souhaitée (attribuée automatiquement si laissé vide)
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm bg-white outline-none focus:border-[#CA6E20]"
                >
                  <option value="">Attribution automatique (meilleure table libre)</option>
                  {allAvailableTables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Table {t.id} - {t.zone} ({t.seats} places)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#231A14] mb-1">Préférences / occasion spéciale</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex : table calme, terrasse, anniversaire..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20] resize-none"
                />
              </div>

              {error && (
                <p className="text-xs font-bold text-[#D1435B] flex items-center gap-1.5">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <i className="fa-regular fa-calendar-check" aria-hidden="true" />
                Confirmer & générer mon code d’accès
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
