'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { SubscriptionPlan, TenantType, useStore } from '@/store/useStore';
import { CURRENCIES, formatMoney } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';

interface InstitutionOnboardingModalProps {
  onClose: () => void;
  defaultPlan?: SubscriptionPlan;
  onCreated?: () => void;
}

const TENANT_TYPES: Array<{ id: TenantType; label: string; icon: string; desc: string }> = [
  { id: 'restaurant', label: 'Restaurant', icon: 'fa-solid fa-utensils', desc: 'Salle, terrasse & cuisine' },
  { id: 'hotel_bar', label: "Bar d'hôtel", icon: 'fa-solid fa-hotel', desc: 'Rooftop, bar & suites' },
  { id: 'snack', label: 'Snack / Fast-food', icon: 'fa-solid fa-burger', desc: 'Service rapide & comptoir' },
  { id: 'lounge', label: 'Lounge / Club', icon: 'fa-solid fa-martini-glass-citrus', desc: 'Salons VIP & cocktails' },
  { id: 'cafe', label: 'Café / Salon', icon: 'fa-solid fa-mug-hot', desc: 'Boissons & pâtisseries' },
  { id: 'canteen', label: 'Cantine / Collectivité', icon: 'fa-solid fa-kitchen-set', desc: 'Flux dense KOT/BOT' },
  { id: 'wine_cellar', label: 'Cave à vin & Spiritueux', icon: 'fa-solid fa-wine-glass', desc: 'Grands crus, whiskies & dégustation' },
];

