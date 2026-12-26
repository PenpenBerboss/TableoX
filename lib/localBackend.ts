import type {
  BillingSettings,
  LiveEvent,
  NotificationLog,
  Order,
  Product,
  Reservation,
  RestaurantTable,
  ServerStaff,
  ServiceCategory,
  SubscriptionPlan,
  TenantStatus,
  TenantSummary,
  TenantType,
  UserRoleKey,
} from '@/store/useStore';
import { formatMoney } from '@/lib/format';

export const LOCAL_STORAGE_KEY = 'tableox-local-state-v1';

export const DEFAULT_LOCAL_MENU_BADGES: string[] = [
  'Spécialité du chef',
  'Recommandé',
  'Populaire',
  'Fait maison',
  'Promo',
  'Nouveau',
];

export const PLAN_PRICES: Record<SubscriptionPlan, number> = {
  essentiel: 0,
  pro: 19000,
  entreprise: 39000,
};

export type LocalTenantInstance = {
  id: string;
  slug: string;
  name: string;
  type: TenantType;
  city: string;
  country: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  plan: SubscriptionPlan;
  monthlyPrice: number;
  status: TenantStatus;
  paymentMethodLast: string;
  createdAt: string;
  billingSettings: BillingSettings;
  categories: ServiceCategory[];
  servers: ServerStaff[];
  tables: RestaurantTable[];
  reservations: Reservation[];
  products: Product[];
  orders: Order[];
  events: LiveEvent[];
};

export type LocalDbState = {
  tenants: Record<string, LocalTenantInstance>;
  notifications: NotificationLog[];
};

export function makeInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugify(input: string): string {
  return (
    String(input || 'espace')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `espace-${Date.now()}`
  );
}

