'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import QRCode from 'qrcode';
import { BillingSettings, DEFAULT_MENU_BADGES, useStore } from '@/store/useStore';
import { computeTotals, CURRENCIES, formatMoney } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';
import InstitutionLogo from '@/components/InstitutionLogo';

const PRESET_LOGOS = [
  { label: 'Bistro', url: '/images/logos/bistro.jpg' },
  { label: 'Cave à vin', url: '/images/logos/cave.svg' },
  { label: 'SkyBar', url: '/images/logos/skybar.jpg' },
  { label: 'Snack', url: '/images/logos/snack.jpg' },
];

const Billing3DViewer = dynamic(() => import('@/components/Billing3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[360px] rounded-2xl bg-[#EEF0FF] border border-[#CFD2FB] flex flex-col items-center justify-center gap-2 text-[#474AF0]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-[#5A607F]">Chargement de la facture 3D...</span>
    </div>
  ),
});

export default function AdminSettings() {
  const { billingSettings, tables, activeTenantId, updateBillingSettings, showToast } = useStore();
  const [draft, setDraft] = useState<BillingSettings>({
    ...billingSettings,
    menuBadges:
      billingSettings.menuBadges && billingSettings.menuBadges.length > 0
        ? billingSettings.menuBadges
        : [...DEFAULT_MENU_BADGES],
  });
  const [newBadgeInput, setNewBadgeInput] = useState('');
  const [qrTableId, setQrTableId] = useState<string>(tables[0]?.id || 'T1');
  const [previewMode, setPreviewMode] = useState<'2d' | '3d'>('2d');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft({
      ...billingSettings,
      menuBadges:
        billingSettings.menuBadges && billingSettings.menuBadges.length > 0
          ? billingSettings.menuBadges
          : [...DEFAULT_MENU_BADGES],
    });
  }, [activeTenantId, billingSettings]);

  const currentBadges =
    draft.menuBadges && draft.menuBadges.length > 0 ? draft.menuBadges : DEFAULT_MENU_BADGES;

  const handleAddBadge = () => {
    const clean = newBadgeInput.trim();
    if (!clean) return;
    if (currentBadges.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      showToast('Ce badge existe déjà dans la liste.', 'warning');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      menuBadges: [...currentBadges, clean],
    }));
    setNewBadgeInput('');
  };

  const handleUpdateBadgeAt = (idx: number, val: string) => {
    const next = [...currentBadges];
    next[idx] = val;
    setDraft((prev) => ({ ...prev, menuBadges: next }));
  };

  const handleRemoveBadgeAt = (idx: number) => {
    if (currentBadges.length <= 1) {
      showToast('Conservez au moins un badge disponible.', 'warning');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      menuBadges: currentBadges.filter((_, i) => i !== idx),
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Logo trop volumineux (max 4 Mo)', 'warning');
      return;
    }
    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Lecture impossible'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        setDraft((prev) => ({ ...prev, logoUrl: data.url }));
      } else {
        setDraft((prev) => ({ ...prev, logoUrl: dataUrl }));
      }
      showToast('Logo importé ! Cliquez sur Enregistrer pour publier.', 'success');
    } catch {
      showToast("Erreur lors de l'import du logo", 'warning');
    } finally {
      setUploadingLogo(false);
    }
  };

  const previewTotals = computeTotals({
    subtotal: 12500,
    discountRate: draft.defaultDiscountRate,
    vatEnabled: draft.vatEnabled,
    vatRate: draft.vatRate,
    vatIncluded: draft.vatIncluded,
    serviceChargeRate: draft.serviceChargeRate,
    currency: draft.currency,
  });

  const sampleInvoiceId = `${draft.invoicePrefix || 'TB'}-${draft.nextInvoiceNumber || 1001}`;
  const tableQrValue = `${draft.qrBaseUrl || 'https://tableox.app'}/menu?table=${encodeURIComponent(qrTableId)}`;
  const invoiceQrValue =
    draft.qrMode === 'menu'
      ? tableQrValue
      : draft.qrMode === 'payment'
        ? `${draft.qrBaseUrl || 'https://tableox.app'}/pay/${sampleInvoiceId}?amount=${previewTotals.total}`
        : `${draft.qrBaseUrl || 'https://tableox.app'}/receipt/${sampleInvoiceId}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateBillingSettings(draft);
  };

  const downloadQr = async (text: string, fileName: string) => {
    try {
      const url = await QRCode.toDataURL(text, {
        width: 512,
        margin: 2,
        color: { dark: '#14162B', light: '#FFFFFF' },
      });
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}.png`;
      a.click();
      showToast(`QR Code ${fileName}.png téléchargé`, 'success');
    } catch {
      showToast('Erreur lors de la génération du QR Code', 'warning');
    }
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left Configuration Form */}
      <div className="xl:col-span-7 space-y-6">
        {/* Institution Identity */}
        <section className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#EEF0FF]">
            <InstitutionLogo
              logoUrl={draft.logoUrl}
              name={draft.institutionName || 'Établissement'}
              sizeClass="w-11 h-11"
            />
            <div>
              <h3 className="text-base font-black text-[#14162B]">Identité & logo de l’établissement</h3>
              <p className="text-xs text-[#5A607F]">Logo et informations affichés dans votre espace, votre carte et vos factures.</p>
            </div>
          </div>

          <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <InstitutionLogo
              logoUrl={draft.logoUrl}
              name={draft.institutionName || 'Établissement'}
              sizeClass="w-16 h-16"
              roundedClass="rounded-2xl"
              className="shadow-xs"
            />
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <i className={`fa-solid ${uploadingLogo ? 'fa-spinner fa-spin' : 'fa-upload'}`} aria-hidden="true" />
                  <span>{uploadingLogo ? 'Envoi…' : 'Importer un logo'}</span>
                </button>
                <div className="flex items-center gap-1.5">
                  {PRESET_LOGOS.map((preset) => {
                    const active = draft.logoUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setDraft({ ...draft, logoUrl: preset.url })}
                        title={`Utiliser le logo ${preset.label}`}
                        className={`w-9 h-9 rounded-xl overflow-hidden border-2 bg-white transition-all cursor-pointer ${
                          active ? 'border-[#474AF0] scale-105' : 'border-[#E2E5F0] hover:border-[#474AF0]/60'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-0.5"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
              <input
                type="text"
                value={draft.logoUrl || ''}
                onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                placeholder="Ou collez une URL de logo (https://… ou /images/logos/bistro.jpg)"
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CFD2FB] text-xs font-mono outline-none focus:border-[#474AF0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Nom commercial</label>
              <input
                type="text"
                value={draft.institutionName}
                onChange={(e) => setDraft({ ...draft, institutionName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Raison sociale</label>
              <input
                type="text"
                value={draft.legalName}
                onChange={(e) => setDraft({ ...draft, legalName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Numéro fiscal (NIU / RCCM / NIF)</label>
              <input
                type="text"
                value={draft.taxId}
                onChange={(e) => setDraft({ ...draft, taxId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-mono outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Téléphone</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#14162B] mb-1">Adresse complète</label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
              />
            </div>
          </div>
        </section>

        {/* Taxes, Currency & Invoice Numbering */}
        <section className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#EEF0FF]">
            <span className="w-9 h-9 rounded-xl bg-[#E6F6F4] text-[#0F9B8E] inline-flex items-center justify-center">
              <i className="fa-solid fa-file-invoice-dollar" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#14162B]">Facturation, TVA & numérotation</h3>
              <p className="text-xs text-[#5A607F]">Adaptez la fiscalité, la devise, les remises et le format de vos numéros de facture.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Devise</label>
              <select
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
              >
                {(['Afrique centrale (CEMAC)', 'Afrique de l’Ouest (UEMOA & CEDEAO)', 'Autres marchés africains', 'International'] as const).map((region) => (
                  <optgroup key={region} label={region}>
                    {CURRENCIES.filter((c) => c.region === region).map((c) => (
                      <option key={c.code} value={c.symbol}>
                        {c.code} · {c.symbol}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Préfixe facture</label>
              <input
                type="text"
                maxLength={8}
                value={draft.invoicePrefix}
                onChange={(e) => setDraft({ ...draft, invoicePrefix: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-mono outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Prochain numéro</label>
              <input
                type="number"
                min={1}
                value={draft.nextInvoiceNumber}
                onChange={(e) => setDraft({ ...draft, nextInvoiceNumber: parseInt(e.target.value, 10) || 1 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-mono tabular-nums outline-none focus:border-[#474AF0]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#14162B] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.vatEnabled}
                onChange={(e) => setDraft({ ...draft, vatEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#474AF0]"
              />
              Activer la TVA
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#14162B] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.vatIncluded}
                disabled={!draft.vatEnabled}
                onChange={(e) => setDraft({ ...draft, vatIncluded: e.target.checked })}
                className="w-4 h-4 accent-[#474AF0]"
              />
              Prix affichés TTC (TVA incluse)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Taux de TVA (%)</label>
              <input
                type="number"
                step="0.05"
                min={0}
                max={40}
                disabled={!draft.vatEnabled}
                value={draft.vatRate}
                onChange={(e) => setDraft({ ...draft, vatRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm tabular-nums outline-none focus:border-[#474AF0] disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Frais de service (%)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={25}
                value={draft.serviceChargeRate}
                onChange={(e) => setDraft({ ...draft, serviceChargeRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm tabular-nums outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Remise par défaut (%)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={draft.defaultDiscountRate}
                onChange={(e) => setDraft({ ...draft, defaultDiscountRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm tabular-nums outline-none focus:border-[#474AF0]"
              />
            </div>
          </div>

          {/* Accepted Payment Methods */}
          <div>
            <p className="text-xs font-bold text-[#14162B] mb-2">Moyens de paiement autorisés</p>
            <div className="flex flex-wrap gap-3">
              {(
                [
                  { key: 'mobile', label: 'Mobile Money', icon: 'fa-solid fa-mobile-screen' },
                  { key: 'cash', label: 'Espèces', icon: 'fa-solid fa-money-bill-wave' },
                  { key: 'card', label: 'Carte bancaire', icon: 'fa-regular fa-credit-card' },
                ] as const
              ).map((pm) => {
                const active = draft.acceptedPayments[pm.key];
                return (
                  <button
                    key={pm.key}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        acceptedPayments: { ...draft.acceptedPayments, [pm.key]: !active },
                      })
                    }
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF0FF] border-[#474AF0] text-[#2B2EC0]'
                        : 'bg-white border-[#E2E5F0] text-[#5A607F]'
                    }`}
                  >
                    <i className={pm.icon} aria-hidden="true" />
                    {pm.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#14162B] mb-1">Message de pied de facture</label>
            <textarea
              rows={2}
              value={draft.receiptFooter}
              onChange={(e) => setDraft({ ...draft, receiptFooter: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0] resize-none"
            />
          </div>
        </section>

        {/* Menu Badges Configuration */}
        <section className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EEF0FF] flex-wrap">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center">
                <i className="fa-solid fa-tags" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-black text-[#14162B]">Mentions & badges des menus</h3>
                <p className="text-xs text-[#5A607F]">
                  Personnalisez les libellés affichés sur les fiches plats (ex : Spécialité du chef, Recommandé).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, menuBadges: [...DEFAULT_MENU_BADGES] })}
              className="text-xs font-bold text-[#0F9B8E] hover:text-[#0A7A70] cursor-pointer inline-flex items-center gap-1"
            >
              <i className="fa-solid fa-rotate-left text-[10px]" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentBadges.map((badge, idx) => (
              <div
                key={`badge-${idx}`}
                className="flex items-center gap-2 bg-[#F6F7FC] border border-[#E2E5F0] rounded-xl px-3 py-1.5"
              >
                <i className="fa-solid fa-award text-xs text-[#474AF0] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => handleUpdateBadgeAt(idx, e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-xs font-bold text-[#14162B] outline-none"
                  aria-label={`Libellé du badge ${idx + 1}`}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveBadgeAt(idx)}
                  className="w-6 h-6 rounded-lg text-[#B63249] hover:bg-[#FCEEF1] inline-flex items-center justify-center cursor-pointer shrink-0"
                  aria-label={`Supprimer ${badge}`}
                >
                  <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newBadgeInput}
              onChange={(e) => setNewBadgeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddBadge();
                }
              }}
              placeholder="Ajouter une mention (ex : Plat du jour)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
            />
            <button
              type="button"
              onClick={handleAddBadge}
              className="px-4 py-2.5 rounded-xl bg-[#0F9B8E] hover:bg-[#0A7A70] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
              <span>Ajouter un badge</span>
            </button>
          </div>
        </section>

        {/* QR Code Configuration */}
        <section className="bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#EEF0FF]">
            <span className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center">
              <i className="fa-solid fa-qrcode" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#14162B]">Configuration des QR Codes</h3>
              <p className="text-xs text-[#5A607F]">Personnalisez le contenu encodé sur les reçus et les chevalets de table.</p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#14162B] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showQrOnReceipt}
              onChange={(e) => setDraft({ ...draft, showQrOnReceipt: e.target.checked })}
              className="w-4 h-4 accent-[#474AF0]"
            />
            Afficher le QR Code automatiquement sur chaque reçu
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">URL de base de votre domaine</label>
              <input
                type="url"
                value={draft.qrBaseUrl}
                onChange={(e) => setDraft({ ...draft, qrBaseUrl: e.target.value })}
                placeholder="https://votre-domaine.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-mono outline-none focus:border-[#474AF0]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#14162B] mb-1">Type de QR Code sur facture</label>
              <select
                value={draft.qrMode}
                onChange={(e) => setDraft({ ...draft, qrMode: e.target.value as BillingSettings['qrMode'] })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
              >
                <option value="invoice">Lien vers le reçu numérique</option>
                <option value="menu">Accès direct au menu de la table</option>
                <option value="payment">Lien de paiement rapide</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              Enregistrer tous les paramètres
            </button>
          </div>
        </section>
      </div>

      {/* Right Live Receipt & Table QR Generator */}
      <div className="xl:col-span-5 space-y-6">
        {/* Live Receipt Preview */}
        <div className="bg-white border border-[#E2E5F0] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EEF0FF] flex items-center justify-between gap-2">
            <span className="text-xs font-black text-[#14162B] uppercase tracking-wider">Aperçu facture</span>
            <div className="flex items-center gap-1 p-0.5 bg-[#EEF0FF] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewMode('2d')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  previewMode === '2d' ? 'bg-white text-[#474AF0] shadow-xs' : 'text-[#5A607F]'
                }`}
              >
                2D
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('3d')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 ${
                  previewMode === '3d' ? 'bg-white text-[#474AF0] shadow-xs' : 'text-[#5A607F]'
                }`}
              >
                <i className="fa-solid fa-cube text-[10px]" aria-hidden="true" />
                3D
              </button>
            </div>
          </div>

          <div className="p-5">
            {previewMode === '3d' ? (
              <Billing3DViewer
                institutionName={draft.institutionName || 'Établissement'}
                invoiceId={sampleInvoiceId}
                totalAmount={previewTotals.total}
                currency={draft.currency}
                vatLabel={draft.vatEnabled ? `TVA ${draft.vatRate}%${draft.vatIncluded ? ' incl.' : ''}` : 'TVA exonérée'}
                tableLabel={qrTableId}
                heightClass="h-[360px]"
              />
            ) : (
            <div className="rounded-xl overflow-hidden border border-[#CFD2FB]">
              <div className="bg-[#14162B] text-white p-4 text-center relative flex flex-col items-center">
                <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                <InstitutionLogo
                  logoUrl={draft.logoUrl}
                  name={draft.institutionName || 'Établissement'}
                  sizeClass="w-11 h-11"
                  roundedClass="rounded-xl"
                  className="mb-2 border-white/20"
                />
                <p className="text-sm font-black">{draft.institutionName || 'Établissement'}</p>
                <p className="text-[11px] text-white/60">{draft.address}</p>
                <p className="text-[10px] font-mono text-[#B2B5F8] mt-1">
                  #{sampleInvoiceId} · NIF {draft.taxId}
                </p>
              </div>
              <div className="p-4 bg-[#F6F7FC] space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-[#5A607F]">
                  <span>Sous-total exemple</span>
                  <span className="tabular-nums text-[#14162B] font-bold">
                    {formatMoney(previewTotals.subtotal, draft.currency)}
                  </span>
                </div>
                {previewTotals.discount > 0 && (
                  <div className="flex justify-between text-[#0F9B8E]">
                    <span>Remise ({draft.defaultDiscountRate}%)</span>
                    <span className="tabular-nums">- {formatMoney(previewTotals.discount, draft.currency)}</span>
                  </div>
                )}
                {previewTotals.serviceCharge > 0 && (
                  <div className="flex justify-between text-[#5A607F]">
                    <span>Service ({draft.serviceChargeRate}%)</span>
                    <span className="tabular-nums">+ {formatMoney(previewTotals.serviceCharge, draft.currency)}</span>
                  </div>
                )}
                {draft.vatEnabled && (
                  <div className="flex justify-between text-[#5A607F]">
                    <span>
                      TVA {draft.vatRate}%{draft.vatIncluded ? ' incl.' : ''}
                    </span>
                    <span className="tabular-nums">{formatMoney(previewTotals.tax, draft.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 mt-2 border-t border-[#A8ACFA] text-sm font-black">
                  <span className="text-[#14162B]">TOTAL</span>
                  <span className="text-[#474AF0] tabular-nums">
                    {formatMoney(previewTotals.total, draft.currency)}
                  </span>
                </div>
              </div>
              {draft.showQrOnReceipt && (
                <div className="p-4 bg-white border-t border-dashed border-[#A8ACFA] flex flex-col items-center gap-2 text-center">
                  <QrCodeImg value={invoiceQrValue} size={112} darkColor="#14162B" alt="Aperçu QR facture" />
                  <p className="text-[11px] text-[#5A607F] max-w-[230px]">{draft.receiptFooter}</p>
                </div>
              )}
            </div>
            )}
          </div>
        </div>

        {/* Dedicated Table QR Code Generator */}
        <div className="bg-white border border-[#E2E5F0] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-black text-[#14162B]">Générateur QR par table</h4>
              <p className="text-xs text-[#5A607F]">Téléchargez le QR Code prêt à poser sur chaque table.</p>
            </div>
          </div>

          <select
            value={qrTableId}
            onChange={(e) => setQrTableId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-bold bg-[#F6F7FC] outline-none focus:border-[#474AF0]"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} - {t.zone} ({t.seats} places)
              </option>
            ))}
          </select>

          <div className="bg-[#F6F7FC] border border-[#CFD2FB] rounded-xl p-5 flex flex-col items-center gap-3 text-center">
            <div className="bg-white p-3 rounded-2xl border border-[#E2E5F0] shadow-xs">
              <QrCodeImg value={tableQrValue} size={148} darkColor="#14162B" alt={`QR Code ${qrTableId}`} />
            </div>
            <div>
              <p className="font-black text-[#14162B] text-sm">{draft.institutionName} · {qrTableId}</p>
              <p className="text-[11px] text-[#5A607F] font-mono break-all mt-0.5">{tableQrValue}</p>
            </div>
            <button
              type="button"
              onClick={() => downloadQr(tableQrValue, `QR-${draft.institutionName.replace(/\s+/g, '_')}-${qrTableId}`)}
              className="px-4 py-2.5 rounded-xl bg-[#0F9B8E] hover:bg-[#0A7A70] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <i className="fa-solid fa-download" aria-hidden="true" />
              Télécharger PNG (Haute qualité)
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
