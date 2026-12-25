'use client';

import { useState } from 'react';
import QRCode from 'qrcode';
import { BillingSettings, useStore } from '@/store/useStore';
import { computeTotals, formatMoney } from '@/lib/format';
import QrCodeImg from '@/components/QrCodeImg';

export default function AdminSettings() {
  const { billingSettings, tables, updateBillingSettings, showToast } = useStore();
  const [draft, setDraft] = useState<BillingSettings>(billingSettings);
  const [qrTableId, setQrTableId] = useState<string>(tables[0]?.id || 'T1');

  const previewTotals = computeTotals({
    subtotal: 12500,
    discountRate: draft.defaultDiscountRate,
    vatEnabled: draft.vatEnabled,
    vatRate: draft.vatRate,
    vatIncluded: draft.vatIncluded,
    serviceChargeRate: draft.serviceChargeRate,
  });

  const sampleInvoiceId = `${draft.invoicePrefix || 'TB'}-${draft.nextInvoiceNumber || 1001}`;
  const tableQrValue = `${draft.qrBaseUrl || 'https://tableo.app'}/menu?table=${encodeURIComponent(qrTableId)}`;
  const invoiceQrValue =
    draft.qrMode === 'menu'
      ? tableQrValue
      : draft.qrMode === 'payment'
        ? `${draft.qrBaseUrl || 'https://tableo.app'}/pay/${sampleInvoiceId}?amount=${previewTotals.total}`
        : `${draft.qrBaseUrl || 'https://tableo.app'}/receipt/${sampleInvoiceId}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateBillingSettings(draft);
  };

  const downloadQr = async (text: string, fileName: string) => {
    try {
      const url = await QRCode.toDataURL(text, {
        width: 512,
        margin: 2,
        color: { dark: '#1F1830', light: '#FFFFFF' },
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
        <section className="bg-white border border-[#EAE5F3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#F2EDFC]">
            <span className="w-9 h-9 rounded-xl bg-[#F2EDFC] text-[#7C5CBF] inline-flex items-center justify-center">
              <i className="fa-solid fa-building" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#1F1830]">Identité de l’établissement</h3>
              <p className="text-xs text-[#655B7A]">Informations affichées sur les factures, reçus et tickets clients.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Nom commercial</label>
              <input
                type="text"
                value={draft.institutionName}
                onChange={(e) => setDraft({ ...draft, institutionName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Raison sociale</label>
              <input
                type="text"
                value={draft.legalName}
                onChange={(e) => setDraft({ ...draft, legalName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Numéro fiscal (NIF / SIRET / RCCM)</label>
              <input
                type="text"
                value={draft.taxId}
                onChange={(e) => setDraft({ ...draft, taxId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm font-mono outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Téléphone</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Adresse complète</label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
              />
            </div>
          </div>
        </section>

        {/* Taxes, Currency & Invoice Numbering */}
        <section className="bg-white border border-[#EAE5F3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#F2EDFC]">
            <span className="w-9 h-9 rounded-xl bg-[#E8F7F4] text-[#0E9F84] inline-flex items-center justify-center">
              <i className="fa-solid fa-file-invoice-dollar" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#1F1830]">Facturation, TVA & numérotation</h3>
              <p className="text-xs text-[#655B7A]">Adaptez la fiscalité, la devise, les remises et le format de vos numéros de facture.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Devise</label>
              <select
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3DBF4] text-sm bg-white outline-none focus:border-[#7C5CBF]"
              >
                <option value="FCFA">FCFA (XAF)</option>
                <option value="€">Euro (€)</option>
                <option value="$">Dollar ($)</option>
                <option value="MAD">Dirham (MAD)</option>
                <option value="CHF">Franc suisse (CHF)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Préfixe facture</label>
              <input
                type="text"
                maxLength={8}
                value={draft.invoicePrefix}
                onChange={(e) => setDraft({ ...draft, invoicePrefix: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm font-mono outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Prochain numéro</label>
              <input
                type="number"
                min={1}
                value={draft.nextInvoiceNumber}
                onChange={(e) => setDraft({ ...draft, nextInvoiceNumber: parseInt(e.target.value, 10) || 1 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm font-mono tabular-nums outline-none focus:border-[#7C5CBF]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#1F1830] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.vatEnabled}
                onChange={(e) => setDraft({ ...draft, vatEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#7C5CBF]"
              />
              Activer la TVA
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#1F1830] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.vatIncluded}
                disabled={!draft.vatEnabled}
                onChange={(e) => setDraft({ ...draft, vatIncluded: e.target.checked })}
                className="w-4 h-4 accent-[#7C5CBF]"
              />
              Prix affichés TTC (TVA incluse)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Taux de TVA (%)</label>
              <input
                type="number"
                step="0.05"
                min={0}
                max={40}
                disabled={!draft.vatEnabled}
                value={draft.vatRate}
                onChange={(e) => setDraft({ ...draft, vatRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm tabular-nums outline-none focus:border-[#7C5CBF] disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Frais de service (%)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={25}
                value={draft.serviceChargeRate}
                onChange={(e) => setDraft({ ...draft, serviceChargeRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm tabular-nums outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Remise par défaut (%)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={draft.defaultDiscountRate}
                onChange={(e) => setDraft({ ...draft, defaultDiscountRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm tabular-nums outline-none focus:border-[#7C5CBF]"
              />
            </div>
          </div>

          {/* Accepted Payment Methods */}
          <div>
            <p className="text-xs font-bold text-[#1F1830] mb-2">Moyens de paiement autorisés</p>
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
                        ? 'bg-[#F2EDFC] border-[#7C5CBF] text-[#5B3E9E]'
                        : 'bg-white border-[#EAE5F3] text-[#655B7A]'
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
            <label className="block text-xs font-bold text-[#1F1830] mb-1">Message de pied de facture</label>
            <textarea
              rows={2}
              value={draft.receiptFooter}
              onChange={(e) => setDraft({ ...draft, receiptFooter: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF] resize-none"
            />
          </div>
        </section>

        {/* QR Code Configuration */}
        <section className="bg-white border border-[#EAE5F3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#F2EDFC]">
            <span className="w-9 h-9 rounded-xl bg-[#F2EDFC] text-[#7C5CBF] inline-flex items-center justify-center">
              <i className="fa-solid fa-qrcode" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-black text-[#1F1830]">Configuration des QR Codes</h3>
              <p className="text-xs text-[#655B7A]">Personnalisez le contenu encodé sur les reçus et les chevalets de table.</p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#1F1830] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showQrOnReceipt}
              onChange={(e) => setDraft({ ...draft, showQrOnReceipt: e.target.checked })}
              className="w-4 h-4 accent-[#7C5CBF]"
            />
            Afficher le QR Code automatiquement sur chaque reçu
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">URL de base de votre domaine</label>
              <input
                type="url"
                value={draft.qrBaseUrl}
                onChange={(e) => setDraft({ ...draft, qrBaseUrl: e.target.value })}
                placeholder="https://votre-domaine.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm font-mono outline-none focus:border-[#7C5CBF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1F1830] mb-1">Type de QR Code sur facture</label>
              <select
                value={draft.qrMode}
                onChange={(e) => setDraft({ ...draft, qrMode: e.target.value as BillingSettings['qrMode'] })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3DBF4] text-sm bg-white outline-none focus:border-[#7C5CBF]"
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
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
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
        <div className="bg-white border border-[#EAE5F3] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#F2EDFC] flex items-center justify-between">
            <span className="text-xs font-black text-[#1F1830] uppercase tracking-wider">Aperçu facture en direct</span>
            <span className="text-xs font-bold text-[#0E9F84]">Synchronisé</span>
          </div>

          <div className="p-5">
            <div className="rounded-xl overflow-hidden border border-[#E3DBF4]">
              <div className="bg-[#1F1830] text-white p-4 text-center relative">
                <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                <p className="text-sm font-black">{draft.institutionName || 'Établissement'}</p>
                <p className="text-[11px] text-white/60">{draft.address}</p>
                <p className="text-[10px] font-mono text-[#C8B8EE] mt-1">
                  #{sampleInvoiceId} · NIF {draft.taxId}
                </p>
              </div>
              <div className="p-4 bg-[#FAF9FD] space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-[#655B7A]">
                  <span>Sous-total exemple</span>
                  <span className="tabular-nums text-[#1F1830] font-bold">
                    {formatMoney(previewTotals.subtotal, draft.currency)}
                  </span>
                </div>
                {previewTotals.discount > 0 && (
                  <div className="flex justify-between text-[#0E9F84]">
                    <span>Remise ({draft.defaultDiscountRate}%)</span>
                    <span className="tabular-nums">- {formatMoney(previewTotals.discount, draft.currency)}</span>
                  </div>
                )}
                {previewTotals.serviceCharge > 0 && (
                  <div className="flex justify-between text-[#655B7A]">
                    <span>Service ({draft.serviceChargeRate}%)</span>
                    <span className="tabular-nums">+ {formatMoney(previewTotals.serviceCharge, draft.currency)}</span>
                  </div>
                )}
                {draft.vatEnabled && (
                  <div className="flex justify-between text-[#655B7A]">
                    <span>
                      TVA {draft.vatRate}%{draft.vatIncluded ? ' incl.' : ''}
                    </span>
                    <span className="tabular-nums">{formatMoney(previewTotals.tax, draft.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 mt-2 border-t border-[#D8CEF0] text-sm font-black">
                  <span className="text-[#1F1830]">TOTAL</span>
                  <span className="text-[#7C5CBF] tabular-nums">
                    {formatMoney(previewTotals.total, draft.currency)}
                  </span>
                </div>
              </div>
              {draft.showQrOnReceipt && (
                <div className="p-4 bg-white border-t border-dashed border-[#D8CEF0] flex flex-col items-center gap-2 text-center">
                  <QrCodeImg value={invoiceQrValue} size={112} darkColor="#1F1830" alt="Aperçu QR facture" />
                  <p className="text-[11px] text-[#655B7A] max-w-[230px]">{draft.receiptFooter}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dedicated Table QR Code Generator */}
        <div className="bg-white border border-[#EAE5F3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-black text-[#1F1830]">Générateur QR par table</h4>
              <p className="text-xs text-[#655B7A]">Téléchargez le QR Code prêt à poser sur chaque table.</p>
            </div>
          </div>

          <select
            value={qrTableId}
            onChange={(e) => setQrTableId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm font-bold bg-[#FAF9FD] outline-none focus:border-[#7C5CBF]"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} — {t.zone} ({t.seats} places)
              </option>
            ))}
          </select>

          <div className="bg-[#FAF9FD] border border-[#E3DBF4] rounded-xl p-5 flex flex-col items-center gap-3 text-center">
            <div className="bg-white p-3 rounded-2xl border border-[#EAE5F3] shadow-xs">
              <QrCodeImg value={tableQrValue} size={148} darkColor="#1F1830" alt={`QR Code ${qrTableId}`} />
            </div>
            <div>
              <p className="font-black text-[#1F1830] text-sm">{draft.institutionName} · {qrTableId}</p>
              <p className="text-[11px] text-[#655B7A] font-mono break-all mt-0.5">{tableQrValue}</p>
            </div>
            <button
              type="button"
              onClick={() => downloadQr(tableQrValue, `QR-${draft.institutionName.replace(/\s+/g, '_')}-${qrTableId}`)}
              className="px-4 py-2.5 rounded-xl bg-[#0E9F84] hover:bg-[#0A7E68] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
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
