export interface CurrencyMeta {
  code: string;
  symbol: string;
  label: string;
  region: 'Afrique centrale (CEMAC)' | 'Afrique de l’Ouest (UEMOA & CEDEAO)' | 'Autres marchés africains' | 'International';
  decimals: number;
  position: 'after' | 'before';
}

export const CURRENCIES: CurrencyMeta[] = [
  // Afrique centrale (CEMAC) & Cameroun en premier
  { code: 'XAF', symbol: 'FCFA', label: 'FCFA (CEMAC · Cameroun, Gabon, Tchad, Congo, RCA, Guinée éq.)', region: 'Afrique centrale (CEMAC)', decimals: 0, position: 'after' },
  // Afrique de l'Ouest (UEMOA & CEDEAO)
  { code: 'XOF', symbol: 'FCFA (XOF)', label: 'Franc CFA UEMOA (Sénégal, Côte d’Ivoire, Mali, Burkina, Bénin, Togo, Niger, Guinée-Bissau)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 0, position: 'after' },
  { code: 'NGN', symbol: '₦', label: 'Naira nigérian (NGN · Nigeria)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'before' },
  { code: 'GHS', symbol: 'GH₵', label: 'Cedi ghanéen (GHS · Ghana)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'before' },
  { code: 'GNF', symbol: 'GNF', label: 'Franc guinéen (GNF · Guinée)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 0, position: 'after' },
  { code: 'SLE', symbol: 'Le', label: 'Leone (SLE · Sierra Leone)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'after' },
  { code: 'LRD', symbol: 'L$', label: 'Dollar libérien (LRD · Libéria)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'before' },
  { code: 'GMD', symbol: 'D', label: 'Dalasi (GMD · Gambie)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'after' },
  { code: 'CVE', symbol: 'Esc', label: 'Escudo cap-verdien (CVE · Cap-Vert)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'after' },
  { code: 'MRU', symbol: 'UM', label: 'Ouguiya (MRU · Mauritanie)', region: 'Afrique de l’Ouest (UEMOA & CEDEAO)', decimals: 2, position: 'after' },
  // Autres marchés africains
  { code: 'CDF', symbol: 'FC', label: 'Franc congolais (CDF · RD Congo)', region: 'Autres marchés africains', decimals: 0, position: 'after' },
  { code: 'KES', symbol: 'KSh', label: 'Shilling kényan (KES · Kenya)', region: 'Autres marchés africains', decimals: 2, position: 'before' },
  { code: 'MAD', symbol: 'DH', label: 'Dirham marocain (MAD · Maroc)', region: 'Autres marchés africains', decimals: 2, position: 'after' },
  { code: 'TND', symbol: 'DT', label: 'Dinar tunisien (TND · Tunisie)', region: 'Autres marchés africains', decimals: 3, position: 'after' },
  { code: 'DZD', symbol: 'DA', label: 'Dinar algérien (DZD · Algérie)', region: 'Autres marchés africains', decimals: 2, position: 'after' },
  { code: 'ZAR', symbol: 'R', label: 'Rand sud-africain (ZAR · Afrique du Sud)', region: 'Autres marchés africains', decimals: 2, position: 'before' },
  { code: 'EGP', symbol: 'E£', label: 'Livre égyptienne (EGP · Égypte)', region: 'Autres marchés africains', decimals: 2, position: 'before' },
  // International (après l'Afrique)
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', region: 'International', decimals: 2, position: 'after' },
  { code: 'USD', symbol: '$', label: 'Dollar américain (USD)', region: 'International', decimals: 2, position: 'before' },
];

export function getCurrencyMeta(currency?: string): CurrencyMeta {
  const key = (currency || 'FCFA').trim();
  const byExact = CURRENCIES.find(
    (c) => c.code.toLowerCase() === key.toLowerCase() || c.symbol.toLowerCase() === key.toLowerCase()
  );
  if (byExact) return byExact;
  if (key === 'FCFA') return CURRENCIES[0];
  if (key === 'XOF' || key === 'CFA') return CURRENCIES[1];
  if (key === '€') return CURRENCIES.find((c) => c.code === 'EUR')!;
  if (key === '$') return CURRENCIES.find((c) => c.code === 'USD')!;
  return {
    code: key,
    symbol: key,
    label: key,
    region: 'Autres marchés africains',
    decimals: 0,
    position: 'after',
  };
}

export function roundForCurrency(amount: number, currency: string = 'FCFA'): number {
  const meta = getCurrencyMeta(currency);
  const factor = Math.pow(10, meta.decimals);
  return Math.round((Number.isFinite(amount) ? amount : 0) * factor) / factor;
}

export function formatMoney(amount: number, currency: string = 'FCFA'): string {
  const meta = getCurrencyMeta(currency);
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString('fr-FR', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
  return meta.position === 'before' ? `${meta.symbol} ${formatted}` : `${formatted} ${meta.symbol}`;
}

export function formatFCFA(amount: number, currency: string = 'FCFA'): string {
  return formatMoney(amount, currency);
}

export function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days} j`;
}

export function formatClock(isoDate: string): string {
  const d = new Date(isoDate);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function computeTotals(params: {
  subtotal: number;
  discountRate?: number;
  vatEnabled: boolean;
  vatRate: number;
  vatIncluded: boolean;
  serviceChargeRate?: number;
  currency?: string;
}) {
  const {
    subtotal,
    discountRate = 0,
    vatEnabled,
    vatRate,
    vatIncluded,
    serviceChargeRate = 0,
    currency = 'FCFA',
  } = params;

  const r = (val: number) => roundForCurrency(val, currency);
  const safeSubtotal = r(subtotal);
  const discount = r((safeSubtotal * Math.max(0, discountRate)) / 100);
  const netAfterDiscount = r(Math.max(0, safeSubtotal - discount));
  const serviceCharge = r((netAfterDiscount * Math.max(0, serviceChargeRate)) / 100);

  let tax = 0;
  let total = r(netAfterDiscount + serviceCharge);

  if (vatEnabled && vatRate > 0) {
    if (vatIncluded) {
      tax = r(netAfterDiscount - netAfterDiscount / (1 + vatRate / 100));
      total = r(netAfterDiscount + serviceCharge);
    } else {
      tax = r((netAfterDiscount * vatRate) / 100);
      total = r(netAfterDiscount + tax + serviceCharge);
    }
  }

  return { subtotal: safeSubtotal, discount, serviceCharge, tax, total };
}

export const CATEGORY_META: Record<
  string,
  { label: string; icon: string; ticketType: 'KOT' | 'BOT' }
> = {
  all: { label: 'Tout le menu', icon: 'fa-solid fa-utensils', ticketType: 'KOT' },
  grillades: { label: 'Grillades', icon: 'fa-solid fa-fire-flame-curved', ticketType: 'KOT' },
  burger: { label: 'Burgers', icon: 'fa-solid fa-burger', ticketType: 'KOT' },
  wrap: { label: 'Wraps & Tacos', icon: 'fa-solid fa-bread-slice', ticketType: 'KOT' },
  side: { label: 'Accompagnements', icon: 'fa-solid fa-bowl-food', ticketType: 'KOT' },
  drink: { label: 'Boissons', icon: 'fa-solid fa-martini-glass-citrus', ticketType: 'BOT' },
  vins: { label: 'Vins & Grands Crus', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
  champagnes: { label: 'Champagnes', icon: 'fa-solid fa-champagne-glasses', ticketType: 'BOT' },
  spiritueux: { label: 'Whiskies & Spiritueux', icon: 'fa-solid fa-whiskey-glass', ticketType: 'BOT' },
  degustation: { label: 'Accords & Mets', icon: 'fa-solid fa-cheese', ticketType: 'KOT' },
  dessert: { label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
};

export function getCategoryIcon(category: string, customList?: Array<{ id: string; icon: string }>): string {
  const custom = customList?.find((c) => c.id === category);
  if (custom) return custom.icon;
  return CATEGORY_META[category]?.icon || 'fa-solid fa-utensils';
}

export function getCategoryLabel(category: string, customList?: Array<{ id: string; label: string }>): string {
  const custom = customList?.find((c) => c.id === category);
  if (custom) return custom.label;
  return CATEGORY_META[category]?.label || category;
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; short: string; icon: string; className: string; dot: string }
> = {
  pending: {
    label: 'En attente',
    short: 'Attente',
    icon: 'fa-solid fa-hourglass-half',
    className: 'bg-[#FEF6E4] text-[#9A6700]',
    dot: 'bg-[#D99B26]',
  },
  preparing: {
    label: 'En préparation',
    short: 'Cuisine',
    icon: 'fa-solid fa-fire-burner',
    className: 'bg-[#EEF0FF] text-[#3437D6]',
    dot: 'bg-[#474AF0]',
  },
  finished: {
    label: 'Prête à servir',
    short: 'Prête',
    icon: 'fa-solid fa-bell-concierge',
    className: 'bg-[#E6F6F4] text-[#0A7A70]',
    dot: 'bg-[#0F9B8E]',
  },
  served: {
    label: 'Servie',
    short: 'Servie',
    icon: 'fa-solid fa-circle-check',
    className: 'bg-[#ECEFF7] text-[#505673]',
    dot: 'bg-[#7F85A3]',
  },
};

export const PAYMENT_PROVIDER_META: Record<
  string,
  { label: string; short: string; icon: string; badgeClass: string; color: string }
> = {
  orange_money: {
    label: 'Orange Money',
    short: 'Orange Money',
    icon: 'fa-solid fa-mobile-screen',
    badgeClass: 'bg-[#E8EAFF] text-[#2F32C7]',
    color: '#474AF0',
  },
  mtn_momo: {
    label: 'MTN MoMo',
    short: 'MTN MoMo',
    icon: 'fa-solid fa-mobile-screen',
    badgeClass: 'bg-[#FEF6E4] text-[#8A6100]',
    color: '#D99B26',
  },
  card: {
    label: 'Carte bancaire',
    short: 'Carte',
    icon: 'fa-regular fa-credit-card',
    badgeClass: 'bg-[#EEF0FF] text-[#3437D6]',
    color: '#474AF0',
  },
  cash: {
    label: 'Espèces',
    short: 'Espèces',
    icon: 'fa-solid fa-money-bill-wave',
    badgeClass: 'bg-[#E6F6F4] text-[#0A7A70]',
    color: '#0F9B8E',
  },
};

export function getPaymentLabel(method?: string, provider?: string): string {
  if (provider && PAYMENT_PROVIDER_META[provider]) {
    return PAYMENT_PROVIDER_META[provider].label;
  }
  if (method === 'mobile') return 'Mobile Money';
  if (method === 'card') return 'Carte bancaire';
  return 'Espèces';
}

export const PAYMENT_STATUS_META: Record<
  string,
  { label: string; className: string; icon: string }
> = {
  unpaid: {
    label: 'À régler',
    className: 'bg-[#ECEFF7] text-[#5A607F]',
    icon: 'fa-solid fa-clock',
  },
  awaiting_cashier: {
    label: 'En attente Caisse',
    className: 'bg-[#FEF6E4] text-[#9A6700]',
    icon: 'fa-solid fa-hourglass-half',
  },
  paid: {
    label: 'Validé Caisse',
    className: 'bg-[#E6F6F4] text-[#0A7A70]',
    icon: 'fa-solid fa-circle-check',
  },
};

export const USER_ROLE_META: Record<
  string,
  { label: string; icon: string; badgeClass: string }
> = {
  admin: { label: 'Administrateur', icon: 'fa-solid fa-shield-halved', badgeClass: 'bg-[#14162B] text-white' },
  cashier: { label: 'Caissier(ère)', icon: 'fa-solid fa-cash-register', badgeClass: 'bg-[#E6F6F4] text-[#0A7A70]' },
  kitchen: { label: 'Chef / Cuisine', icon: 'fa-solid fa-fire-burner', badgeClass: 'bg-[#FEF6E4] text-[#9A6700]' },
  server: { label: 'Serveur(se)', icon: 'fa-solid fa-bell-concierge', badgeClass: 'bg-[#EEF0FF] text-[#3437D6]' },
  host: { label: 'Accueil', icon: 'fa-solid fa-door-open', badgeClass: 'bg-[#FCEEF1] text-[#B63249]' },
};
