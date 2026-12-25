export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

export function formatShortFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} F`;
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

export const CATEGORY_META: Record<
  string,
  { label: string; icon: string; ticketType: 'KOT' | 'BOT'; accentBg: string; accentText: string; dotColor: string }
> = {
  all: {
    label: 'Tout le menu',
    icon: 'fa-solid fa-utensils',
    ticketType: 'KOT',
    accentBg: 'bg-[#007A5E]',
    accentText: 'text-white',
    dotColor: '#007A5E',
  },
  grillades: {
    label: 'Grillades',
    icon: 'fa-solid fa-fire-flame-curved',
    ticketType: 'KOT',
    accentBg: 'bg-[#CE1126]',
    accentText: 'text-white',
    dotColor: '#CE1126',
  },
  burger: {
    label: 'Burgers',
    icon: 'fa-solid fa-burger',
    ticketType: 'KOT',
    accentBg: 'bg-[#007A5E]',
    accentText: 'text-white',
    dotColor: '#007A5E',
  },
  wrap: {
    label: 'Wraps & Tacos',
    icon: 'fa-solid fa-bread-slice',
    ticketType: 'KOT',
    accentBg: 'bg-[#142019]',
    accentText: 'text-white',
    dotColor: '#9A7200',
  },
  side: {
    label: 'Accompagnements',
    icon: 'fa-solid fa-bowl-food',
    ticketType: 'KOT',
    accentBg: 'bg-[#FEF8DC]',
    accentText: 'text-[#6B5000]',
    dotColor: '#D4A017',
  },
  drink: {
    label: 'Boissons',
    icon: 'fa-solid fa-martini-glass-citrus',
    ticketType: 'BOT',
    accentBg: 'bg-[#EBF5F2]',
    accentText: 'text-[#00614B]',
    dotColor: '#007A5E',
  },
  dessert: {
    label: 'Desserts',
    icon: 'fa-solid fa-cake-candles',
    ticketType: 'KOT',
    accentBg: 'bg-[#FCEEEF]',
    accentText: 'text-[#A50D1E]',
    dotColor: '#CE1126',
  },
};

export function getCategoryIcon(category: string): string {
  switch (category) {
    case 'grillades':
      return 'fa-solid fa-fire-flame-curved';
    case 'burger':
      return 'fa-solid fa-burger';
    case 'wrap':
      return 'fa-solid fa-bread-slice';
    case 'side':
      return 'fa-solid fa-bowl-food';
    case 'drink':
      return 'fa-solid fa-glass-water';
    case 'dessert':
      return 'fa-solid fa-ice-cream';
    default:
      return 'fa-solid fa-utensils';
  }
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
    className: 'bg-[#FEF8DC] text-[#805F00]',
    dot: 'bg-[#D4A017]',
  },
  preparing: {
    label: 'En cuisine',
    short: 'Cuisine',
    icon: 'fa-solid fa-fire-burner',
    className: 'bg-[#FCEEEF] text-[#A50D1E]',
    dot: 'bg-[#CE1126]',
  },
  finished: {
    label: 'Prête à servir',
    short: 'Prête',
    icon: 'fa-solid fa-bell-concierge',
    className: 'bg-[#EBF5F2] text-[#00614B]',
    dot: 'bg-[#007A5E]',
  },
  served: {
    label: 'Servie',
    short: 'Servie',
    icon: 'fa-solid fa-circle-check',
    className: 'bg-[#EEF1EF] text-[#3F4D45]',
    dot: 'bg-[#5A6860]',
  },
};
