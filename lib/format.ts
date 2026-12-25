export function formatMoney(amount: number, currency: string = 'FCFA'): string {
  const rounded = Math.round(amount).toLocaleString('fr-FR');
  if (currency === '€' || currency === '$') {
    return `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  }
  return `${rounded} ${currency}`;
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
}) {
  const {
    subtotal,
    discountRate = 0,
    vatEnabled,
    vatRate,
    vatIncluded,
    serviceChargeRate = 0,
  } = params;

  const discount = Math.round((subtotal * Math.max(0, discountRate)) / 100);
  const netAfterDiscount = Math.max(0, subtotal - discount);
  const serviceCharge = Math.round((netAfterDiscount * Math.max(0, serviceChargeRate)) / 100);

  let tax = 0;
  let total = netAfterDiscount + serviceCharge;

  if (vatEnabled && vatRate > 0) {
    if (vatIncluded) {
      // TVA extraite d'un prix TTC
      tax = Math.round(netAfterDiscount - netAfterDiscount / (1 + vatRate / 100));
      total = netAfterDiscount + serviceCharge;
    } else {
      // TVA ajoutée sur prix HT
      tax = Math.round((netAfterDiscount * vatRate) / 100);
      total = netAfterDiscount + tax + serviceCharge;
    }
  }

  return { subtotal, discount, serviceCharge, tax, total };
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
  dessert: { label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
};

export function getCategoryIcon(category: string): string {
  return CATEGORY_META[category]?.icon || 'fa-solid fa-utensils';
}

export function getCategoryLabel(category: string): string {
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
    className: 'bg-[#F2EDFC] text-[#6343A8]',
    dot: 'bg-[#7C5CBF]',
  },
  finished: {
    label: 'Prête à servir',
    short: 'Prête',
    icon: 'fa-solid fa-bell-concierge',
    className: 'bg-[#E8F7F4] text-[#0A7E68]',
    dot: 'bg-[#0E9F84]',
  },
  served: {
    label: 'Servie',
    short: 'Servie',
    icon: 'fa-solid fa-circle-check',
    className: 'bg-[#F2F0F7] text-[#5B5270]',
    dot: 'bg-[#8E84A5]',
  },
};