const PLANS: Array<{ id: SubscriptionPlan; name: string; price: number; tagline: string; perks: string[] }> = [
  {
    id: 'essentiel',
    name: 'Essentiel',
    price: 0,
    tagline: 'Pour démarrer',
    perks: ['Jusqu’à 6 tables', 'Base de données isolée', 'Tables 3D & KDS'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 19000,
    tagline: 'Populaire',
    perks: ['Tables & zones illimitées', 'SMS & WhatsApp automatiques', 'TVA, QR Codes & TPE'],
  },
  {
    id: 'entreprise',
    name: 'Entreprise',
    price: 39000,
    tagline: 'Multi-sites',
    perks: ['Hôtels, chaînes & lounges', 'Vues 3D Salle/Cuisine/Facture', 'Accompagnement dédié'],
  },
];

export default function InstitutionOnboardingModal({
  onClose,
  defaultPlan = 'pro',
  onCreated,
}: InstitutionOnboardingModalProps) {
  const { createTenant, setUserRole } = useStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    type: 'restaurant' as TenantType,
    city: 'Yaoundé',
    country: 'Cameroun',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '+237 ',
    currency: 'FCFA',
    plan: defaultPlan,
    paymentMethod: 'Orange Money',
  });

  const selectedPlan = PLANS.find((p) => p.id === form.plan) || PLANS[1];
  const paymentQr = `https://tableox.app/subscribe/${encodeURIComponent(form.name || 'espace')}?plan=${form.plan}&amount=${selectedPlan.price}`;

  const goNextFromInfo = () => {
    if (!form.name.trim() || !form.ownerName.trim() || !form.ownerEmail.includes('@')) {
      setError('Veuillez saisir le nom de l’établissement, votre nom et un e-mail valide.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleProvision = (e: React.FormEvent) => {
    e.preventDefault();
    createTenant({
      name: form.name.trim(),
      type: form.type,
      city: form.city.trim() || 'Yaoundé',
      country: form.country.trim() || 'Cameroun',
      ownerName: form.ownerName.trim(),
      ownerEmail: form.ownerEmail.trim(),
      ownerPhone: form.ownerPhone.trim(),
      plan: form.plan,
      currency: form.currency,
      paymentMethod: selectedPlan.price === 0 ? 'Gratuit' : form.paymentMethod,
    });
    if (onCreated) onCreated();
    else setUserRole('admin');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#14162B]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Créer votre espace établissement"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-[#CFD2FB] max-h-[88vh] flex flex-col my-auto"
      >
        <div className="px-6 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center">
              <i className="fa-solid fa-building-circle-check" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#14162B]">Créer mon espace TableoX</h3>
              <p className="text-xs text-[#5A607F]">
                Étape {step} sur 3 · Base de données isolée & données simulées
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-[#EEF0FF] text-[#5A607F] flex items-center justify-center cursor-pointer"
            aria-label="Fermer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Stepper bar */}
        <div className="px-6 py-3 bg-[#F6F7FC] border-b border-[#E2E5F0] grid grid-cols-3 gap-2 text-xs font-bold shrink-0">
          {[
            { n: 1, label: 'Établissement' },
            { n: 2, label: 'Abonnement' },
            { n: 3, label: 'Paiement & activation' },
          ].map((s) => (
            <div
              key={s.n}
              className={`flex items-center gap-2 ${
                step === s.n ? 'text-[#474AF0]' : step > s.n ? 'text-[#0F9B8E]' : 'text-[#787E9C]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-black ${
                  step === s.n
                    ? 'bg-[#474AF0] text-white'
                    : step > s.n
                      ? 'bg-[#0F9B8E] text-white'
                      : 'bg-[#D8DBFD] text-[#5A607F]'
                }`}
              >
                {step > s.n ? <i className="fa-solid fa-check text-[10px]" aria-hidden="true" /> : s.n}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleProvision} className="overflow-y-auto p-6 space-y-5 flex-1">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-2">Type d’institution</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TENANT_TYPES.map((t) => {
                    const active = form.type === t.id;
                    const isWide = t.id === 'wine_cellar';
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setForm({ ...form, type: t.id })}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          isWide ? 'col-span-2 sm:col-span-3 flex items-center gap-3.5' : ''
                        } ${
                          active
                            ? 'bg-[#EEF0FF] border-[#474AF0] text-[#14162B]'
                            : 'bg-white border-[#E2E5F0] text-[#5A607F] hover:border-[#B2B5F8]'
                        }`}
                      >
                        <i className={`${t.icon} text-sm shrink-0 ${active ? 'text-[#474AF0]' : 'text-[#787E9C]'}`} aria-hidden="true" />
                        <div>
                          <p className={`text-xs font-black ${isWide ? '' : 'mt-1.5'}`}>{t.label}</p>
                          <p className="text-[10px] opacity-80 mt-0.5">{t.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Nom de l’établissement *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex : Le Grand Salon, Hotel Palm Lounge..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Nom du responsable *</label>
                  <input
                    type="text"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="Ex : Alain Nkeng"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">E-mail professionnel *</label>
                  <input
                    type="email"
                    value={form.ownerEmail}
                    onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                    placeholder="direction@mon-espace.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Téléphone (SMS / WhatsApp)</label>
                  <input
                    type="tel"
                    value={form.ownerPhone}
                    onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                    placeholder="+237 6XX XX XX XX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#14162B] mb-1">Ville</label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#14162B] mb-1">Devise</label>
                    <select
                      value={form.currency}
                      onChange={(e) => setForm({ ...form, currency: e.target.value })}
                      className="w-full px-2.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.symbol}>
                          {c.code} ({c.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-xs font-bold text-[#D1435B] flex items-center gap-1.5">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  {error}
                </p>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={goNextFromInfo}
                  className="px-6 py-3 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  Choisir un forfait
                  <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {PLANS.map((plan) => {
                  const active = form.plan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setForm({ ...form, plan: plan.id })}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        active
                          ? 'bg-[#14162B] text-white border-[#14162B] shadow-lg'
                          : 'bg-[#F6F7FC] text-[#14162B] border-[#E2E5F0] hover:border-[#474AF0]'
                      }`}
                    >
                      <div>
                        <span className={`text-[10px] font-black uppercase ${active ? 'text-[#5EDAD0]' : 'text-[#474AF0]'}`}>
                          {plan.tagline}
                        </span>
                        <h4 className="text-lg font-black mt-1">{plan.name}</h4>
                        <p className="text-2xl font-black mt-2 tabular-nums">
                          {plan.price === 0 ? '0' : formatMoney(plan.price, 'FCFA')}
                          {plan.price === 0 && <span className="text-xs font-bold ml-1">FCFA</span>}
                        </p>
                        <p className={`text-[11px] ${active ? 'text-white/65' : 'text-[#5A607F]'}`}>par mois</p>
                        <ul className="mt-4 space-y-1.5 text-xs">
                          {plan.perks.map((p) => (
                            <li key={p} className="flex items-start gap-2">
                              <i className={`fa-solid fa-check mt-0.5 ${active ? 'text-[#5EDAD0]' : 'text-[#0F9B8E]'}`} aria-hidden="true" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E5F0] text-xs font-bold text-[#5A607F] hover:text-[#14162B] cursor-pointer"
                >
                  <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true" />
                  Retour
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-6 py-3 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  Passer au paiement
                  <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-[#14162B] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#BFC2FC] font-bold">Nouvelle instance dédiée</p>
                  <p className="text-lg font-black">{form.name}</p>
                  <p className="text-xs text-white/70">Forfait {selectedPlan.name} · {form.city}, {form.country}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/60">Montant mensuel</p>
                  <p className="text-2xl font-black text-[#5EDAD0] tabular-nums">
                    {formatMoney(selectedPlan.price, 'FCFA')}
                  </p>
                </div>
              </div>

              {selectedPlan.price > 0 && (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    {['Orange Money', 'MTN MoMo', 'Carte bancaire'].map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setForm({ ...form, paymentMethod: pm })}
                        className={`p-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          form.paymentMethod === pm
                            ? 'bg-[#EEF0FF] border-[#474AF0] text-[#2B2EC0]'
                            : 'bg-white border-[#E2E5F0] text-[#5A607F]'
                        }`}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>

                  <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div className="p-2 bg-white rounded-xl border border-[#CFD2FB] shrink-0">
                      <QrCodeImg value={paymentQr} size={96} darkColor="#14162B" alt="QR abonnement" />
                    </div>
                    <div className="text-xs text-[#5A607F] space-y-1">
                      <p className="font-bold text-[#14162B]">Paiement simulé ({form.paymentMethod})</p>
                      <p>
                        En validant ci-dessous, une instance isolée est immédiatement créée pour{' '}
                        <strong className="text-[#14162B]">{form.name}</strong> avec ses tables, sa carte, ses
                        utilisateurs et son paramétrage TVA / QR code.
                      </p>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E5F0] text-xs font-bold text-[#5A607F] hover:text-[#14162B] cursor-pointer"
                >
                  <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true" />
                  Retour
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#0F9B8E] hover:bg-[#0A7A70] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  <i className="fa-solid fa-rocket" aria-hidden="true" />
                  {selectedPlan.price === 0 ? 'Créer mon espace gratuit' : 'Simuler le paiement & activer'}
                </button>
              </div>
            </div>
          )}
        </form>
      </motion.div>
    </div>
  );
}