export function generateReservationCode(prefix = 'TB'): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix.slice(0, 2).toUpperCase()}-${num}`;
}

export function digitsOnly(phone: string): string {
  return String(phone || '').replace(/\D+/g, '');
}

export function defaultLogoForType(type: TenantType): string {
  if (type === 'wine_cellar') return '/images/logos/cave.svg';
  if (type === 'hotel_bar' || type === 'lounge') return '/images/logos/skybar.jpg';
  if (type === 'snack') return '/images/logos/snack.jpg';
  return '/images/logos/bistro.jpg';
}

export function buildStarterProducts(type: TenantType, skuPrefix: string): Product[] {
  const baseDishes: Product[] = [
    {
      id: 'p1',
      sku: `${skuPrefix}-G01`,
      name: 'Poulet Braisé Royal',
      description: 'Quart de poulet mariné aux épices douces, plantains caramélisés & sauce poivre vert.',
      category: 'grillades',
      price: 4500,
      originalPrice: 5200,
      badge: 'Recommandé',
      stock: 28,
      image: '/images/item_poulet_braise.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Extra Plantains', price: 500 },
        { name: 'Sauce Pimentée', price: 0 },
        { name: 'Garniture Supplémentaire', price: 400 },
      ],
    },
    {
      id: 'p2',
      sku: `${skuPrefix}-G02`,
      name: 'Bar Grillé aux Herbes',
      description: 'Poisson entier grillé à la flamme, herbes aromatiques & citron vert avec accompagnement.',
      category: 'grillades',
      price: 6500,
      badge: 'Spécialité du chef',
      stock: 14,
      image: '/images/item_poisson_braise.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Sauce Vierge', price: 0 },
        { name: 'Frites de Plantain', price: 700 },
      ],
    },
    {
      id: 'p3',
      sku: `${skuPrefix}-G03`,
      name: 'Brochettes Épicées Bœuf',
      description: 'Brochettes de bœuf tendre marinées maison, oignons rouges & tomates rôties.',
      category: 'grillades',
      price: 3000,
      stock: 18,
      image: '/images/item_soya_brochettes.jpg',
      ticketType: 'KOT',
      course: 'Entrée',
      options: [
        { name: 'Assaisonnement Fort', price: 200 },
        { name: 'Sans piment', price: 0 },
      ],
    },
    {
      id: 'p4',
      sku: `${skuPrefix}-B01`,
      name: 'Double Smash Signature',
      description: 'Double steak saisi, cheddar fondant, oignons caramélisés, sauce maison & aloco.',
      category: 'burger',
      price: 4200,
      originalPrice: 5000,
      badge: '-15%',
      stock: 34,
      image: '/images/item_burger_smash.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Extra Cheddar', price: 500 },
        { name: 'Œuf au plat', price: 400 },
      ],
    },
    {
      id: 'p5',
      sku: `${skuPrefix}-W01`,
      name: 'Wrap Bœuf Grillé',
      description: 'Galette toastée garnie de bœuf épicé, avocat frais, chou croquant & sauce yaourt.',
      category: 'wrap',
      price: 3500,
      badge: 'Populaire',
      stock: 26,
      image: '/images/item_wrap_suya.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Extra Avocat', price: 500 },
        { name: 'Fromage fondu', price: 400 },
      ],
    },
    {
      id: 'p6',
      sku: `${skuPrefix}-S01`,
      name: 'Alloco Doré Maison',
      description: 'Bananes plantains mûres frites croustillantes servies avec une sauce tomate relevée.',
      category: 'side',
      price: 1500,
      stock: 48,
      image: '/images/item_alloco_dore.jpg',
      ticketType: 'KOT',
      course: 'Entrée',
      options: [{ name: 'Sauce Douce', price: 0 }],
    },
    {
      id: 'p7',
      sku: `${skuPrefix}-D01`,
      name: 'Infusion Hibiscus Glacée',
      description: 'Infusion artisanale de fleurs d’hibiscus, menthe fraîche & pointe de vanille.',
      category: 'drink',
      price: 1500,
      badge: 'Maison',
      stock: 60,
      image: '/images/item_bissap_glace.jpg',
      ticketType: 'BOT',
      course: 'Boisson',
      options: [
        { name: 'Sans sucre', price: 0 },
        { name: 'Glaçons extra', price: 0 },
      ],
    },
    {
      id: 'p8',
      sku: `${skuPrefix}-D02`,
      name: 'Cocktail Gingembre Passion',
      description: 'Jus de gingembre pressé à froid, fruit de la passion frais & citron vert.',
      category: 'drink',
      price: 2000,
      stock: 52,
      image: '/images/item_gingembre_passion.jpg',
      ticketType: 'BOT',
      course: 'Boisson',
      options: [{ name: 'Extra menthe', price: 0 }],
    },
    {
      id: 'p9',
      sku: `${skuPrefix}-DS1`,
      name: 'Brownie Cacao Intense',
      description: 'Brownie fondant au chocolat noir 70% parsemé de grué de cacao torréfié.',
      category: 'dessert',
      price: 2500,
      badge: 'Favori',
      stock: 18,
      image: '/images/item_brownie_cacao.jpg',
      ticketType: 'KOT',
      course: 'Dessert',
      options: [{ name: 'Boule Glace Vanille', price: 600 }],
    },
  ];

  if (type === 'hotel_bar' || type === 'lounge') {
    return [
      {
        id: 'sk1',
        sku: `${skuPrefix}-C01`,
        name: 'Cocktail Ambré Romarin',
        description: 'Création signature à l’orange sanguine, zestes d’agrumes et brin de romarin frais.',
        category: 'cocktails',
        price: 5500,
        badge: 'Signature',
        stock: 40,
        image: '/images/item_cocktail_ambre.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Double shot sans alcool', price: 1000 }],
      },
      {
        id: 'sk2',
        sku: `${skuPrefix}-C02`,
        name: 'Horizon Gingembre Fizz',
        description: 'Gingembre pressé, fruit de la passion, tonic premium et glace pilée.',
        category: 'cocktails',
        price: 6000,
        badge: 'Populaire',
        stock: 36,
        image: '/images/item_gingembre_passion.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Rondelle de gingembre confit', price: 500 }],
      },
      {
        id: 'sk3',
        sku: `${skuPrefix}-C03`,
        name: 'Duo Mocktails Prestige',
        description: 'Assortiment dégustation servi sur plateau glacé pour deux convives.',
        category: 'cocktails',
        price: 9500,
        originalPrice: 11000,
        badge: 'Duo',
        stock: 22,
        image: '/images/dish_tropical_drink_1798203860229.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Paille bambou', price: 0 }],
      },
      {
        id: 'sk4',
        sku: `${skuPrefix}-T01`,
        name: 'Côtes d’Agneau Chimichurri',
        description: 'Côtes d’agneau saisies au gril, herbes fraîches, tomates rôties et pommes grenaille.',
        category: 'tapas',
        price: 4500,
        stock: 24,
        image: '/images/item_cotes_agneau.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Sauce poivre vert', price: 500 }],
      },
      {
        id: 'sk5',
        sku: `${skuPrefix}-T02`,
        name: 'Mini Plantains Caramélisés',
        description: 'Tapas chaudes de plantain mûr nappées d’émulsion épicée.',
        category: 'tapas',
        price: 3500,
        stock: 30,
        image: '/images/item_plantain_sauce.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Extra sauce', price: 400 }],
      },
      {
        id: 'sk6',
        sku: `${skuPrefix}-T03`,
        name: 'Poke Bowl Saumon Mangue',
        description: 'Saumon frais mariné, avocat sculpté, dés de mangue et graines de sésame.',
        category: 'tapas',
        price: 4000,
        stock: 19,
        image: '/images/item_poke_saumon.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Dés de poulet grillé', price: 1500 }],
      },
      {
        id: 'sk7',
        sku: `${skuPrefix}-G01`,
        name: 'Risotto Safrané aux Gambas',
        description: 'Risotto crémeux au safran, gambas poêlées, micro-herbes et zeste de citron.',
        category: 'planches',
        price: 11500,
        badge: 'Spécialité du chef',
        stock: 12,
        image: '/images/item_risotto_gambas.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [{ name: 'Frites de plantain', price: 1000 }],
      },
      {
        id: 'sk8',
        sku: `${skuPrefix}-D01`,
        name: 'Panna Cotta Passion',
        description: 'Crème soyeuse à la vanille, coulis passion-mangue et éclats de pistaches.',
        category: 'desserts',
        price: 5500,
        stock: 16,
        image: '/images/item_panna_cotta.jpg',
        ticketType: 'KOT',
        course: 'Dessert',
        options: [{ name: 'Chantilly légère', price: 0 }],
      },
      {
        id: 'sk9',
        sku: `${skuPrefix}-V01`,
        name: 'Saint-Émilion Grand Cru',
        description: 'Robe grenat profonde, notes de mûre, cacao torréfié et tanins veloutés.',
        category: 'vins',
        price: 48000,
        badge: 'Grand Cru',
        stock: 14,
        image: '/images/item_wine_red_bordeaux.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2018',
        origin: 'Bordeaux, France',
        servingTemp: '17 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Carafage à table (30 min)', price: 0 },
          { name: 'Deux verres cristal supplémentaires', price: 0 },
        ],
      },
      {
        id: 'sk10',
        sku: `${skuPrefix}-V02`,
        name: 'Champagne Brut Millésimé',
        description: 'Bulles fines, arômes de brioche toastée, agrumes confits et finale minérale.',
        category: 'vins',
        price: 75000,
        badge: 'Prestige',
        stock: 10,
        image: '/images/item_wine_champagne_brut.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2015',
        origin: 'Reims, Champagne',
        servingTemp: '8 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Seau à glace cristal', price: 0 },
          { name: 'Magnum 1,5 L', price: 70000 },
        ],
      },
      {
        id: 'sk11',
        sku: `${skuPrefix}-W01`,
        name: 'Single Malt 18 Ans Speyside',
        description: 'Vieilli en fûts de chêne et de xérès, notes de miel, tourbe douce et vanille.',
        category: 'vins',
        price: 16000,
        badge: '18 ans d’âge',
        stock: 22,
        image: '/images/item_whisky_single_malt.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '18 ans',
        origin: 'Écosse · Speyside',
        servingTemp: '18 °C',
        format: 'Verre 5 cl · Flacon 70 cl',
        options: [
          { name: 'Sphère de glace claire', price: 0 },
          { name: 'Bouteille complète 70 cl', price: 104000 },
        ],
      },
    ];
  }

  if (type === 'wine_cellar') {
    return [
      {
        id: 'cv1',
        sku: `${skuPrefix}-V01`,
        name: 'Château Saint-Émilion Grand Cru',
        description: 'Robe rubis intense, arômes de fruits noirs confiturés, cèdre et longue finale soyeuse.',
        category: 'vins',
        price: 48000,
        badge: 'Grand Cru',
        stock: 16,
        image: '/images/item_wine_red_bordeaux.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2018',
        origin: 'Bordeaux, France',
        servingTemp: '17 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Carafage en cristal à table', price: 0 },
          { name: 'Coffret bois cadeau cave', price: 3500 },
        ],
      },
      {
        id: 'cv2',
        sku: `${skuPrefix}-V02`,
        name: 'Dégustation Médoc Réserve (Au verre)',
        description: 'Service précis au verre sous atmosphère contrôlée, tanins fins et notes épicées.',
        category: 'vins',
        price: 9500,
        badge: 'Au verre',
        stock: 32,
        image: '/images/item_wine_red_bordeaux.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2020',
        origin: 'Médoc, Bordeaux',
        servingTemp: '16 °C',
        format: 'Verre 15 cl',
        options: [
          { name: 'Passage en bouteille 75 cl', price: 34500 },
          { name: 'Double verre dégustation', price: 8500 },
        ],
      },
      {
        id: 'cv3',
        sku: `${skuPrefix}-V03`,
        name: 'Chablis Premier Cru Blanc',
        description: 'Finesse minérale, fleurs blanches, agrumes vifs et grande fraîcheur en bouche.',
        category: 'vins',
        price: 36000,
        badge: 'Sélection',
        stock: 18,
        image: '/images/item_wine_white_chablis.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2021',
        origin: 'Bourgogne, France',
        servingTemp: '10 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Seau glacé à table', price: 0 },
          { name: 'Verre de dégustation supplémentaire', price: 0 },
        ],
      },
      {
        id: 'cv4',
        sku: `${skuPrefix}-CH1`,
        name: 'Champagne Brut Millésimé',
        description: 'Cuvée de prestige aux bulles fines, notes de poire fraîche, brioche dorée et noisette.',
        category: 'champagnes',
        price: 75000,
        originalPrice: 82000,
        badge: 'Prestige',
        stock: 12,
        image: '/images/item_wine_champagne_brut.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2015',
        origin: 'Reims, Champagne',
        servingTemp: '8 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Service en seau argenté', price: 0 },
          { name: 'Magnum 1,5 L', price: 70000 },
        ],
      },
      {
        id: 'cv5',
        sku: `${skuPrefix}-W01`,
        name: 'Highland Single Malt 18 Ans',
        description: 'Élevage en fûts de xérès Oloroso, notes de figue sèche, cacao et fumée délicate.',
        category: 'spiritueux',
        price: 16000,
        badge: 'Single Malt',
        stock: 20,
        image: '/images/item_whisky_single_malt.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '18 ans',
        origin: 'Écosse · Speyside',
        servingTemp: '18 °C',
        format: 'Verre 5 cl · Flacon 70 cl',
        options: [
          { name: 'Sphère de glace claire', price: 0 },
          { name: 'Pierres à whisky granit', price: 0 },
          { name: 'Flacon complet 70 cl', price: 104000 },
        ],
      },
      {
        id: 'cv6',
        sku: `${skuPrefix}-W02`,
        name: 'Pure Malt Réserve Japonaise',
        description: 'Assemblage rare vieilli en fûts de Mizunara, arômes de bois de santal, miel et poire.',
        category: 'spiritueux',
        price: 19500,
        badge: 'Rareté',
        stock: 9,
        image: '/images/item_whisky_reserve.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '12 ans',
        origin: 'Kyoto, Japon',
        servingTemp: '18 °C',
        format: 'Verre 5 cl · Flacon 70 cl',
        options: [
          { name: 'Carafe d’eau de source pure', price: 0 },
          { name: 'Bouteille scellée 70 cl', price: 125000 },
        ],
      },
      {
        id: 'cv7',
        sku: `${skuPrefix}-M01`,
        name: 'Côtes d’Agneau aux Herbes',
        description: 'Accord recommandé avec nos Bordeaux : grillées minute au romarin et thym citron.',
        category: 'degustation',
        price: 9500,
        badge: 'Accord Vin Rouge',
        stock: 14,
        image: '/images/item_cotes_agneau.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        format: 'Assiette dégustation',
        options: [{ name: 'Cuisson rosée', price: 0 }, { name: 'Cuisson à point', price: 0 }],
      },
      {
        id: 'cv8',
        sku: `${skuPrefix}-M02`,
        name: 'Saumon Frais & Avocat Sésame',
        description: 'Accord idéal Chablis & Champagne : dés de saumon frais marinés aux agrumes.',
        category: 'degustation',
        price: 8500,
        badge: 'Accord Blanc',
        stock: 16,
        image: '/images/item_poke_saumon.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        format: 'Assiette dégustation',
        options: [{ name: 'Zeste de yuzu', price: 500 }],
      },
    ];
  }

  if (type === 'snack') {
    return [
      {
        id: 'sn1',
        sku: `${skuPrefix}-B01`,
        name: 'Smash Burger Express',
        description: 'Steak saisi croustillant, cheddar fondant, pickles & sauce snack.',
        category: 'burger',
        price: 2500,
        badge: 'Top vente',
        stock: 45,
        image: '/images/item_burger_smash.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [{ name: 'Double steak', price: 1000 }, { name: 'Extra cheddar', price: 300 }],
      },
      {
        id: 'sn2',
        sku: `${skuPrefix}-B02`,
        name: 'Burger Plantain Doré',
        description: 'Pain brioché, viande grillée et tranches de plantain doré.',
        category: 'burger',
        price: 2800,
        stock: 30,
        image: '/images/dish_mboa_burger_1798203857726.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [{ name: 'Sauce piment', price: 0 }],
      },
      {
        id: 'sn3',
        sku: `${skuPrefix}-W01`,
        name: 'Bao Poulet Croustillant',
        description: 'Trio de petits pains vapeur, poulet épicé croustillant, chou rouge et mayo sésame.',
        category: 'wrap',
        price: 2200,
        badge: 'Rapide',
        stock: 38,
        image: '/images/item_bao_poulet.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [{ name: 'Fromage', price: 300 }],
      },
      {
        id: 'sn4',
        sku: `${skuPrefix}-S01`,
        name: 'Barquette Alloco',
        description: 'Bananes plantains dorées servies avec sauce tomate épicée.',
        category: 'side',
        price: 1000,
        stock: 60,
        image: '/images/item_alloco_dore.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Sauce douce', price: 0 }],
      },
      {
        id: 'sn5',
        sku: `${skuPrefix}-D01`,
        name: 'Bissap Frais 50cl',
        description: 'Boisson artisanale à l’hibiscus servie bien fraîche.',
        category: 'drink',
        price: 800,
        stock: 80,
        image: '/images/item_bissap_glace.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Glaçons', price: 0 }],
      },
      {
        id: 'sn6',
        sku: `${skuPrefix}-D02`,
        name: 'Milkshake Vanille',
        description: 'Milkshake glacé vanille et caramel onctueux.',
        category: 'drink',
        price: 1500,
        stock: 25,
        image: '/images/item_milkshake_vanille.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Topping chocolat', price: 200 }],
      },
    ];
  }

  return baseDishes;
}

export function createTenantInstance(params: {
  id: string;
  name: string;
  type: TenantType;
  city: string;
  country: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  plan: SubscriptionPlan;
  currency?: string;
  prefix?: string;
  paymentMethodLast?: string;
  tableCount?: number;
  logoUrl?: string;
}): LocalTenantInstance {
  const prefix = (params.prefix || params.name.replace(/[^A-Za-z]/g, '').slice(0, 2) || 'TB').toUpperCase();
  const currency = params.currency || 'FCFA';
  const slug = slugify(params.name);

  const categories: ServiceCategory[] =
    params.type === 'wine_cellar'
      ? [
          { id: 'vins', label: 'Vins & Grands Crus', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
          { id: 'champagnes', label: 'Champagnes', icon: 'fa-solid fa-champagne-glasses', ticketType: 'BOT' },
          { id: 'spiritueux', label: 'Whiskies & Spiritueux', icon: 'fa-solid fa-whiskey-glass', ticketType: 'BOT' },
          { id: 'degustation', label: 'Accords & Mets', icon: 'fa-solid fa-cheese', ticketType: 'KOT' },
        ]
      : params.type === 'hotel_bar' || params.type === 'lounge'
        ? [
            { id: 'cocktails', label: 'Cocktails & Bar', icon: 'fa-solid fa-martini-glass-citrus', ticketType: 'BOT' },
            { id: 'vins', label: 'Vins & Spiritueux', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
            { id: 'tapas', label: 'Tapas & Grill', icon: 'fa-solid fa-fire-flame-curved', ticketType: 'KOT' },
            { id: 'planches', label: 'Planches & Plats', icon: 'fa-solid fa-utensils', ticketType: 'KOT' },
            { id: 'desserts', label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
          ]
        : params.type === 'snack'
          ? [
              { id: 'burger', label: 'Burgers', icon: 'fa-solid fa-burger', ticketType: 'KOT' },
              { id: 'wrap', label: 'Wraps & Tacos', icon: 'fa-solid fa-bread-slice', ticketType: 'KOT' },
              { id: 'side', label: 'Accompagnements', icon: 'fa-solid fa-bowl-food', ticketType: 'KOT' },
              { id: 'drink', label: 'Boissons', icon: 'fa-solid fa-mug-hot', ticketType: 'BOT' },
            ]
          : [
              { id: 'grillades', label: 'Grillades', icon: 'fa-solid fa-fire-flame-curved', ticketType: 'KOT' },
              { id: 'burger', label: 'Burgers', icon: 'fa-solid fa-burger', ticketType: 'KOT' },
              { id: 'wrap', label: 'Wraps & Tacos', icon: 'fa-solid fa-bread-slice', ticketType: 'KOT' },
              { id: 'side', label: 'Accompagnements', icon: 'fa-solid fa-bowl-food', ticketType: 'KOT' },
              { id: 'drink', label: 'Boissons', icon: 'fa-solid fa-martini-glass-citrus', ticketType: 'BOT' },
              { id: 'vins', label: 'Vins & Spiritueux', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
              { id: 'dessert', label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
            ];

  const desiredTables = params.tableCount || (params.type === 'snack' ? 6 : 8);
  const zones =
    params.type === 'wine_cellar'
      ? ['Cave Privée', 'Salon Dégustation', 'Bar Comptoir']
      : params.type === 'hotel_bar' || params.type === 'lounge'
        ? ['Rooftop', 'Lounge VIP', 'Bar Comptoir']
        : params.type === 'snack'
          ? ['Comptoir', 'Terrasse']
          : ['Salle principale', 'Terrasse', 'Salon VIP'];

  const tables: RestaurantTable[] = Array.from({ length: desiredTables }, (_, idx) => ({
    id: `T${idx + 1}`,
    label: `Table ${idx + 1}`,
    zone: zones[idx % zones.length],
    seats: idx % 3 === 0 ? 4 : idx % 3 === 1 ? 2 : 6,
    status: 'vacant',
  }));

  const servers: ServerStaff[] = [
    {
      id: `${params.id}-s1`,
      name: params.ownerName || 'Direction',
      email: params.ownerEmail,
      phone: params.ownerPhone,
      role: 'Administrateur',
      roleKey: 'admin',
      zone: 'Direction',
      available: true,
      active: true,
      avatarInitials: makeInitials(params.ownerName || 'Direction'),
    },
    {
      id: `${params.id}-s2`,
      name: 'Chantal Ngono',
      email: `salle@${slug}.tableox.app`,
      phone: params.ownerPhone,
      role: 'Serveuse',
      roleKey: 'server',
      zone: zones[0],
      available: true,
      active: true,
      avatarInitials: 'NS',
    },
    {
      id: `${params.id}-s3`,
      name: 'Kevin Service',
      email: `service@${slug}.tableox.app`,
      phone: params.ownerPhone,
      role: 'Serveur',
      roleKey: 'server',
      zone: zones[1] || zones[0],
      available: true,
      active: true,
      avatarInitials: 'KS',
    },
    {
      id: `${params.id}-s4`,
      name: 'Responsable Caisse',
      email: `caisse@${slug}.tableox.app`,
      phone: params.ownerPhone,
      role: 'Caissier',
      roleKey: 'cashier',
      zone: 'Caisse',
      available: true,
      active: true,
      avatarInitials: 'RC',
    },
  ];

  return {
    id: params.id,
    slug,
    name: params.name,
    type: params.type,
    city: params.city,
    country: params.country,
    ownerName: params.ownerName,
    ownerEmail: params.ownerEmail,
    ownerPhone: params.ownerPhone,
    plan: params.plan,
    monthlyPrice: PLAN_PRICES[params.plan],
    status: 'active',
    paymentMethodLast: params.paymentMethodLast || 'Orange Money',
    createdAt: new Date().toISOString(),
    billingSettings: {
      institutionName: params.name,
      legalName: `${params.name} SARL`,
      tagline: `Espace ${params.type.replace('_', ' ')} connecté sur TableoX`,
      address: `${params.city}, ${params.country}`,
      phone: params.ownerPhone || '+237 692303995',
      email: params.ownerEmail || 'contact@icigsarl.com',
      website: `https://${slug}.tableox.app`,
      taxId: `NIF-${prefix}-${Math.floor(10000 + Math.random() * 89999)}`,
      currency,
      logoUrl: params.logoUrl || defaultLogoForType(params.type),
      menuBadges: [...DEFAULT_LOCAL_MENU_BADGES],
      vatEnabled: true,
      vatRate: 19.25,
      vatIncluded: true,
      serviceChargeRate: params.type === 'hotel_bar' ? 5 : 0,
      defaultDiscountRate: 0,
      invoicePrefix: prefix,
      nextInvoiceNumber: 1001,
      receiptFooter: `Merci pour votre visite chez ${params.name}.`,
      showQrOnReceipt: true,
      qrMode: 'invoice',
      qrBaseUrl: `https://${slug}.tableox.app`,
      acceptedPayments: {
        mobile: true,
        cash: true,
        card: true,
      },
    },
    categories,
    servers,
    tables,
    reservations: [],
    products: buildStarterProducts(params.type, prefix),
    orders: [],
    events: [
      {
        id: `evt-boot-${Date.now()}`,
        type: 'notification',
        title: `Instance créée : ${params.name}`,
        message: `Espace local initialisé avec le forfait ${params.plan.toUpperCase()}.`,
        targetRoles: ['admin', 'superadmin'],
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function buildSeedLocalState(): LocalDbState {
  const today = new Date().toISOString().slice(0, 10);

  const bistro: LocalTenantInstance = {
    id: 'tenant-bistro',
    slug: 'tableo-bistro',
    name: 'TableoX Bistro',
    type: 'restaurant',
    city: 'Yaoundé',
    country: 'Cameroun',
    ownerName: 'Direction TableoX',
    ownerEmail: 'contact@icigsarl.com',
    ownerPhone: '+237 692303995',
    plan: 'pro',
    monthlyPrice: 19000,
    status: 'active',
    paymentMethodLast: 'Orange Money',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 42).toISOString(),
    billingSettings: {
      institutionName: 'TableoX Bistro',
      legalName: 'TableoX Hospitality SARL',
      tagline: 'Restauration, lounge & accueil sur mesure',
      address: 'Boulevard de la Liberté, Akwa, Douala, Cameroun',
      phone: '+237 692303995',
      email: 'contact@icigsarl.com',
      website: 'https://tableox.app',
      taxId: 'M012600045892A',
      currency: 'FCFA',
      logoUrl: '/images/logos/bistro.jpg',
      menuBadges: [...DEFAULT_LOCAL_MENU_BADGES],
      vatEnabled: true,
      vatRate: 19.25,
      vatIncluded: true,
      serviceChargeRate: 0,
      defaultDiscountRate: 0,
      invoicePrefix: 'TB',
      nextInvoiceNumber: 2050,
      receiptFooter: 'Merci pour votre visite ! Scannez le QR code pour retrouver votre facture.',
      showQrOnReceipt: true,
      qrMode: 'invoice',
      qrBaseUrl: 'https://tableox.app',
      acceptedPayments: {
        mobile: true,
        cash: true,
        card: true,
      },
    },
    categories: [
      { id: 'grillades', label: 'Grillades', icon: 'fa-solid fa-fire-flame-curved', ticketType: 'KOT' },
      { id: 'burger', label: 'Burgers', icon: 'fa-solid fa-burger', ticketType: 'KOT' },
      { id: 'wrap', label: 'Wraps & Tacos', icon: 'fa-solid fa-bread-slice', ticketType: 'KOT' },
      { id: 'side', label: 'Accompagnements', icon: 'fa-solid fa-bowl-food', ticketType: 'KOT' },
      { id: 'drink', label: 'Boissons', icon: 'fa-solid fa-martini-glass-citrus', ticketType: 'BOT' },
      { id: 'vins', label: 'Vins & Spiritueux', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
      { id: 'dessert', label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
    ],
    servers: [
      { id: 's1', name: 'Éric Mballa', email: 'eric@tableox.app', phone: '+237 691 10 20 30', role: 'Serveur Senior', roleKey: 'server', zone: 'Salle principale', available: true, active: true, avatarInitials: 'EM' },
      { id: 's2', name: 'Clarisse Ngono', email: 'clarisse@tableox.app', phone: '+237 692 20 30 40', role: 'Serveuse', roleKey: 'server', zone: 'Terrasse', available: true, active: true, avatarInitials: 'CN' },
      { id: 's3', name: 'Boris Tchamba', email: 'boris@tableox.app', phone: '+237 693 30 40 50', role: 'Serveur', roleKey: 'server', zone: 'Salon VIP', available: true, active: true, avatarInitials: 'BT' },
      { id: 's4', name: 'Sonia Fopa', email: 'sonia@tableox.app', phone: '+237 694 40 50 60', role: 'Serveuse', roleKey: 'server', zone: 'Bar', available: false, active: true, avatarInitials: 'SF' },
      { id: 's5', name: 'Hélène Ngo', email: 'caisse@tableox.app', phone: '+237 695 50 60 70', role: 'Responsable Caisse', roleKey: 'cashier', zone: 'Caisse', available: true, active: true, avatarInitials: 'HN' },
      { id: 's6', name: 'Chef Patrick', email: 'cuisine@tableox.app', phone: '+237 696 60 70 80', role: 'Chef Exécutif', roleKey: 'kitchen', zone: 'Cuisine', available: true, active: true, avatarInitials: 'CP' },
      { id: 's7', name: 'Direction TableoX', email: 'contact@icigsarl.com', phone: '+237 692303995', role: 'Administrateur', roleKey: 'admin', zone: 'Direction', available: true, active: true, avatarInitials: 'DT' },
    ],
    tables: [
      { id: 'T1', label: 'Table 1', zone: 'Salle principale', seats: 4, status: 'occupied' },
      { id: 'T2', label: 'Table 2', zone: 'Salle principale', seats: 2, status: 'vacant' },
      { id: 'T3', label: 'Table 3', zone: 'Salle principale', seats: 4, status: 'occupied' },
      { id: 'T4', label: 'Table 4', zone: 'Salle principale', seats: 6, status: 'reserved' },
      { id: 'T5', label: 'Table 5', zone: 'Terrasse', seats: 4, status: 'billing' },
      { id: 'T6', label: 'Table 6', zone: 'Terrasse', seats: 2, status: 'vacant' },
      { id: 'T7', label: 'Table 7', zone: 'Terrasse', seats: 6, status: 'occupied' },
      { id: 'T8', label: 'Table 8', zone: 'Salon VIP', seats: 8, status: 'occupied' },
      { id: 'T9', label: 'Table 9', zone: 'Salon VIP', seats: 4, status: 'reserved' },
      { id: 'T10', label: 'Table 10', zone: 'Bar', seats: 2, status: 'vacant' },
      { id: 'T11', label: 'Table 11', zone: 'Bar', seats: 4, status: 'vacant' },
      { id: 'T12', label: 'Table 12', zone: 'Terrasse', seats: 4, status: 'merged' },
    ],
    reservations: [
      {
        id: 'res-1',
        code: 'TB-4821',
        customerName: 'Mme. Laure Nkeng',
        customerPhone: '+237 677 88 99 00',
        customerEmail: 'laure.nkeng@email.com',
        date: today,
        time: '20:00',
        guestCount: 6,
        tableId: 'T4',
        zone: 'Salle principale',
        notes: 'Table proche de la fenêtre, anniversaire.',
        status: 'confirmed',
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      },
      {
        id: 'res-2',
        code: 'TB-7305',
        customerName: 'M. Daniel Fotso',
        customerPhone: '+237 699 44 55 66',
        customerEmail: 'd.fotso@email.com',
        date: today,
        time: '21:15',
        guestCount: 4,
        tableId: 'T9',
        zone: 'Salon VIP',
        notes: 'Accueil discret, vin frais prêt.',
        status: 'confirmed',
        createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
      },
    ],
    products: [
      {
        id: 'p1',
        sku: 'TB-G01',
        name: 'Poulet Braisé Royal',
        description: 'Quart de poulet mariné aux épices douces, plantains caramélisés & sauce poivre vert.',
        category: 'grillades',
        price: 4500,
        originalPrice: 5200,
        badge: 'Recommandé',
        stock: 28,
        image: '/images/item_poulet_braise.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Extra Plantains', price: 500 },
          { name: 'Sauce Pimentée', price: 0 },
          { name: 'Garniture Supplémentaire', price: 400 },
        ],
      },
      {
        id: 'p2',
        sku: 'TB-G02',
        name: 'Risotto Safrané aux Gambas',
        description: 'Risotto crémeux au safran, gambas poêlées aux herbes et zeste de citron.',
        category: 'grillades',
        price: 6500,
        badge: 'Spécialité du chef',
        stock: 14,
        image: '/images/item_risotto_gambas.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Sauce Vierge', price: 0 },
          { name: 'Frites de Plantain', price: 700 },
          { name: 'Légumes Grillés', price: 500 },
        ],
      },
      {
        id: 'p3',
        sku: 'TB-G03',
        name: 'Côtes d’Agneau Chimichurri',
        description: 'Côtes d’agneau saisies sur braise, sauce herbes fraîches, tomates rôties et pommes grenaille.',
        category: 'grillades',
        price: 5500,
        stock: 8,
        image: '/images/item_cotes_agneau.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [
          { name: 'Assaisonnement Fort', price: 200 },
          { name: 'Sans piment', price: 0 },
        ],
      },
      {
        id: 'p4',
        sku: 'TB-B01',
        name: 'Double Smash Signature',
        description: 'Double steak saisi, cheddar fondant, oignons caramélisés, sauce maison & aloco.',
        category: 'burger',
        price: 4200,
        originalPrice: 5000,
        badge: '-15%',
        stock: 34,
        image: '/images/item_burger_smash.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Extra Cheddar', price: 500 },
          { name: 'Œuf au plat', price: 400 },
          { name: 'Bacon grillé', price: 700 },
        ],
      },
      {
        id: 'p5',
        sku: 'TB-B02',
        name: 'Burger Doré Plantain',
        description: 'Pain brioché sésame, steak grillé, rondelles de plantain mûr & sauce épicée douce.',
        category: 'burger',
        price: 3800,
        stock: 22,
        image: '/images/dish_mboa_burger_1798203857726.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Extra Fromage', price: 500 },
          { name: 'Double Steak', price: 1200 },
        ],
      },
      {
        id: 'p6',
        sku: 'TB-W01',
        name: 'Wrap Bœuf Grillé',
        description: 'Galette toastée garnie de bœuf épicé, avocat frais, chou croquant & sauce yaourt.',
        category: 'wrap',
        price: 3500,
        badge: 'Populaire',
        stock: 26,
        image: '/images/item_wrap_suya.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Extra Avocat', price: 500 },
          { name: 'Fromage fondu', price: 400 },
        ],
      },
      {
        id: 'p7',
        sku: 'TB-W02',
        name: 'Bao Poulet Croustillant',
        description: 'Trio de baos vapeur, poulet épicé croustillant, chou rouge croquant et sauce sésame.',
        category: 'wrap',
        price: 3900,
        stock: 19,
        image: '/images/item_bao_poulet.jpg',
        ticketType: 'KOT',
        course: 'Plat principal',
        options: [
          { name: 'Supplément Frites', price: 600 },
          { name: 'Sauce Poivre Vert', price: 300 },
        ],
      },
      {
        id: 'p8',
        sku: 'TB-S01',
        name: 'Alloco Doré Maison',
        description: 'Bananes plantains mûres frites croustillantes servies avec une sauce tomate relevée.',
        category: 'side',
        price: 1500,
        stock: 48,
        image: '/images/item_alloco_dore.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Sauce Douce', price: 0 }],
      },
      {
        id: 'p9',
        sku: 'TB-S02',
        name: 'Plantains Sauce Poivre',
        description: 'Tranches de plantain caramélisées nappées d’une émulsion crémeuse au poivre vert.',
        category: 'side',
        price: 1800,
        stock: 7,
        image: '/images/item_plantain_sauce.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Extra Sauce', price: 300 }],
      },
      {
        id: 'p10',
        sku: 'TB-S03',
        name: 'Salade Poivrons Rôtis',
        description: 'Poivrons tricolores croquants, oignons rouges marinés, persil frais & citron vert.',
        category: 'side',
        price: 2000,
        stock: 25,
        image: '/images/item_salade_poivrons.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Vinaigrette Mangue', price: 200 }],
      },
      {
        id: 'p11',
        sku: 'TB-S04',
        name: 'Coleslaw Frais Maison',
        description: 'Chou violet et blanc finement émincé, carottes croquantes & crème citronnée légère.',
        category: 'side',
        price: 1500,
        stock: 30,
        image: '/images/item_coleslaw_epices.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Sans sauce', price: 0 }],
      },
      {
        id: 'p12',
        sku: 'TB-S05',
        name: 'Poke Bowl Saumon Mangue',
        description: 'Saumon frais, avocat fondant, mangue mûre, edamame et grains de sésame grillés.',
        category: 'side',
        price: 3800,
        stock: 16,
        image: '/images/item_poke_saumon.jpg',
        ticketType: 'KOT',
        course: 'Entrée',
        options: [{ name: 'Dés de Poulet', price: 800 }],
      },
      {
        id: 'p13',
        sku: 'TB-D01',
        name: 'Infusion Hibiscus Glacée',
        description: 'Infusion artisanale de fleurs d’hibiscus, menthe fraîche & pointe de vanille.',
        category: 'drink',
        price: 1200,
        badge: 'Fait maison',
        stock: 60,
        image: '/images/item_bissap_glace.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [
          { name: 'Sans sucre', price: 0 },
          { name: 'Glaçons extra', price: 0 },
        ],
      },
      {
        id: 'p14',
        sku: 'TB-D02',
        name: 'Cocktail Ambré Romarin',
        description: 'Orange sanguine fraîche, agrumes infusés et brin de romarin aromatique.',
        category: 'drink',
        price: 2200,
        stock: 52,
        image: '/images/item_cocktail_ambre.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [
          { name: 'Peu sucré', price: 0 },
          { name: 'Extra menthe', price: 0 },
        ],
      },
      {
        id: 'p15',
        sku: 'TB-D03',
        name: 'Duo Mocktails Fraîcheur',
        description: 'Assortiment dégustation réunissant notre infusion hibiscus et notre gingembre passion.',
        category: 'drink',
        price: 2400,
        originalPrice: 2700,
        badge: 'Duo',
        stock: 9,
        image: '/images/dish_tropical_drink_1798203860229.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        options: [{ name: 'Paille bambou', price: 0 }],
      },
      {
        id: 'p16',
        sku: 'TB-DS1',
        name: 'Brownie Cacao Intense',
        description: 'Brownie fondant au chocolat noir 70% parsemé de grué de cacao torréfié.',
        category: 'dessert',
        price: 2500,
        badge: 'Favori',
        stock: 18,
        image: '/images/item_brownie_cacao.jpg',
        ticketType: 'KOT',
        course: 'Dessert',
        options: [{ name: 'Boule Glace Vanille', price: 600 }],
      },
      {
        id: 'p17',
        sku: 'TB-DS2',
        name: 'Milkshake Vanille Caramel',
        description: 'Onctueux milkshake à la vanille bourbon, chantilly légère & filet de caramel.',
        category: 'dessert',
        price: 2200,
        stock: 21,
        image: '/images/item_milkshake_vanille.jpg',
        ticketType: 'BOT',
        course: 'Dessert',
        options: [{ name: 'Nappage chocolat', price: 300 }],
      },
      {
        id: 'p18',
        sku: 'TB-DS3',
        name: 'Panna Cotta Passion',
        description: 'Crème veloutée à la vanille, coulis passion-mangue et crumble de pistaches torréfiées.',
        category: 'dessert',
        price: 3200,
        originalPrice: 3800,
        badge: 'Promo',
        stock: 12,
        image: '/images/item_panna_cotta.jpg',
        ticketType: 'KOT',
        course: 'Dessert',
        options: [{ name: 'À partager (2 cuillères)', price: 0 }],
      },
      {
        id: 'p19',
        sku: 'TB-V01',
        name: 'Saint-Émilion Grand Cru (75 cl)',
        description: 'Vin rouge charnu et soyeux aux notes de cassis, mûre et chêne toasté.',
        category: 'vins',
        price: 38000,
        badge: 'Cave',
        stock: 14,
        image: '/images/item_wine_red_bordeaux.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2018',
        origin: 'Bordeaux, France',
        servingTemp: '17 °C',
        format: 'Bouteille 75 cl',
        options: [
          { name: 'Carafage à table (30 min)', price: 0 },
          { name: 'Second verre cristal', price: 0 },
        ],
      },
      {
        id: 'p20',
        sku: 'TB-V02',
        name: 'Chablis Premier Cru Blanc',
        description: 'Vin blanc vif et minéral aux arômes de citron confit et fleurs blanches.',
        category: 'vins',
        price: 29000,
        badge: 'Sélection',
        stock: 11,
        image: '/images/item_wine_white_chablis.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2021',
        origin: 'Bourgogne, France',
        servingTemp: '10 °C',
        format: 'Bouteille 75 cl',
        options: [{ name: 'Seau à glace à table', price: 0 }],
      },
      {
        id: 'p21',
        sku: 'TB-V03',
        name: 'Champagne Brut Prestige',
        description: 'Effervescence fine, notes de poire fraîche et brioche dorée pour vos célébrations.',
        category: 'vins',
        price: 65000,
        badge: 'Célébration',
        stock: 9,
        image: '/images/item_wine_champagne_brut.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '2016',
        origin: 'Reims, Champagne',
        servingTemp: '8 °C',
        format: 'Bouteille 75 cl',
        options: [{ name: 'Seau glacé à table', price: 0 }],
      },
      {
        id: 'p22',
        sku: 'TB-V04',
        name: 'Single Malt 18 Ans (Au verre)',
        description: 'Whisky écossais ambré vieilli en fûts de chêne, notes de miel et fumée douce.',
        category: 'vins',
        price: 12500,
        badge: '18 ans',
        stock: 18,
        image: '/images/item_whisky_single_malt.jpg',
        ticketType: 'BOT',
        course: 'Boisson',
        vintage: '18 ans',
        origin: 'Écosse · Speyside',
        servingTemp: '18 °C',
        format: 'Verre 5 cl · Bouteille 70 cl',
        options: [
          { name: 'Sphère de glace claire', price: 0 },
          { name: 'Bouteille entière 70 cl', price: 82500 },
        ],
      },
    ],
    orders: [
      {
        id: 'TB-2041',
        tableId: 'T1',
        zone: 'Salle principale',
        guestCount: 3,
        customerName: 'Famille Kamdem',
        customerPhone: '+237 677 12 34 56',
        remarks: 'Bien cuit pour le poulet, sauce à part.',
        assignedServerId: 's1',
        assignedServerName: 'Éric Mballa',
        items: [
          { productId: 'p1', name: 'Poulet Braisé Royal', price: 4500, quantity: 2, image: '/images/item_poulet_braise.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1, selectedOptions: [{ name: 'Extra Plantains', price: 500 }] },
          { productId: 'p13', name: 'Infusion Hibiscus Glacée', price: 1200, quantity: 3, image: '/images/item_bissap_glace.jpg', ticketType: 'BOT', course: 'Boisson', guestNumber: 2 },
        ],
        subtotal: 12600,
        discount: 0,
        serviceCharge: 0,
        tax: Math.round(12600 - 12600 / 1.1925),
        total: 12600,
        status: 'finished',
        paymentMethod: 'mobile',
        paymentProvider: 'orange_money',
        paymentReference: 'OM-491820',
        paymentPhone: '+237 691 22 33 44',
        paymentStatus: 'awaiting_cashier',
        clientPaidAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
        orderType: 'dine_in',
        createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
      },
      {
        id: 'TB-2042',
        tableId: 'T5',
        zone: 'Terrasse',
        guestCount: 2,
        customerName: 'Aïcha & Yvan',
        customerPhone: '+237 677 55 11 22',
        remarks: 'Servir les boissons immédiatement.',
        assignedServerId: 's2',
        assignedServerName: 'Clarisse Ngono',
        items: [
          { productId: 'p2', name: 'Risotto Safrané aux Gambas', price: 6500, quantity: 1, image: '/images/item_risotto_gambas.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
          { productId: 'p14', name: 'Cocktail Ambré Romarin', price: 2200, quantity: 2, image: '/images/item_cocktail_ambre.jpg', ticketType: 'BOT', course: 'Boisson', guestNumber: 2 },
        ],
        subtotal: 10900,
        discount: 0,
        serviceCharge: 0,
        tax: Math.round(10900 - 10900 / 1.1925),
        total: 10900,
        status: 'finished',
        paymentMethod: 'mobile',
        paymentProvider: 'mtn_momo',
        paymentReference: 'MOMO-772109',
        paymentPhone: '+237 677 55 11 22',
        paymentStatus: 'awaiting_cashier',
        clientPaidAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
        orderType: 'dine_in',
        createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
      },
      {
        id: 'TB-2043',
        tableId: 'T3',
        zone: 'Salle principale',
        guestCount: 2,
        customerName: 'Nadine Fotso',
        assignedServerId: null,
        assignedServerName: null,
        items: [
          { productId: 'p4', name: 'Double Smash Signature', price: 4200, quantity: 2, image: '/images/item_burger_smash.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
          { productId: 'p8', name: 'Alloco Doré Maison', price: 1500, quantity: 1, image: '/images/item_alloco_dore.jpg', ticketType: 'KOT', course: 'Entrée', guestNumber: 2 },
        ],
        subtotal: 9900,
        discount: 0,
        serviceCharge: 0,
        tax: Math.round(9900 - 9900 / 1.1925),
        total: 9900,
        status: 'preparing',
        paymentMethod: 'cash',
        paymentProvider: 'cash',
        paymentStatus: 'unpaid',
        orderType: 'dine_in',
        createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
      },
      {
        id: 'TB-2044',
        tableId: 'T7',
        zone: 'Terrasse',
        guestCount: 4,
        customerName: 'Table Équipe',
        remarks: 'Sans oignons sur 1 wrap.',
        assignedServerId: null,
        assignedServerName: null,
        items: [
          { productId: 'p6', name: 'Wrap Bœuf Grillé', price: 3500, quantity: 2, image: '/images/item_wrap_suya.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
          { productId: 'p3', name: 'Côtes d’Agneau Chimichurri', price: 5500, quantity: 2, image: '/images/item_cotes_agneau.jpg', ticketType: 'KOT', course: 'Entrée', guestNumber: 3 },
        ],
        subtotal: 18000,
        discount: 0,
        serviceCharge: 0,
        tax: Math.round(18000 - 18000 / 1.1925),
        total: 18000,
        status: 'pending',
        paymentMethod: 'mobile',
        paymentProvider: 'orange_money',
        paymentStatus: 'unpaid',
        orderType: 'dine_in',
        createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
      },
      {
        id: 'TB-2045',
        tableId: 'T8',
        zone: 'Salon VIP',
        guestCount: 5,
        customerName: 'M. Essomba',
        customerPhone: '+237 699 11 22 33',
        assignedServerId: 's3',
        assignedServerName: 'Boris Tchamba',
        items: [
          { productId: 'p1', name: 'Poulet Braisé Royal', price: 4500, quantity: 2, image: '/images/item_poulet_braise.jpg', ticketType: 'KOT', course: 'Plat principal' },
          { productId: 'p16', name: 'Brownie Cacao Intense', price: 2500, quantity: 2, image: '/images/item_brownie_cacao.jpg', ticketType: 'KOT', course: 'Dessert' },
          { productId: 'p15', name: 'Duo Mocktails Fraîcheur', price: 2400, quantity: 2, image: '/images/dish_tropical_drink_1798203860229.jpg', ticketType: 'BOT', course: 'Boisson' },
        ],
        subtotal: 18800,
        discount: 0,
        serviceCharge: 0,
        tax: Math.round(18800 - 18800 / 1.1925),
        total: 18800,
        status: 'served',
        paymentMethod: 'card',
        paymentProvider: 'card',
        paymentReference: 'CB-881203',
        paymentStatus: 'paid',
        cashierValidatedAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
        cashierName: 'Hélène Ngo',
        receiptPrintedAt: new Date(Date.now() - 1000 * 60 * 21).toISOString(),
        orderType: 'dine_in',
        createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
        servedAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
      },
    ],
    events: [
      {
        id: 'evt-init-1',
        type: 'payment_client',
        title: 'Dépôt Orange Money reçu',
        message: 'Table T1 (#TB-2041) · 12 600 FCFA · Réf OM-491820 à valider en Caisse.',
        targetRoles: ['server', 'cashier', 'admin'],
        orderId: 'TB-2041',
        tableId: 'T1',
        assignedServerId: 's1',
        createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
      },
      {
        id: 'evt-init-2',
        type: 'payment_client',
        title: 'Dépôt MTN MoMo reçu',
        message: 'Table T5 (#TB-2042) · 10 900 FCFA · Réf MOMO-772109 à valider en Caisse.',
        targetRoles: ['server', 'cashier', 'admin'],
        orderId: 'TB-2042',
        tableId: 'T5',
        assignedServerId: 's2',
        createdAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
      },
      {
        id: 'evt-init-3',
        type: 'reservation',
        title: 'Nouvelle réservation confirmée',
        message: 'Mme. Laure Nkeng · Table T4 (6 pers.) · Code TB-4821 à 20:00.',
        targetRoles: ['cashier', 'admin', 'server'],
        reservationCode: 'TB-4821',
        tableId: 'T4',
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      },
    ],
  };

  const skybar = createTenantInstance({
    id: 'tenant-skybar',
    name: 'SkyBar Hôtel Horizon',
    type: 'hotel_bar',
    city: 'Douala',
    country: 'Cameroun',
    ownerName: 'Yannick Bell',
    ownerEmail: 'direction@skybar-horizon.cm',
    ownerPhone: '+237 699 30 40 50',
    plan: 'entreprise',
    prefix: 'SB',
    currency: 'FCFA',
    paymentMethodLast: 'Carte bancaire',
    tableCount: 10,
    logoUrl: '/images/logos/skybar.jpg',
  });
  skybar.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 19).toISOString();
  skybar.tables[0].status = 'occupied';
  skybar.tables[2].status = 'billing';
  skybar.billingSettings.nextInvoiceNumber = 1044;
  skybar.orders = [
    {
      id: 'SB-1042',
      tableId: 'T1',
      zone: 'Rooftop',
      guestCount: 2,
      customerName: 'Suite 502',
      customerPhone: '+237 690 88 77 11',
      assignedServerId: `${skybar.id}-s2`,
      assignedServerName: 'Chantal Ngono',
      items: [
        { productId: 'sk1', name: 'Cocktail Ambré Romarin', price: 5500, quantity: 2, image: '/images/item_cocktail_ambre.jpg', ticketType: 'BOT', course: 'Boisson' },
        { productId: 'sk4', name: 'Côtes d’Agneau Chimichurri', price: 4500, quantity: 1, image: '/images/item_cotes_agneau.jpg', ticketType: 'KOT', course: 'Entrée' },
      ],
      subtotal: 15500,
      discount: 0,
      serviceCharge: 775,
      tax: Math.round(16275 - 16275 / 1.1925),
      total: 16275,
      status: 'preparing',
      paymentMethod: 'card',
      paymentProvider: 'card',
      paymentStatus: 'unpaid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 9).toISOString(),
    },
    {
      id: 'SB-1043',
      tableId: 'T3',
      zone: 'Bar Comptoir',
      guestCount: 4,
      customerName: 'Table Direction',
      customerPhone: '+237 699 30 40 50',
      assignedServerId: `${skybar.id}-s3`,
      assignedServerName: 'Kevin Service',
      items: [
        { productId: 'sk3', name: 'Duo Mocktails Prestige', price: 9500, quantity: 2, image: '/images/dish_tropical_drink_1798203860229.jpg', ticketType: 'BOT', course: 'Boisson' },
        { productId: 'sk7', name: 'Risotto Safrané aux Gambas', price: 11500, quantity: 1, image: '/images/item_risotto_gambas.jpg', ticketType: 'KOT', course: 'Plat principal' },
      ],
      subtotal: 30500,
      discount: 0,
      serviceCharge: 1525,
      tax: Math.round(32025 - 32025 / 1.1925),
      total: 32025,
      status: 'served',
      paymentMethod: 'mobile',
      paymentProvider: 'orange_money',
      paymentReference: 'OM-901244',
      paymentPhone: '+237 699 30 40 50',
      paymentStatus: 'paid',
      cashierValidatedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      cashierName: 'Responsable Caisse',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
      servedAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
    },
  ];

  const snack = createTenantInstance({
    id: 'tenant-snack',
    name: 'Urban Snack Express',
    type: 'snack',
    city: 'Libreville',
    country: 'Gabon',
    ownerName: 'Fabrice Obiang',
    ownerEmail: 'fabrice@urbansnack.ga',
    ownerPhone: '+241 06 11 22 33',
    plan: 'essentiel',
    prefix: 'US',
    currency: 'FCFA',
    paymentMethodLast: 'MTN MoMo',
    tableCount: 6,
    logoUrl: '/images/logos/snack.jpg',
  });
  snack.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString();
  snack.tables[0].status = 'occupied';
  snack.billingSettings.nextInvoiceNumber = 1018;
  snack.orders = [
    {
      id: 'US-1017',
      tableId: 'T1',
      zone: 'Comptoir',
      guestCount: 2,
      customerName: 'Junior K.',
      customerPhone: '+241 07 44 55 66',
      assignedServerId: `${snack.id}-s2`,
      assignedServerName: 'Chantal Ngono',
      items: [
        { productId: 'sn1', name: 'Smash Burger Express', price: 2500, quantity: 2, image: '/images/item_burger_smash.jpg', ticketType: 'KOT', course: 'Plat principal' },
        { productId: 'sn5', name: 'Bissap Frais 50cl', price: 800, quantity: 2, image: '/images/item_bissap_glace.jpg', ticketType: 'BOT', course: 'Boisson' },
      ],
      subtotal: 6600,
      discount: 0,
      serviceCharge: 0,
      tax: Math.round(6600 - 6600 / 1.1925),
      total: 6600,
      status: 'finished',
      paymentMethod: 'mobile',
      paymentProvider: 'mtn_momo',
      paymentReference: 'MOMO-334189',
      paymentStatus: 'paid',
      cashierValidatedAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
      cashierName: 'Responsable Caisse',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 19).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
  ];

  const notifications: NotificationLog[] = [
    {
      id: 'notif-seed-1',
      tenantId: 'tenant-bistro',
      tenantName: 'TableoX Bistro',
      channel: 'sms',
      recipientPhone: '+237 691 22 33 44',
      recipientName: 'Famille Kamdem',
      orderId: 'TB-2041',
      title: 'SMS confirmation paiement #TB-2041',
      body: 'TableoX Bistro : Votre paiement Orange Money de 12 600 FCFA (Réf OM-491820) est bien reçu. Merci pour votre visite !',
      status: 'simulated',
      createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    },
    {
      id: 'notif-seed-2',
      tenantId: 'tenant-bistro',
      tenantName: 'TableoX Bistro',
      channel: 'whatsapp',
      recipientPhone: '+237 691 22 33 44',
      recipientName: 'Famille Kamdem',
      orderId: 'TB-2041',
      title: 'WhatsApp récap facture #TB-2041',
      body: 'Bonjour Famille Kamdem, voici le récapitulatif de votre facture #TB-2041 chez TableoX Bistro :\n- 2x Poulet Braisé Royal (9 000 FCFA)\n- 3x Infusion Hibiscus Glacée (3 600 FCFA)\nTotal payé : 12 600 FCFA via Orange Money.\nRéf : OM-491820',
      whatsappUrl: `https://wa.me/237691223344?text=${encodeURIComponent(
        'Bonjour Famille Kamdem, voici votre facture #TB-2041 chez TableoX Bistro. Total : 12 600 FCFA (Orange Money, Réf OM-491820).'
      )}`,
      status: 'simulated',
      createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    },
    {
      id: 'notif-seed-3',
      tenantId: 'tenant-skybar',
      tenantName: 'SkyBar Hôtel Horizon',
      channel: 'whatsapp',
      recipientPhone: '+237 699 30 40 50',
      recipientName: 'Table Direction',
      orderId: 'SB-1043',
      title: 'WhatsApp récap facture #SB-1043',
      body: 'Bonjour Table Direction, votre facture #SB-1043 chez SkyBar Hôtel Horizon (32 025 FCFA) a été validée par la caisse. Merci !',
      whatsappUrl: `https://wa.me/237699304050?text=${encodeURIComponent(
        'Facture #SB-1043 - SkyBar Hôtel Horizon. Total validé : 32 025 FCFA.'
      )}`,
      status: 'simulated',
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    },
  ];

  const cave = createTenantInstance({
    id: 'tenant-cave',
    name: 'La Réserve des Grands Crus',
    type: 'wine_cellar',
    city: 'Douala',
    country: 'Cameroun',
    ownerName: 'Henri-Paul Mbarga',
    ownerEmail: 'sommelier@reserve-grandscrus.cm',
    ownerPhone: '+237 698 40 55 10',
    plan: 'entreprise',
    prefix: 'RC',
    currency: 'FCFA',
    paymentMethodLast: 'Carte bancaire',
    tableCount: 8,
    logoUrl: '/images/logos/cave.svg',
  });
  cave.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString();
  cave.billingSettings.tagline = 'Cave à vin, grands crus & whiskies rares en dégustation privée';
  cave.billingSettings.address = 'Rue Joss, Bonanjo, Douala, Cameroun';
  cave.billingSettings.nextInvoiceNumber = 3015;
  cave.servers = [
    {
      id: `${cave.id}-s1`,
      name: 'Henri-Paul Mbarga',
      email: 'sommelier@reserve-grandscrus.cm',
      phone: '+237 698 40 55 10',
      role: 'Chef Sommelier',
      roleKey: 'admin',
      zone: 'Cave Privée',
      available: true,
      active: true,
      avatarInitials: 'HM',
    },
    {
      id: `${cave.id}-s2`,
      name: 'Claire Atangana',
      email: 'degustation@reserve-grandscrus.cm',
      phone: '+237 698 40 55 11',
      role: 'Sommelière de salle',
      roleKey: 'server',
      zone: 'Salon Dégustation',
      available: true,
      active: true,
      avatarInitials: 'CA',
    },
    {
      id: `${cave.id}-s3`,
      name: 'Marc-Antoine K.',
      email: 'caviste@reserve-grandscrus.cm',
      phone: '+237 698 40 55 12',
      role: 'Caviste & Service Bar',
      roleKey: 'kitchen',
      zone: 'Bar Comptoir',
      available: true,
      active: true,
      avatarInitials: 'MK',
    },
    {
      id: `${cave.id}-s4`,
      name: 'Nadine Caisse',
      email: 'caisse@reserve-grandscrus.cm',
      phone: '+237 698 40 55 13',
      role: 'Caissière',
      roleKey: 'cashier',
      zone: 'Caisse',
      available: true,
      active: true,
      avatarInitials: 'NC',
    },
  ];
  cave.tables[0].status = 'occupied';
  cave.tables[2].status = 'reserved';
  cave.reservations = [
    {
      id: 'res-cave-1',
      code: 'RC-5504',
      customerName: 'M. & Mme. Biya-Ngo',
      customerPhone: '+237 691 77 88 22',
      customerEmail: 'degustation.vip@email.cm',
      date: today,
      time: '19:30',
      guestCount: 4,
      tableId: 'T3',
      zone: 'Cave Privée',
      notes: 'Dégustation Saint-Émilion 2018 & Single Malt 18 ans.',
      status: 'confirmed',
      createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    },
  ];
  cave.orders = [
    {
      id: 'RC-3011',
      tableId: 'T1',
      zone: 'Cave Privée',
      guestCount: 3,
      customerName: 'Cercle Bonanjo',
      customerPhone: '+237 699 22 44 88',
      remarks: 'Carafage à table souhaité pour le Saint-Émilion.',
      assignedServerId: `${cave.id}-s2`,
      assignedServerName: 'Claire Atangana',
      items: [
        { productId: 'cv1', name: 'Château Saint-Émilion Grand Cru', price: 48000, quantity: 1, image: '/images/item_wine_red_bordeaux.jpg', ticketType: 'BOT', course: 'Boisson', selectedOptions: [{ name: 'Carafage en cristal à table', price: 0 }] },
        { productId: 'cv7', name: 'Côtes d’Agneau aux Herbes', price: 9500, quantity: 2, image: '/images/item_cotes_agneau.jpg', ticketType: 'KOT', course: 'Entrée' },
      ],
      subtotal: 67000,
      discount: 0,
      serviceCharge: 0,
      tax: Math.round(67000 - 67000 / 1.1925),
      total: 67000,
      status: 'preparing',
      paymentMethod: 'card',
      paymentProvider: 'card',
      paymentStatus: 'unpaid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
    },
    {
      id: 'RC-3012',
      tableId: 'T4',
      zone: 'Salon Dégustation',
      guestCount: 2,
      customerName: 'M. Kouamé',
      customerPhone: '+237 677 10 90 30',
      assignedServerId: `${cave.id}-s2`,
      assignedServerName: 'Claire Atangana',
      items: [
        { productId: 'cv6', name: 'Pure Malt Réserve Japonaise', price: 19500, quantity: 2, image: '/images/item_whisky_reserve.jpg', ticketType: 'BOT', course: 'Boisson' },
      ],
      subtotal: 39000,
      discount: 0,
      serviceCharge: 0,
      tax: Math.round(39000 - 39000 / 1.1925),
      total: 39000,
      status: 'served',
      paymentMethod: 'mobile',
      paymentProvider: 'orange_money',
      paymentReference: 'OM-618204',
      paymentStatus: 'paid',
      cashierValidatedAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
      cashierName: 'Nadine Caisse',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 52).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 44).toISOString(),
      servedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
  ];

  return {
    tenants: {
      [bistro.id]: bistro,
      [cave.id]: cave,
      [skybar.id]: skybar,
      [snack.id]: snack,
    },
    notifications,
  };
}

