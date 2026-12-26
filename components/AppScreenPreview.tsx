'use client';

import BrandLogo from '@/components/BrandLogo';

interface AppScreenPreviewProps {
  mode: 'client' | 'server' | 'kitchen' | 'admin';
}

export default function AppScreenPreview({ mode }: AppScreenPreviewProps) {
  if (mode === 'client') {
    return (
      <div className="w-full h-full bg-[#F6F7FC] flex flex-col overflow-hidden text-[#14162B] select-none">
        {/* Real Client Tablet Header */}
        <div className="h-10 px-3 bg-white border-b border-[#E2E5F0] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-bold text-[#5A607F] inline-flex items-center gap-1">
              <i className="fa-solid fa-arrow-left text-[8px]" aria-hidden="true" />
              Retour
            </span>
            <span className="scale-[0.68] origin-left -mr-4">
              <BrandLogo size="sm" />
            </span>
            <span className="text-[10px] font-black text-[#474AF0] bg-[#EEF0FF] px-2 py-0.5 rounded-md whitespace-nowrap">
              Table T5
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[9px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-[#14162B] text-white">Carte 3D</span>
            <span className="px-2 py-0.5 rounded-md bg-[#EEF0FF] text-[#5A607F]">Grille</span>
          </div>
        </div>

        {/* Main split: 3D Menu + Private Cart */}
        <div className="flex-1 grid grid-cols-12 min-h-0">
          <div className="col-span-8 p-3 flex flex-col gap-2.5 overflow-hidden">
            {/* Categories */}
            <div className="flex items-center gap-1.5 text-[9px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-[#474AF0] text-white">Tous</span>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2E5F0] text-[#5A607F]">Grillades</span>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2E5F0] text-[#5A607F]">Boissons</span>
              <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-white border border-[#E2E5F0] text-[#5A607F]">Desserts</span>
            </div>

            {/* Editorial 3D Menu Preview */}
            <div className="flex-1 bg-white rounded-xl border border-[#E2E5F0] p-3 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[7px] font-black uppercase tracking-[0.18em] text-[#474AF0]">La Carte</p>
                  <p className="text-sm font-black leading-tight text-[#14162B]">TableoX Bistro</p>
                  <p className="text-[8px] text-[#5A607F] mt-0.5">Glissez une assiette sur Ma commande</p>
                </div>
                <div className="w-12 h-12 rounded-full p-0.5 bg-white shadow-md border border-[#E2E5F0] shrink-0 overflow-hidden">
                  <img
                    src="/images/item_poulet_braise.jpg"
                    alt="Poulet braisé"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EAEDF7]">
                {[
                  { img: '/images/item_risotto_gambas.jpg', name: 'Risotto Gambas', price: '6 500 F' },
                  { img: '/images/item_cotes_agneau.jpg', name: 'Côtes d’Agneau', price: '5 500 F' },
                ].map((dish) => (
                  <div key={dish.name} className="flex items-center gap-2">
                    <div className="w-11 h-11 rounded-full p-0.5 bg-white shadow-md border border-[#E2E5F0] shrink-0 overflow-hidden">
                      <img src={dish.img} alt={dish.name} className="w-full h-full object-cover rounded-full" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black truncate text-[#14162B]">{dish.name}</p>
                      <p className="text-[8px] font-bold text-[#474AF0] tabular-nums">{dish.price}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAEDF7]">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                    <img src="/images/item_cocktail_ambre.jpg" alt="Cocktail ambré" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[8px] font-bold truncate">Cocktail Ambré Romarin</span>
                </div>
                <span className="text-[8px] font-black text-[#0F9B8E] bg-[#E6F6F4] px-2 py-0.5 rounded-full whitespace-nowrap">
                  + 2 200 F
                </span>
              </div>
            </div>
          </div>

          {/* Right Cart Sidebar */}
          <div className="col-span-4 bg-white border-l border-[#E2E5F0] p-2.5 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-[#14162B]">Ma commande</p>
              <p className="text-[8px] text-[#5A607F] font-bold mb-2">Table T5 · 2 convives</p>
              <div className="space-y-1.5">
                {[
                  { n: '1× Risotto Gambas', p: '6 500 F' },
                  { n: '2× Cocktail Ambré', p: '4 400 F' },
                ].map((it) => (
                  <div key={it.n} className="p-1.5 rounded-lg bg-[#F6F7FC] border border-[#E2E5F0]">
                    <p className="text-[8px] font-bold text-[#14162B] truncate">{it.n}</p>
                    <p className="text-[8px] font-black text-[#474AF0] tabular-nums">{it.p}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E5F0] space-y-1.5">
              <div className="flex items-center justify-between text-[9px]">
                <span className="text-[#5A607F] font-bold">Total TTC</span>
                <span className="font-black text-[#14162B] tabular-nums">10 900 F</span>
              </div>
              <div className="w-full py-1.5 rounded-lg bg-[#474AF0] text-white text-[9px] font-bold text-center">
                Envoyer en cuisine
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'server') {
    return (
      <div className="w-full h-full bg-[#F6F7FC] flex flex-col overflow-hidden text-[#14162B] select-none">
        <div className="h-10 px-3 bg-white border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#0F9B8E] text-white inline-flex items-center justify-center text-[10px]">
              <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-black">Espace Serveur & TPE</span>
          </div>
          <span className="text-[9px] font-bold text-[#0F9B8E] bg-[#E6F6F4] px-2 py-0.5 rounded-full">
            3 disponibles
          </span>
        </div>

        <div className="flex-1 p-3 grid grid-cols-12 gap-2.5 min-h-0">
          {/* Assigned server orders */}
          <div className="col-span-7 space-y-2">
            {[
              { id: 'TB-2041', table: 'T3 · Salle', status: 'Prête à servir', badge: 'bg-[#0F9B8E] text-white', items: '2× Poulet Braisé, 3× Hibiscus', total: '12 600 F' },
              { id: 'TB-2042', table: 'T5 · Terrasse', status: 'Paiement reçu', badge: 'bg-[#474AF0] text-white', items: '1× Risotto, 2× Cocktail Ambré', total: '10 900 F' },
              { id: 'TB-2045', table: 'T8 · Salon VIP', status: 'En préparation', badge: 'bg-[#FEF6E4] text-[#9A6700]', items: '2× Poulet, 2× Brownie', total: '18 800 F' },
            ].map((ord) => (
              <div key={ord.id} className="bg-white border border-[#E2E5F0] rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black">#{ord.id}</span>
                    <span className="text-[9px] font-bold text-[#5A607F]">{ord.table}</span>
                  </div>
                  <p className="text-[8px] text-[#5A607F] truncate mt-0.5">{ord.items}</p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[8px] font-bold ${ord.badge}`}>
                    {ord.status}
                  </span>
                  <p className="text-[9px] font-black tabular-nums">{ord.total}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Server TPE summary */}
          <div className="col-span-5 bg-[#14162B] text-white rounded-xl p-3 flex flex-col justify-between">
            <div>
              <p className="text-[8px] font-bold text-[#B2B5F8] uppercase tracking-wider">Équipe active</p>
              <div className="mt-2 space-y-1.5">
                {[
                  { name: 'Éric Mballa', zone: 'Salle', ok: true },
                  { name: 'Clarisse Ngono', zone: 'Terrasse', ok: true },
                  { name: 'Boris Tchamba', zone: 'Salon VIP', ok: false },
                ].map((s) => (
                  <div key={s.name} className="flex items-center justify-between bg-white/10 rounded-lg px-2 py-1.5 text-[9px]">
                    <span className="font-bold truncate">{s.name}</span>
                    <span className={s.ok ? 'text-[#5EDAD0]' : 'text-[#B2B5F8]'}>
                      {s.ok ? 'Libre' : 'Occupé'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[9px]">
              <span className="text-white/70">Ticket thermique</span>
              <span className="px-2 py-1 rounded-lg bg-[#474AF0] font-bold inline-flex items-center gap-1">
                <i className="fa-solid fa-print text-[8px]" aria-hidden="true" />
                Imprimer
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'kitchen') {
    return (
      <div className="w-full h-full bg-[#0F1124] flex flex-col overflow-hidden text-white select-none">
        <div className="h-10 px-3 bg-[#191C34] border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#474AF0] inline-flex items-center justify-center text-[10px]">
              <i className="fa-solid fa-fire-burner" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-black">Écran Cuisine (KDS) & 3D</span>
          </div>
          <div className="flex items-center gap-1 text-[8px] font-bold">
            <span className="px-2 py-0.5 rounded bg-[#0F9B8E]">Cuisine 3D</span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white/75">Tickets 2D</span>
          </div>
        </div>

        <div className="flex-1 p-3 grid grid-cols-3 gap-2.5 min-h-0">
          {[
            {
              table: 'T3',
              id: '#TB-2043',
              state: 'ATTENTE',
              top: 'bg-[#D98A00]',
              items: ['[K] 2× Wrap Bœuf Grillé', '[K] 2× Côtes d’Agneau'],
              time: '3 min',
              btn: 'Démarrer',
              btnBg: 'bg-[#474AF0]',
            },
            {
              table: 'T5',
              id: '#TB-2042',
              state: 'EN PRÉPA',
              top: 'bg-[#474AF0]',
              items: ['[K] 1× Risotto Gambas', '[B] 2× Cocktail Ambré'],
              time: '8 min',
              btn: 'Marquer prête',
              btnBg: 'bg-[#0F9B8E]',
            },
            {
              table: 'T8',
              id: '#TB-2041',
              state: 'PRÊTE',
              top: 'bg-[#0F9B8E]',
              items: ['[K] 2× Poulet Braisé', '[B] 3× Hibiscus Glacé'],
              time: '12 min',
              btn: 'Assignée : Éric',
              btnBg: 'bg-[#B2B5F8] text-[#14162B]',
            },
          ].map((t) => (
            <div key={t.id} className="bg-white rounded-xl overflow-hidden flex flex-col justify-between text-[#14162B]">
              <div>
                <div className={`${t.top} text-white px-2.5 py-2 flex items-center justify-between`}>
                  <div>
                    <p className="text-xs font-black leading-none">{t.table}</p>
                    <p className="text-[7px] opacity-85 mt-0.5">{t.id}</p>
                  </div>
                  <span className="text-[7px] font-black tracking-wide">{t.state}</span>
                </div>
                <ul className="p-2.5 space-y-1.5 text-[8px] font-bold">
                  {t.items.map((line) => (
                    <li key={line} className="truncate">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-2 border-t border-[#E2E5F0] space-y-1.5">
                <p className="text-[7px] font-bold text-[#5A607F]">{t.time}</p>
                <div className={`${t.btnBg} text-white text-[8px] font-bold py-1.5 rounded-lg text-center`}>
                  {t.btn}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // admin
  return (
    <div className="w-full h-full bg-[#F6F7FC] flex overflow-hidden text-[#14162B] select-none">
      {/* Dark sidebar */}
      <div className="w-28 bg-[#14162B] text-white p-2.5 flex flex-col gap-2 shrink-0">
        <span className="text-[11px] font-black text-[#B2B5F8] px-1.5 py-1">TableoX</span>
        {[
          { l: 'Vue globale', active: false },
          { l: 'Catalogue', active: false },
          { l: 'Équipe', active: false },
          { l: 'TVA & QR', active: true },
        ].map((nav) => (
          <div
            key={nav.l}
            className={`px-2 py-1.5 rounded-lg text-[9px] font-bold ${
              nav.active ? 'bg-[#474AF0] text-white' : 'text-white/65'
            }`}
          >
            {nav.l}
          </div>
        ))}
      </div>

      {/* Main settings & analytics area */}
      <div className="flex-1 p-3 flex flex-col gap-2.5 min-w-0">
        <div className="grid grid-cols-3 gap-2">
          {[
            { k: 'CA jour', v: '148 500 F', c: 'text-[#474AF0]' },
            { k: 'TVA incl.', v: '19,25 %', c: 'text-[#0F9B8E]' },
            { k: 'Commandes', v: '42', c: 'text-[#14162B]' },
          ].map((stat) => (
            <div key={stat.k} className="bg-white border border-[#E2E5F0] rounded-xl p-2">
              <p className="text-[8px] font-bold text-[#5A607F]">{stat.k}</p>
              <p className={`text-xs font-black tabular-nums ${stat.c}`}>{stat.v}</p>
            </div>
          ))}
        </div>

        <div className="flex-1 grid grid-cols-12 gap-2.5 min-h-0">
          <div className="col-span-7 bg-white border border-[#E2E5F0] rounded-xl p-2.5 flex flex-col justify-between">
            <p className="text-[9px] font-black">Paramètres fiscaux & facturation</p>
            <div className="space-y-1.5 text-[8px]">
              <div className="flex justify-between p-1.5 rounded bg-[#F6F7FC] border border-[#E2E5F0]">
                <span className="text-[#5A607F]">Raison sociale</span>
                <span className="font-bold">TableoX Hospitality</span>
              </div>
              <div className="flex justify-between p-1.5 rounded bg-[#F6F7FC] border border-[#E2E5F0]">
                <span className="text-[#5A607F]">Mode TVA</span>
                <span className="font-bold text-[#0F9B8E]">TTC · 19,25%</span>
              </div>
              <div className="flex justify-between p-1.5 rounded bg-[#F6F7FC] border border-[#E2E5F0]">
                <span className="text-[#5A607F]">Préfixe facture</span>
                <span className="font-bold">TBX-2026</span>
              </div>
            </div>
          </div>

          <div className="col-span-5 bg-white border border-[#E2E5F0] rounded-xl p-2.5 flex flex-col items-center justify-center gap-1.5">
            <div className="w-16 h-16 rounded-lg border-2 border-[#14162B] p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5">
              <span className="bg-[#14162B] rounded-[1px]" />
              <span className="bg-transparent" />
              <span className="bg-[#14162B] rounded-[1px]" />
              <span className="bg-transparent" />
              <span className="bg-[#474AF0] rounded-[1px]" />
              <span className="bg-[#0F9B8E] rounded-[1px]" />
              <span className="bg-[#14162B] rounded-[1px]" />
              <span className="bg-[#0F9B8E] rounded-[1px]" />
              <span className="bg-[#474AF0] rounded-[1px]" />
            </div>
            <p className="text-[8px] font-black text-center">QR Table T5</p>
            <span className="text-[7px] font-bold text-[#474AF0] bg-[#EEF0FF] px-2 py-0.5 rounded-full">
              Télécharger PNG
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