function migrateLocalWineCellarData(parsed: LocalDbState): LocalDbState {
  const seed = buildSeedLocalState();
  const tenants = { ...parsed.tenants };
  let notifications = Array.isArray(parsed.notifications) ? [...parsed.notifications] : [];
  let changed = false;

  if (!tenants['tenant-cave'] && seed.tenants['tenant-cave']) {
    tenants['tenant-cave'] = seed.tenants['tenant-cave'];
    changed = true;
  }

  const bistro = tenants['tenant-bistro'];
  const seedBistro = seed.tenants['tenant-bistro'];
  if (bistro && seedBistro) {
    if (!bistro.categories.some((c) => c.id === 'vins')) {
      bistro.categories = [
        ...bistro.categories.slice(0, -1),
        { id: 'vins', label: 'Vins & Spiritueux', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
        ...bistro.categories.slice(-1),
      ];
      changed = true;
    }
    const existingIds = new Set(bistro.products.map((p) => p.id));
    const missingWines = seedBistro.products.filter(
      (p) => p.category === 'vins' && !existingIds.has(p.id)
    );
    if (missingWines.length > 0) {
      bistro.products = [...bistro.products, ...missingWines];
      changed = true;
    }
  }

  const skybar = tenants['tenant-skybar'];
  const seedSkybar = seed.tenants['tenant-skybar'];
  if (skybar && seedSkybar) {
    if (!skybar.categories.some((c) => c.id === 'vins')) {
      skybar.categories = [
        ...skybar.categories.slice(0, 1),
        { id: 'vins', label: 'Vins & Spiritueux', icon: 'fa-solid fa-wine-glass', ticketType: 'BOT' },
        ...skybar.categories.slice(1),
      ];
      changed = true;
    }
    const existingSkIds = new Set(skybar.products.map((p) => p.id));
    const missingSkWines = seedSkybar.products.filter(
      (p) => p.category === 'vins' && !existingSkIds.has(p.id)
    );
    if (missingSkWines.length > 0) {
      skybar.products = [...skybar.products, ...missingSkWines];
      changed = true;
    }
  }

  const nextState = { tenants, notifications };
  if (changed) saveLocalState(nextState);
  return nextState;
}

export function loadLocalState(): LocalDbState {
  if (typeof window === 'undefined') {
    return buildSeedLocalState();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDbState;
      if (parsed && parsed.tenants && Object.keys(parsed.tenants).length > 0) {
        return migrateLocalWineCellarData(parsed);
      }
    }
  } catch {
    // Ignore storage access or malformed JSON issues
  }
  const seeded = buildSeedLocalState();
  saveLocalState(seeded);
  return seeded;
}

export function saveLocalState(state: LocalDbState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function getTenantSummaries(tenants: Record<string, LocalTenantInstance>): TenantSummary[] {
  return Object.values(tenants).map((t) => {
    const revenue = t.orders
      .filter((o) => o.paymentStatus === 'paid' || o.paymentStatus === 'awaiting_cashier')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    return {
      id: t.id,
      slug: t.slug,
      name: t.name,
      type: t.type,
      city: t.city,
      country: t.country,
      ownerName: t.ownerName,
      ownerEmail: t.ownerEmail,
      ownerPhone: t.ownerPhone,
      plan: t.plan,
      monthlyPrice: t.monthlyPrice,
      status: t.status,
      currency: t.billingSettings.currency || 'FCFA',
      paymentMethodLast: t.paymentMethodLast,
      createdAt: t.createdAt,
      tablesCount: t.tables.length,
      productsCount: t.products.length,
      usersCount: t.servers.length,
      ordersCount: t.orders.length,
      revenue,
      logoUrl: t.billingSettings.logoUrl || defaultLogoForType(t.type),
    };
  });
}

export function pickAvailableServer(
  tenant: LocalTenantInstance,
  preferredServerId?: string
): ServerStaff | null {
  const serverPool = tenant.servers.filter((s) => s.active !== false && s.roleKey === 'server');
  if (preferredServerId) {
    const explicit =
      serverPool.find((s) => s.id === preferredServerId) ||
      tenant.servers.find((s) => s.id === preferredServerId);
    if (explicit) return explicit;
  }
  const availableList = serverPool.filter((s) => s.available);
  const pool = availableList.length > 0 ? availableList : serverPool;
  if (pool.length === 0) return null;

  const workload = pool.map((srv) => ({
    server: srv,
    activeCount: tenant.orders.filter(
      (o) => o.assignedServerId === srv.id && o.status === 'finished'
    ).length,
  }));
  workload.sort((a, b) => a.activeCount - b.activeCount);
  const minLoad = workload[0].activeCount;
  const leastBusy = workload.filter((w) => w.activeCount === minLoad);
  return leastBusy[Math.floor(Math.random() * leastBusy.length)].server;
}

export function buildOrderNotifications(
  tenant: LocalTenantInstance,
  order: Order,
  trigger: 'payment_initiated' | 'payment_validated'
): [NotificationLog, NotificationLog] {
  const currency = tenant.billingSettings.currency || 'FCFA';
  const rawPhone = String(
    order.paymentPhone || order.customerPhone || tenant.billingSettings.phone || '+237 692303995'
  ).trim();
  const waDigits = digitsOnly(rawPhone) || '237692303995';
  const providerLabel =
    order.paymentProvider === 'orange_money'
      ? 'Orange Money'
      : order.paymentProvider === 'mtn_momo'
        ? 'MTN MoMo'
        : order.paymentProvider === 'card'
          ? 'Carte bancaire'
          : 'Espèces';

  const itemsLines = (order.items || [])
    .map((item) => `- ${item.quantity}x ${item.name} (${formatMoney(item.price * item.quantity, currency)})`)
    .join('\n');

  const statusLine =
    trigger === 'payment_validated'
      ? 'Paiement validé par la caisse.'
      : 'Paiement reçu, en cours de validation finale en caisse.';

  const locationLine =
    order.orderType === 'delivery'
      ? `Livraison (${order.deliveryQuarter || order.zone || 'Adresse'} : ${order.deliveryAddress || 'à confirmer'})`
      : order.orderType === 'takeaway'
        ? 'À emporter'
        : `Table ${order.tableId}`;

  const smsBody = `${tenant.name} : Confirmation #${order.id} (${formatMoney(order.total, currency)}) via ${providerLabel}${order.paymentReference ? ` Réf ${order.paymentReference}` : ''}. ${locationLine}. ${statusLine}`;
  const waBody = `Bonjour ${order.customerName || 'Client'},\nVoici le récapitulatif de votre facture #${order.id} chez ${tenant.name} (${locationLine}) :\n${itemsLines}\n\nTotal : ${formatMoney(order.total, currency)}\nMode : ${providerLabel}${order.paymentReference ? `\nRéf : ${order.paymentReference}` : ''}\n${statusLine}\nContact : +237 692303995\nMerci pour votre confiance !`;

  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(waBody)}`;
  const nowIso = new Date().toISOString();

  const smsLog: NotificationLog = {
    id: `notif-sms-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    tenantId: tenant.id,
    tenantName: tenant.name,
    channel: 'sms',
    recipientPhone: rawPhone,
    recipientName: order.customerName || 'Client',
    orderId: order.id,
    title: `SMS ${trigger === 'payment_validated' ? 'validation' : 'confirmation'} #${order.id}`,
    body: smsBody,
    status: 'simulated',
    createdAt: nowIso,
  };

  const waLog: NotificationLog = {
    id: `notif-wa-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    tenantId: tenant.id,
    tenantName: tenant.name,
    channel: 'whatsapp',
    recipientPhone: rawPhone,
    recipientName: order.customerName || 'Client',
    orderId: order.id,
    title: `WhatsApp facture #${order.id}`,
    body: waBody,
    whatsappUrl: waUrl,
    status: 'simulated',
    createdAt: nowIso,
  };

  return [waLog, smsLog];
}

export function normalizeRoleKey(roleKey?: UserRoleKey): UserRoleKey {
  if (roleKey === 'admin' || roleKey === 'cashier' || roleKey === 'kitchen' || roleKey === 'server' || roleKey === 'host') {
    return roleKey;
  }
  return 'server';
}
