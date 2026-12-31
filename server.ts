import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import next from 'next';
import { parse } from 'url';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DATA_SNAPSHOT_PATH = '/tmp/tableo-tenants.json';

type UserRoleKey = 'admin' | 'cashier' | 'kitchen' | 'server' | 'host';
type TenantType = 'restaurant' | 'hotel_bar' | 'snack' | 'cafe' | 'lounge' | 'canteen' | 'wine_cellar';
type SubscriptionPlan = 'essentiel' | 'pro' | 'entreprise';
type TenantStatus = 'active' | 'suspended';

type ServerStaff = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  roleKey: UserRoleKey;
  zone: string;
  available: boolean;
  active: boolean;
  avatarInitials: string;
};

type ServiceCategory = {
  id: string;
  label: string;
  icon: string;
  ticketType: 'KOT' | 'BOT';
};

type RestaurantTable = {
  id: string;
  label: string;
  zone: string;
  seats: number;
  status: 'vacant' | 'reserved' | 'occupied' | 'billing' | 'merged';
};

type Reservation = {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  time: string;
  guestCount: number;
  tableId: string;
  zone: string;
  notes: string;
  status: 'confirmed' | 'checked_in' | 'completed' | 'cancelled';
  createdAt: string;
};

type LiveEvent = {
  id: string;
  type: 'reservation' | 'checkin' | 'order' | 'kitchen' | 'payment_client' | 'payment_validated' | 'print' | 'notification';
  title: string;
  message: string;
  targetRoles: Array<'client' | 'server' | 'kitchen' | 'cashier' | 'admin' | 'superadmin'>;
  orderId?: string;
  reservationCode?: string;
  tableId?: string;
  assignedServerId?: string | null;
  createdAt: string;
};

type NotificationLog = {
  id: string;
  tenantId: string;
  tenantName: string;
  channel: 'sms' | 'whatsapp';
  recipientPhone: string;
  recipientName: string;
  orderId: string;
  title: string;
  body: string;
  whatsappUrl?: string;
  status: 'sent' | 'simulated';
  createdAt: string;
};

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  stock: number;
  image: string;
  ticketType: 'KOT' | 'BOT';
  course: 'Entrée' | 'Plat principal' | 'Boisson' | 'Dessert';
  vintage?: string;
  origin?: string;
  servingTemp?: string;
  format?: string;
  options?: { name: string; price: number }[];
};

const DEFAULT_MENU_BADGES: string[] = [
  'Spécialité du chef',
  'Recommandé',
  'Populaire',
  'Fait maison',
  'Promo',
  'Nouveau',
];

type BillingSettings = {
  institutionName: string;
  legalName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  taxId: string;
  currency: string;
  logoUrl?: string;
  menuBadges?: string[];
  vatEnabled: boolean;
  vatRate: number;
  vatIncluded: boolean;
  serviceChargeRate: number;
  defaultDiscountRate: number;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  receiptFooter: string;
  showQrOnReceipt: boolean;
  qrMode: 'invoice' | 'menu' | 'payment';
  qrBaseUrl: string;
  acceptedPayments: {
    mobile: boolean;
    cash: boolean;
    card: boolean;
  };
};

type TenantInstance = {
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
  orders: any[];
  events: LiveEvent[];
};

const PLAN_PRICES: Record<SubscriptionPlan, number> = {
  essentiel: 0,
  pro: 19000,
  entreprise: 39000,
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function slugify(input: string): string {
  return (
    String(input || 'espace')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `espace-${Date.now()}`
  );
}

function generateReservationCode(prefix = 'TB'): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix.slice(0, 2).toUpperCase()}-${num}`;
}

function formatAmount(amount: number, currency: string): string {
  const code = (currency || 'FCFA').trim();
  const isZeroDec = ['FCFA', 'XAF', 'FCFA (XOF)', 'XOF', 'GNF', 'CDF', 'FC'].includes(code);
  const decimals = code === 'DT' || code === 'TND' ? 3 : isZeroDec ? 0 : 2;
  const formatted = (Number.isFinite(amount) ? amount : 0).toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ' ').replace('.', ',');
  return `${formatted} ${code}`;
}

function digitsOnly(phone: string): string {
  return String(phone || '').replace(/\D+/g, '');
}

function buildStarterProducts(type: TenantType, skuPrefix: string): Product[] {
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

function defaultLogoForType(type: TenantType): string {
  if (type === 'wine_cellar') return '/images/logos/cave.svg';
  if (type === 'hotel_bar' || type === 'lounge') return '/images/logos/skybar.jpg';
  if (type === 'snack') return '/images/logos/snack.jpg';
  return '/images/logos/bistro.jpg';
}

function createTenantInstance(params: {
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
}): TenantInstance {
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
      menuBadges: [...DEFAULT_MENU_BADGES],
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
        message: `Base de données simulée provisionnée avec le forfait ${params.plan.toUpperCase()}.`,
        targetRoles: ['admin', 'superadmin'],
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function buildSeedState(): {
  tenants: Record<string, TenantInstance>;
  notifications: NotificationLog[];
} {
  const today = new Date().toISOString().slice(0, 10);

  const bistro: TenantInstance = {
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
      menuBadges: [...DEFAULT_MENU_BADGES],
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
        message: 'Table T5 (#TB-2042) · 9 500 FCFA · Réf MOMO-772109 à valider en Caisse.',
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

function migrateWineCellarSnapshot(
  tenants: Record<string, TenantInstance>,
  notifications: NotificationLog[]
): { tenants: Record<string, TenantInstance>; notifications: NotificationLog[] } {
  const seed = buildSeedState();
  const nextTenants = { ...tenants };
  let changed = false;

  if (!nextTenants['tenant-cave'] && seed.tenants['tenant-cave']) {
    nextTenants['tenant-cave'] = seed.tenants['tenant-cave'];
    changed = true;
  }

  const bistro = nextTenants['tenant-bistro'];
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

  const skybar = nextTenants['tenant-skybar'];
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

  if (changed) {
    schedulePersist(nextTenants, notifications);
  }
  return { tenants: nextTenants, notifications };
}

function loadState(): { tenants: Record<string, TenantInstance>; notifications: NotificationLog[] } {
  try {
    if (fs.existsSync(DATA_SNAPSHOT_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DATA_SNAPSHOT_PATH, 'utf-8'));
      if (raw && raw.tenants && Object.keys(raw.tenants).length > 0) {
        return migrateWineCellarSnapshot(
          raw.tenants,
          Array.isArray(raw.notifications) ? raw.notifications : []
        );
      }
    }
  } catch {
    // Fallback cleanly to fresh simulated seed data
  }
  return buildSeedState();
}

let persistTimer: NodeJS.Timeout | null = null;
function schedulePersist(tenants: Record<string, TenantInstance>, notifications: NotificationLog[]) {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      fs.writeFileSync(
        DATA_SNAPSHOT_PATH,
        JSON.stringify({ tenants, notifications }),
        'utf-8'
      );
    } catch {
      // Ignore write failures in read-only environments
    }
  }, 250);
}

app.prepare().then(() => {
  const server = express();
  server.use(express.json({ limit: '6mb' }));
  server.use('/uploads', express.static(UPLOADS_DIR));

  server.get('/api/realtime-status', (_req, res) => {
    res.json({ socket: true });
  });

  server.post('/api/upload', (req, res) => {
    try {
      const { dataUrl } = req.body || {};
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'Format image invalide.' });
        return;
      }
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Type MIME non autorisé (PNG, JPG, WebP, GIF).' });
        return;
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        res.status(413).json({ error: 'Image trop volumineuse (max 4 Mo).' });
        return;
      }
      const safeName = `prod-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);
      res.json({ url: `/uploads/${safeName}` });
    } catch {
      res.status(500).json({ error: "Impossible d'enregistrer l'image." });
    }
  });

  const httpServer = createServer(server);
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  const loaded = loadState();
  let tenants: Record<string, TenantInstance> = loaded.tenants;
  let notifications: NotificationLog[] = loaded.notifications;

  const getTenantSummaries = () =>
    Object.values(tenants).map((t) => {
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

  const saveAll = () => schedulePersist(tenants, notifications);

  const resolveTenant = (socket: Socket): TenantInstance => {
    const tid = socket.data?.tenantId;
    if (tid && tenants[tid]) return tenants[tid];
    const fallback = tenants['tenant-bistro'] || Object.values(tenants)[0];
    socket.data.tenantId = fallback.id;
    return fallback;
  };

  const emitInitToSocket = (socket: Socket, tenant: TenantInstance) => {
    socket.emit('init', {
      tenantId: tenant.id,
      orders: tenant.orders,
      products: tenant.products,
      tables: tenant.tables,
      servers: tenant.servers,
      categories: tenant.categories,
      reservations: tenant.reservations,
      billingSettings: tenant.billingSettings,
      events: tenant.events,
      tenants: getTenantSummaries(),
      notifications,
    });
  };

  const broadcastTenants = () => {
    io.emit('tenants_updated', getTenantSummaries());
    saveAll();
  };

  const pushEvent = (tenant: TenantInstance, event: Omit<LiveEvent, 'id' | 'createdAt'>) => {
    const entry: LiveEvent = {
      ...event,
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    tenant.events = [entry, ...tenant.events].slice(0, 80);
    io.to(tenant.id).emit('live_event', entry);
    saveAll();
  };

  const pickAvailableServer = (tenant: TenantInstance, preferredServerId?: string): ServerStaff | null => {
    const serverPool = tenant.servers.filter((s) => s.active && s.roleKey === 'server');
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
  };

  const dispatchOrderNotifications = (
    tenant: TenantInstance,
    order: any,
    trigger: 'payment_initiated' | 'payment_validated'
  ) => {
    const currency = tenant.billingSettings.currency || 'FCFA';
    const rawPhone = String(order.paymentPhone || order.customerPhone || tenant.billingSettings.phone || '+237 692303995').trim();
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
      .map((item: any) => `- ${item.quantity}x ${item.name} (${formatAmount(item.price * item.quantity, currency)})`)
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

    const smsBody = `${tenant.name} : Confirmation #${order.id} (${formatAmount(order.total, currency)}) via ${providerLabel}${order.paymentReference ? ` Réf ${order.paymentReference}` : ''}. ${locationLine}. ${statusLine}`;
    const waBody = `Bonjour ${order.customerName || 'Client'},\nVoici le récapitulatif de votre facture #${order.id} chez ${tenant.name} (${locationLine}) :\n${itemsLines}\n\nTotal : ${formatAmount(order.total, currency)}\nMode : ${providerLabel}${order.paymentReference ? `\nRéf : ${order.paymentReference}` : ''}\n${statusLine}\nContact : +237 692303995\nMerci pour votre confiance !`;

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

    notifications = [waLog, smsLog, ...notifications].slice(0, 200);
    io.emit('notifications_updated', notifications);
    io.to(tenant.id).emit('notification_sent', { orderId: order.id, sms: smsLog, whatsapp: waLog });
    saveAll();
  };

  io.on('connection', (socket) => {
    const defaultTenant = tenants['tenant-bistro'] || Object.values(tenants)[0];
    socket.data.tenantId = defaultTenant.id;
    socket.join(defaultTenant.id);
    emitInitToSocket(socket, defaultTenant);

    // === MULTI-TENANT SWITCHING & ONBOARDING ===
    socket.on('switch_tenant', ({ tenantId }) => {
      const target = tenants[tenantId];
      if (!target) return;
      if (socket.data.tenantId) socket.leave(socket.data.tenantId);
      socket.data.tenantId = target.id;
      socket.join(target.id);
      emitInitToSocket(socket, target);
    });

    socket.on('create_tenant', (payload) => {
      const cleanName = String(payload?.name || '').trim();
      if (!cleanName) return;

      const baseSlug = slugify(cleanName);
      let id = `tenant-${baseSlug}`;
      while (tenants[id]) {
        id = `tenant-${baseSlug}-${Math.floor(100 + Math.random() * 899)}`;
      }

      const plan: SubscriptionPlan =
        payload.plan === 'entreprise' || payload.plan === 'essentiel' ? payload.plan : 'pro';
      const type: TenantType =
        ['restaurant', 'hotel_bar', 'snack', 'cafe', 'lounge', 'canteen', 'wine_cellar'].includes(payload.type)
          ? payload.type
          : 'restaurant';

      const created = createTenantInstance({
        id,
        name: cleanName,
        type,
        city: String(payload.city || 'Yaoundé').trim(),
        country: String(payload.country || 'Cameroun').trim(),
        ownerName: String(payload.ownerName || 'Direction').trim(),
        ownerEmail: String(payload.ownerEmail || `contact@${baseSlug}.tableox.app`).trim(),
        ownerPhone: String(payload.ownerPhone || '+237 690 00 00 00').trim(),
        plan,
        currency: String(payload.currency || 'FCFA').trim(),
        paymentMethodLast: String(payload.paymentMethod || 'Orange Money').trim(),
      });

      tenants[created.id] = created;

      // Switch creator socket straight into the newly provisioned database instance
      if (socket.data.tenantId) socket.leave(socket.data.tenantId);
      socket.data.tenantId = created.id;
      socket.join(created.id);

      const onboardingSms: NotificationLog = {
        id: `notif-onb-${Date.now()}`,
        tenantId: created.id,
        tenantName: created.name,
        channel: 'sms',
        recipientPhone: created.ownerPhone,
        recipientName: created.ownerName,
        orderId: `SUB-${created.billingSettings.invoicePrefix}`,
        title: `Activation espace ${created.name}`,
        body: `Bienvenue sur TableoX ! Votre espace ${created.name} (forfait ${plan.toUpperCase()}) est actif avec base de données dédiée.`,
        status: 'simulated',
        createdAt: new Date().toISOString(),
      };
      notifications = [onboardingSms, ...notifications].slice(0, 200);

      broadcastTenants();
      io.emit('notifications_updated', notifications);
      emitInitToSocket(socket, created);
      socket.emit('tenant_created_ack', { tenantId: created.id, name: created.name });
    });

    socket.on('update_tenant', ({ tenantId, patch }) => {
      const target = tenants[tenantId];
      if (!target || !patch) return;

      if (typeof patch.name === 'string' && patch.name.trim()) {
        target.name = patch.name.trim();
        target.billingSettings.institutionName = target.name;
      }
      if (patch.plan === 'essentiel' || patch.plan === 'pro' || patch.plan === 'entreprise') {
        target.plan = patch.plan;
        target.monthlyPrice = PLAN_PRICES[patch.plan as SubscriptionPlan];
      }
      if (patch.status === 'active' || patch.status === 'suspended') {
        target.status = patch.status;
      }
      if (typeof patch.city === 'string') target.city = patch.city.trim();
      if (typeof patch.country === 'string') target.country = patch.country.trim();
      if (typeof patch.ownerName === 'string') target.ownerName = patch.ownerName.trim();
      if (typeof patch.ownerPhone === 'string') target.ownerPhone = patch.ownerPhone.trim();
      if (typeof patch.type === 'string') target.type = patch.type as TenantType;
      if (typeof patch.currency === 'string' && patch.currency.trim()) target.billingSettings.currency = patch.currency.trim();
      if (typeof patch.logoUrl === 'string') target.billingSettings.logoUrl = patch.logoUrl.trim();

      broadcastTenants();
      io.to(target.id).emit('billing_updated', target.billingSettings);
    });

    socket.on('delete_tenant', ({ tenantId }) => {
      const keys = Object.keys(tenants);
      if (keys.length <= 1 || !tenants[tenantId]) return;
      delete tenants[tenantId];
      const fallback = Object.values(tenants)[0];
      io.in(tenantId).fetchSockets().then((sockets) => {
        sockets.forEach((s) => {
          s.leave(tenantId);
          s.join(fallback.id);
          s.data.tenantId = fallback.id;
          emitInitToSocket(s as unknown as Socket, fallback);
        });
      });
      broadcastTenants();
    });

    socket.on('resend_notification', ({ notificationId }) => {
      const found = notifications.find((n) => n.id === notificationId);
      if (!found) return;
      const resent: NotificationLog = {
        ...found,
        id: `notif-re-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        title: `${found.title} (renvoyé)`,
        status: 'sent',
        createdAt: new Date().toISOString(),
      };
      notifications = [resent, ...notifications].slice(0, 200);
      io.emit('notifications_updated', notifications);
      saveAll();
    });

    // === RÉSERVATIONS & CHECK-IN PAR CODE ===
    socket.on('create_reservation', (payload) => {
      const tenant = resolveTenant(socket);
      let code = generateReservationCode(tenant.billingSettings.invoicePrefix);
      while (tenant.reservations.some((r) => r.code === code)) {
        code = generateReservationCode(tenant.billingSettings.invoicePrefix);
      }
      const chosenTable =
        tenant.tables.find((t) => t.id === payload.tableId) ||
        tenant.tables.find((t) => t.status === 'vacant' && t.seats >= (payload.guestCount || 2)) ||
        tenant.tables[0];

      const reservation: Reservation = {
        id: `res-${Date.now()}`,
        code,
        customerName: String(payload.customerName || 'Client').trim(),
        customerPhone: String(payload.customerPhone || '').trim(),
        customerEmail: String(payload.customerEmail || '').trim(),
        date: payload.date || new Date().toISOString().slice(0, 10),
        time: payload.time || '20:00',
        guestCount: Math.max(1, Math.min(8, Number(payload.guestCount) || 2)),
        tableId: chosenTable ? chosenTable.id : 'T1',
        zone: payload.zone || (chosenTable ? chosenTable.zone : 'Salle principale'),
        notes: String(payload.notes || '').trim(),
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };

      tenant.reservations.unshift(reservation);
      if (chosenTable && chosenTable.status === 'vacant') {
        chosenTable.status = 'reserved';
        io.to(tenant.id).emit('tables_updated', tenant.tables);
      }

      socket.emit('reservation_created_ack', reservation);
      io.to(tenant.id).emit('reservations_updated', tenant.reservations);
      pushEvent(tenant, {
        type: 'reservation',
        title: 'Réservation confirmée',
        message: `${reservation.customerName} · Table ${reservation.tableId} (${reservation.guestCount} pers.) · Code ${reservation.code}.`,
        targetRoles: ['cashier', 'admin', 'server'],
        reservationCode: reservation.code,
        tableId: reservation.tableId,
      });
    });

    socket.on('checkin_reservation', ({ code }) => {
      const tenant = resolveTenant(socket);
      const normalized = String(code || '').trim().toUpperCase();
      const res = tenant.reservations.find(
        (r) => r.code.toUpperCase() === normalized && r.status !== 'cancelled'
      );
      if (!res) {
        socket.emit('reservation_checkin_error', {
          message: `Aucune réservation active trouvée pour le code « ${normalized} ».`,
        });
        return;
      }

      res.status = 'checked_in';
      const table = tenant.tables.find((t) => t.id === res.tableId);
      if (table) {
        table.status = 'occupied';
        io.to(tenant.id).emit('tables_updated', tenant.tables);
      }

      socket.emit('reservation_checked_in', res);
      io.to(tenant.id).emit('reservations_updated', tenant.reservations);
      pushEvent(tenant, {
        type: 'checkin',
        title: 'Client installé à table',
        message: `${res.customerName} (${res.code}) a déverrouillé la Table ${res.tableId} (${res.guestCount} pers.).`,
        targetRoles: ['server', 'cashier', 'kitchen', 'admin'],
        reservationCode: res.code,
        tableId: res.tableId,
      });
    });

    socket.on('update_reservation_status', ({ id, status }) => {
      const tenant = resolveTenant(socket);
      const res = tenant.reservations.find((r) => r.id === id);
      if (!res) return;
      res.status = status;
      const table = tenant.tables.find((t) => t.id === res.tableId);
      if (table) {
        if (status === 'cancelled' || status === 'completed') {
          if (table.status === 'reserved') table.status = 'vacant';
        } else if (status === 'checked_in') {
          table.status = 'occupied';
        }
        io.to(tenant.id).emit('tables_updated', tenant.tables);
      }
      io.to(tenant.id).emit('reservations_updated', tenant.reservations);
      saveAll();
    });

    // === COMMANDES ===
    socket.on('new_order', (order) => {
      const tenant = resolveTenant(socket);
      const id = `${tenant.billingSettings.invoicePrefix}-${tenant.billingSettings.nextInvoiceNumber++}`;
      const newOrder = {
        ...order,
        id,
        status: 'pending',
        paymentStatus: order.paymentStatus || 'unpaid',
        assignedServerId: null,
        assignedServerName: null,
        createdAt: new Date().toISOString(),
      };

      (newOrder.items || []).forEach((item: any) => {
        const product = tenant.products.find((p) => p.id === item.productId);
        if (product) {
          product.stock = Math.max(0, product.stock - item.quantity);
        }
      });

      if (newOrder.orderType === 'dine_in' && newOrder.tableId) {
        const table = tenant.tables.find((t) => t.id === newOrder.tableId);
        if (table) {
          table.status = newOrder.paymentStatus === 'awaiting_cashier' ? 'billing' : 'occupied';
          io.to(tenant.id).emit('tables_updated', tenant.tables);
        }
      }

      tenant.orders.unshift(newOrder);
      socket.emit('order_created_ack', newOrder);
      io.to(tenant.id).emit('order_added', newOrder);
      io.to(tenant.id).emit('products_updated', tenant.products);
      io.to(tenant.id).emit('billing_updated', tenant.billingSettings);
      broadcastTenants();

      pushEvent(tenant, {
        type: 'order',
        title: `Nouvelle commande #${newOrder.id}`,
        message: `Table ${newOrder.tableId} (${newOrder.guestCount} pers.) · ${newOrder.total} ${tenant.billingSettings.currency} · transmise en cuisine.`,
        targetRoles: ['kitchen', 'server', 'cashier', 'admin'],
        orderId: newOrder.id,
        tableId: newOrder.tableId,
      });
    });

    // === PAIEMENT CLIENT (Orange Money / MTN MoMo / Carte / Espèces) ===
    socket.on('confirm_client_payment', ({ orderId, provider, phone, reference }) => {
      const tenant = resolveTenant(socket);
      const order = tenant.orders.find((o) => o.id === orderId);
      if (!order) return;

      const prefix =
        provider === 'orange_money'
          ? 'OM'
          : provider === 'mtn_momo'
            ? 'MOMO'
            : provider === 'card'
              ? 'CB'
              : 'ESP';

      order.paymentProvider = provider;
      order.paymentMethod = provider === 'card' ? 'card' : provider === 'cash' ? 'cash' : 'mobile';
      order.paymentPhone = String(phone || order.customerPhone || '').trim();
      order.paymentReference =
        String(reference || '').trim() || `${prefix}-${Math.floor(100000 + Math.random() * 899999)}`;
      order.paymentStatus = 'awaiting_cashier';
      order.clientPaidAt = new Date().toISOString();

      if (!order.assignedServerId) {
        const picked = pickAvailableServer(tenant);
        if (picked) {
          order.assignedServerId = picked.id;
          order.assignedServerName = picked.name;
        }
      }

      const table = tenant.tables.find((t) => t.id === order.tableId);
      if (table) {
        table.status = 'billing';
        io.to(tenant.id).emit('tables_updated', tenant.tables);
      }

      const providerLabel =
        provider === 'orange_money'
          ? 'Orange Money'
          : provider === 'mtn_momo'
            ? 'MTN MoMo'
            : provider === 'card'
              ? 'Carte bancaire'
              : 'Espèces';

      io.to(tenant.id).emit('order_updated', order);
      dispatchOrderNotifications(tenant, order, 'payment_initiated');
      broadcastTenants();

      pushEvent(tenant, {
        type: 'payment_client',
        title: `Paiement ${providerLabel} initié`,
        message: `Table ${order.tableId} (#${order.id}) · ${formatAmount(order.total, tenant.billingSettings.currency)} · Réf ${order.paymentReference}. Serveur : ${order.assignedServerName || 'Équipe'}. SMS & WhatsApp envoyés.`,
        targetRoles: ['server', 'cashier', 'admin', 'client'],
        orderId: order.id,
        tableId: order.tableId,
        assignedServerId: order.assignedServerId,
      });
    });

    // === VALIDATION TRANSACTION PAR LA CAISSE ===
    socket.on('validate_cashier_payment', ({ orderId, cashierName }) => {
      const tenant = resolveTenant(socket);
      const order = tenant.orders.find((o) => o.id === orderId);
      if (!order) return;

      order.paymentStatus = 'paid';
      order.cashierValidatedAt = new Date().toISOString();
      order.cashierName = String(cashierName || 'Caisse principale');

      const table = tenant.tables.find((t) => t.id === order.tableId);
      if (table) {
        table.status = order.status === 'served' ? 'vacant' : 'occupied';
        io.to(tenant.id).emit('tables_updated', tenant.tables);
      }

      if (order.reservationCode) {
        const res = tenant.reservations.find((r) => r.code === order.reservationCode);
        if (res && order.status === 'served') {
          res.status = 'completed';
          io.to(tenant.id).emit('reservations_updated', tenant.reservations);
        }
      }

      io.to(tenant.id).emit('order_updated', order);
      dispatchOrderNotifications(tenant, order, 'payment_validated');
      broadcastTenants();

      pushEvent(tenant, {
        type: 'payment_validated',
        title: `Transaction validée · #${order.id}`,
        message: `Table ${order.tableId} · ${formatAmount(order.total, tenant.billingSettings.currency)} encaissé par ${order.cashierName}. SMS & WhatsApp envoyés.`,
        targetRoles: ['client', 'server', 'cashier', 'admin'],
        orderId: order.id,
        tableId: order.tableId,
        assignedServerId: order.assignedServerId,
      });
    });

    // === IMPRESSION TICKET THERMIQUE ===
    socket.on('mark_receipt_printed', ({ orderId, by }) => {
      const tenant = resolveTenant(socket);
      const order = tenant.orders.find((o) => o.id === orderId);
      if (!order) return;
      order.receiptPrintedAt = new Date().toISOString();
      io.to(tenant.id).emit('order_updated', order);
      pushEvent(tenant, {
        type: 'print',
        title: `Facture imprimée #${order.id}`,
        message: `Ticket thermique édité pour Table ${order.tableId} par ${by || 'Serveur'}.`,
        targetRoles: ['server', 'cashier', 'admin'],
        orderId: order.id,
        tableId: order.tableId,
        assignedServerId: order.assignedServerId,
      });
    });

    socket.on('update_order_status', ({ orderId, status, serverId }) => {
      const tenant = resolveTenant(socket);
      const order = tenant.orders.find((o) => o.id === orderId);
      if (!order) return;

      order.status = status;

      if (status === 'finished') {
        order.finishedAt = new Date().toISOString();
        if (!order.assignedServerId || serverId) {
          const picked = pickAvailableServer(tenant, serverId);
          if (picked) {
            order.assignedServerId = picked.id;
            order.assignedServerName = picked.name;
          }
        }
        pushEvent(tenant, {
          type: 'kitchen',
          title: `Commande prête · #${order.id}`,
          message: `Table ${order.tableId} prête en cuisine, attribuée à ${order.assignedServerName || 'l’équipe'}.`,
          targetRoles: ['server', 'client', 'cashier', 'admin'],
          orderId: order.id,
          tableId: order.tableId,
          assignedServerId: order.assignedServerId,
        });
      }

      if (status === 'served') {
        order.servedAt = new Date().toISOString();
        const stillActive = tenant.orders.some(
          (o) => o.tableId === order.tableId && o.status !== 'served'
        );
        if (!stillActive && order.paymentStatus === 'paid') {
          const table = tenant.tables.find((t) => t.id === order.tableId);
          if (table && (table.status === 'occupied' || table.status === 'billing')) {
            table.status = 'vacant';
            io.to(tenant.id).emit('tables_updated', tenant.tables);
          }
        }
      }

      io.to(tenant.id).emit('order_updated', order);
      saveAll();
    });

    socket.on('assign_order_server', ({ orderId, serverId }) => {
      const tenant = resolveTenant(socket);
      const order = tenant.orders.find((o) => o.id === orderId);
      const srv = tenant.servers.find((s) => s.id === serverId);
      if (order && srv) {
        order.assignedServerId = srv.id;
        order.assignedServerName = srv.name;
        io.to(tenant.id).emit('order_updated', order);
        saveAll();
      }
    });

    // === UTILISATEURS ===
    socket.on('toggle_server_availability', ({ serverId }) => {
      const tenant = resolveTenant(socket);
      const srv = tenant.servers.find((s) => s.id === serverId);
      if (srv) {
        srv.available = !srv.available;
        io.to(tenant.id).emit('servers_updated', tenant.servers);
        saveAll();
      }
    });

    socket.on('add_user', (user) => {
      const tenant = resolveTenant(socket);
      const newUser: ServerStaff = {
        id: `u${Date.now()}`,
        name: String(user.name || 'Utilisateur').trim(),
        email: String(user.email || '').trim(),
        phone: String(user.phone || '').trim(),
        role: String(user.role || 'Serveur').trim(),
        roleKey: (user.roleKey || 'server') as UserRoleKey,
        zone: String(user.zone || 'Salle principale').trim(),
        available: user.available !== false,
        active: user.active !== false,
        avatarInitials: makeInitials(String(user.name || 'TB')),
      };
      tenant.servers.push(newUser);
      io.to(tenant.id).emit('servers_updated', tenant.servers);
      broadcastTenants();
    });

    socket.on('update_user', (updated) => {
      const tenant = resolveTenant(socket);
      const idx = tenant.servers.findIndex((s) => s.id === updated.id);
      if (idx !== -1) {
        tenant.servers[idx] = {
          ...tenant.servers[idx],
          ...updated,
          avatarInitials: makeInitials(String(updated.name || tenant.servers[idx].name)),
        };
        io.to(tenant.id).emit('servers_updated', tenant.servers);
        saveAll();
      }
    });

    socket.on('delete_user', (userId) => {
      const tenant = resolveTenant(socket);
      tenant.servers = tenant.servers.filter((s) => s.id !== userId);
      io.to(tenant.id).emit('servers_updated', tenant.servers);
      broadcastTenants();
    });

    // === TABLES ===
    socket.on('update_table_status', ({ tableId, status }) => {
      const tenant = resolveTenant(socket);
      const table = tenant.tables.find((t) => t.id === tableId);
      if (table) {
        table.status = status;
        io.to(tenant.id).emit('tables_updated', tenant.tables);
        saveAll();
      }
    });

    socket.on('add_table', (tbl) => {
      const tenant = resolveTenant(socket);
      const cleanId = String(tbl.id || `T${tenant.tables.length + 1}`).trim().toUpperCase();
      if (tenant.tables.some((t) => t.id === cleanId)) return;
      const newTable: RestaurantTable = {
        id: cleanId,
        label: String(tbl.label || `Table ${cleanId}`).trim(),
        zone: String(tbl.zone || 'Salle principale').trim(),
        seats: Math.max(1, Math.min(8, Number(tbl.seats) || 4)),
        status: tbl.status || 'vacant',
      };
      tenant.tables.push(newTable);
      io.to(tenant.id).emit('tables_updated', tenant.tables);
      broadcastTenants();
    });

    socket.on('update_table', (updated) => {
      const tenant = resolveTenant(socket);
      const idx = tenant.tables.findIndex((t) => t.id === updated.id);
      if (idx !== -1) {
        tenant.tables[idx] = {
          ...tenant.tables[idx],
          ...updated,
          seats: Math.max(1, Math.min(8, Number(updated.seats) || tenant.tables[idx].seats)),
        };
        io.to(tenant.id).emit('tables_updated', tenant.tables);
        saveAll();
      }
    });

    socket.on('delete_table', (tableId) => {
      const tenant = resolveTenant(socket);
      tenant.tables = tenant.tables.filter((t) => t.id !== tableId);
      io.to(tenant.id).emit('tables_updated', tenant.tables);
      broadcastTenants();
    });

    // === SERVICES / CATÉGORIES ===
    socket.on('add_category', (cat) => {
      const tenant = resolveTenant(socket);
      const cleanId = slugify(cat.id || cat.label || `cat-${Date.now()}`);
      if (tenant.categories.some((c) => c.id === cleanId)) return;
      tenant.categories.push({
        id: cleanId,
        label: String(cat.label || cleanId).trim(),
        icon: String(cat.icon || 'fa-solid fa-utensils'),
        ticketType: cat.ticketType === 'BOT' ? 'BOT' : 'KOT',
      });
      io.to(tenant.id).emit('categories_updated', tenant.categories);
      saveAll();
    });

    socket.on('update_category', (updated) => {
      const tenant = resolveTenant(socket);
      const idx = tenant.categories.findIndex((c) => c.id === updated.id);
      if (idx !== -1) {
        tenant.categories[idx] = { ...tenant.categories[idx], ...updated };
        io.to(tenant.id).emit('categories_updated', tenant.categories);
        saveAll();
      }
    });

    socket.on('delete_category', (catId) => {
      const tenant = resolveTenant(socket);
      tenant.categories = tenant.categories.filter((c) => c.id !== catId);
      io.to(tenant.id).emit('categories_updated', tenant.categories);
      saveAll();
    });

    // === FACTURATION & QR ===
    socket.on('update_billing_settings', (settings: BillingSettings) => {
      const tenant = resolveTenant(socket);
      const cleanedBadges = Array.isArray(settings.menuBadges)
        ? Array.from(new Set(settings.menuBadges.map((b) => String(b || '').trim()).filter(Boolean)))
        : tenant.billingSettings.menuBadges || [...DEFAULT_MENU_BADGES];
      tenant.billingSettings = {
        ...tenant.billingSettings,
        ...settings,
        menuBadges: cleanedBadges.length > 0 ? cleanedBadges : [...DEFAULT_MENU_BADGES],
        acceptedPayments: {
          ...tenant.billingSettings.acceptedPayments,
          ...(settings.acceptedPayments || {}),
        },
      };
      if (settings.institutionName) tenant.name = settings.institutionName;
      io.to(tenant.id).emit('billing_updated', tenant.billingSettings);
      broadcastTenants();
    });

    // === PRODUITS & BOISSONS ===
    socket.on('add_product', (product) => {
      const tenant = resolveTenant(socket);
      const catMeta = tenant.categories.find((c) => c.id === product.category);
      const ticketType =
        product.ticketType || catMeta?.ticketType || (product.category === 'drink' ? 'BOT' : 'KOT');
      const newProduct: Product = {
        ...product,
        id: `p${Date.now()}`,
        sku: product.sku || `${tenant.billingSettings.invoicePrefix}-${Math.floor(100 + Math.random() * 900)}`,
        ticketType,
        course:
          product.course ||
          (ticketType === 'BOT'
            ? 'Boisson'
            : product.category === 'dessert'
              ? 'Dessert'
              : product.category === 'side'
                ? 'Entrée'
                : 'Plat principal'),
      };
      tenant.products.unshift(newProduct);
      io.to(tenant.id).emit('products_updated', tenant.products);
      broadcastTenants();
    });

    socket.on('update_product', (updatedProduct) => {
      const tenant = resolveTenant(socket);
      const index = tenant.products.findIndex((p) => p.id === updatedProduct.id);
      if (index !== -1) {
        const catMeta = tenant.categories.find((c) => c.id === updatedProduct.category);
        tenant.products[index] = {
          ...tenant.products[index],
          ...updatedProduct,
          ticketType:
            updatedProduct.ticketType ||
            catMeta?.ticketType ||
            (updatedProduct.category === 'drink' ? 'BOT' : 'KOT'),
        };
        io.to(tenant.id).emit('products_updated', tenant.products);
        saveAll();
      }
    });

    socket.on('delete_product', (productId) => {
      const tenant = resolveTenant(socket);
      tenant.products = tenant.products.filter((p) => p.id !== productId);
      io.to(tenant.id).emit('products_updated', tenant.products);
      broadcastTenants();
    });
  });

  // === API REST LEGERE (Compatible Android 4.1.2 / XMLHttpRequest) ===
  server.get('/api/legacy/state', (req, res) => {
    const requestedId = typeof req.query.tenantId === 'string' ? req.query.tenantId : '';
    const tenantList: TenantInstance[] = Object.values(tenants);
    const activeTenant: TenantInstance | undefined =
      (requestedId && tenants[requestedId]) ||
      tenants['tenant-bistro'] ||
      tenantList[0];

    if (!activeTenant) {
      res.status(404).json({ error: 'Aucun établissement disponible.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      tenants: tenantList.map((t) => ({
        id: t.id,
        name: t.name,
        city: t.city,
        currency: t.billingSettings.currency || 'FCFA',
        logoUrl: t.billingSettings.logoUrl || '',
      })),
      tenant: {
        id: activeTenant.id,
        name: activeTenant.name,
        legalName: activeTenant.billingSettings.legalName || activeTenant.name,
        tagline: activeTenant.billingSettings.tagline || '',
        address: activeTenant.billingSettings.address || `${activeTenant.city}, ${activeTenant.country}`,
        email: activeTenant.billingSettings.email || activeTenant.ownerEmail,
        taxId: activeTenant.billingSettings.taxId || '',
        receiptFooter: activeTenant.billingSettings.receiptFooter || '',
        city: activeTenant.city,
        country: activeTenant.country,
        phone: activeTenant.billingSettings.phone || activeTenant.ownerPhone,
        currency: activeTenant.billingSettings.currency || 'FCFA',
        vatEnabled: Boolean(activeTenant.billingSettings.vatEnabled),
        vatRate: Number(activeTenant.billingSettings.vatRate) || 0,
        vatIncluded: Boolean(activeTenant.billingSettings.vatIncluded),
        logoUrl: activeTenant.billingSettings.logoUrl || '',
      },
      categories: activeTenant.categories,
      tables: activeTenant.tables,
      servers: activeTenant.servers,
      reservations: activeTenant.reservations.slice(0, 30),
      products: activeTenant.products,
      orders: activeTenant.orders.slice(0, 40),
    });
  });

  server.post('/api/legacy/orders', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId : '';
    const tenantList: TenantInstance[] = Object.values(tenants);
    const tenant: TenantInstance | undefined =
      (tenantId && tenants[tenantId]) ||
      tenants['tenant-bistro'] ||
      tenantList[0];

    if (!tenant) {
      res.status(404).json({ error: 'Établissement introuvable.' });
      return;
    }

    const rawTableId = typeof body.tableId === 'string' ? body.tableId.trim() : '';
    const table = tenant.tables.find((t: RestaurantTable) => t.id === rawTableId);
    const orderType = body.orderType === 'takeaway' ? 'takeaway' : 'dine_in';

    if (orderType === 'dine_in' && !table) {
      res.status(400).json({ error: 'Veuillez sélectionner une table valide.' });
      return;
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 40) {
      res.status(400).json({ error: 'Ajoutez au moins un article à la commande.' });
      return;
    }

    const validatedItems: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
      image: string;
      course: string;
      ticketType: 'KOT' | 'BOT';
    }> = [];

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const itemObj = raw as Record<string, unknown>;
      if (typeof itemObj.productId !== 'string') continue;
      const product = tenant.products.find((p: Product) => p.id === itemObj.productId);
      const qty = Math.floor(Number(itemObj.quantity));
      if (!product || !Number.isFinite(qty) || qty < 1 || qty > 50) continue;
      validatedItems.push({
        productId: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        quantity: qty,
        image: product.image || '',
        course: product.course || 'Plat principal',
        ticketType: product.ticketType === 'BOT' ? 'BOT' : 'KOT',
      });
    }

    if (validatedItems.length === 0) {
      res.status(400).json({ error: 'Aucun article valide trouvé.' });
      return;
    }

    const guestCount = Math.min(20, Math.max(1, Math.floor(Number(body.guestCount) || 2)));
    const rawSubtotal = validatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const vatRate = tenant.billingSettings.vatEnabled ? Number(tenant.billingSettings.vatRate) || 0 : 0;
    const vatIncluded = Boolean(tenant.billingSettings.vatIncluded);
    const vatAmount = vatRate > 0
      ? Math.round(vatIncluded ? (rawSubtotal * vatRate) / (100 + vatRate) : (rawSubtotal * vatRate) / 100)
      : 0;
    const total = vatIncluded ? Math.round(rawSubtotal) : Math.round(rawSubtotal + vatAmount);
    const notes = typeof body.notes === 'string' ? body.notes.slice(0, 240).trim() : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.slice(0, 80).trim() : '';
    const allowedMethods = ['mobile', 'cash', 'card'];
    const rawMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod : 'cash';
    const paymentMethod = allowedMethods.includes(rawMethod) ? rawMethod : 'cash';
    const allowedProviders = ['orange_money', 'mtn_momo', 'cash', 'card'];
    const rawProvider = typeof body.paymentProvider === 'string' ? body.paymentProvider : paymentMethod;
    const paymentProvider = allowedProviders.includes(rawProvider) ? rawProvider : (paymentMethod === 'mobile' ? 'orange_money' : paymentMethod);

    const id = `${tenant.billingSettings.invoicePrefix}-${tenant.billingSettings.nextInvoiceNumber++}`;
    const newOrder = {
      id,
      orderType,
      tableId: orderType === 'dine_in' && table ? table.id : 'COMPTOIR',
      zone: orderType === 'dine_in' && table ? table.zone : 'Comptoir',
      guestCount,
      customerName: customerName || undefined,
      remarks: notes,
      notes,
      items: validatedItems,
      subtotal: Math.round(rawSubtotal),
      discount: 0,
      serviceCharge: 0,
      tax: vatAmount,
      vatAmount,
      total,
      status: 'pending',
      paymentMethod,
      paymentProvider,
      paymentStatus: 'unpaid',
      assignedServerId: null,
      assignedServerName: null,
      source: 'legacy-android',
      createdAt: new Date().toISOString(),
    };

    validatedItems.forEach((item) => {
      const product = tenant.products.find((p: Product) => p.id === item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
      }
    });

    if (orderType === 'dine_in' && table) {
      table.status = 'occupied';
      io.to(tenant.id).emit('tables_updated', tenant.tables);
    }

    tenant.orders.unshift(newOrder);
    io.to(tenant.id).emit('order_added', newOrder);
    io.to(tenant.id).emit('products_updated', tenant.products);
    io.to(tenant.id).emit('billing_updated', tenant.billingSettings);
    broadcastTenants();

    pushEvent(tenant, {
      type: 'order',
      title: `Nouvelle commande #${newOrder.id}`,
      message: `${newOrder.tableId} (${newOrder.guestCount} pers.) · ${newOrder.total} ${tenant.billingSettings.currency} · transmise depuis TableoX Lite.`,
      targetRoles: ['kitchen', 'server', 'cashier', 'admin'],
      orderId: newOrder.id,
      tableId: newOrder.tableId,
    });

    res.status(201).json({ order: newOrder });
  });

  server.post('/api/legacy/orders/:orderId/status', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId : '';
    const tenantList: TenantInstance[] = Object.values(tenants);
    const tenant: TenantInstance | undefined =
      (tenantId && tenants[tenantId]) ||
      tenants['tenant-bistro'] ||
      tenantList[0];

    if (!tenant) {
      res.status(404).json({ error: 'Établissement introuvable.' });
      return;
    }

    const allowedStatuses = ['pending', 'preparing', 'finished', 'served'];
    const nextStatus = typeof body.status === 'string' ? body.status : '';
    if (!allowedStatuses.includes(nextStatus)) {
      res.status(400).json({ error: 'Statut invalide.' });
      return;
    }

    const order = tenant.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }

    order.status = nextStatus;

    if (nextStatus === 'finished') {
      order.finishedAt = new Date().toISOString();
      if (!order.assignedServerId) {
        const picked = pickAvailableServer(tenant);
        if (picked) {
          order.assignedServerId = picked.id;
          order.assignedServerName = picked.name;
        }
      }
      pushEvent(tenant, {
        type: 'kitchen',
        title: `Commande prête · #${order.id}`,
        message: `${order.tableId} prête en cuisine, attribuée à ${order.assignedServerName || 'l’équipe'}.`,
        targetRoles: ['server', 'client', 'cashier', 'admin'],
        orderId: order.id,
        tableId: order.tableId,
        assignedServerId: order.assignedServerId,
      });
    }

    if (nextStatus === 'served') {
      order.servedAt = new Date().toISOString();
      const stillActive = tenant.orders.some(
        (o) => o.tableId === order.tableId && o.status !== 'served'
      );
      if (!stillActive && order.paymentStatus === 'paid') {
        const table = tenant.tables.find((t: RestaurantTable) => t.id === order.tableId);
        if (table && (table.status === 'occupied' || table.status === 'billing')) {
          table.status = 'vacant';
          io.to(tenant.id).emit('tables_updated', tenant.tables);
        }
      }
    }

    io.to(tenant.id).emit('order_updated', order);
    saveAll();
    res.json({ order });
  });

  server.post('/api/legacy/orders/:orderId/payment', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId : '';
    const tenantList: TenantInstance[] = Object.values(tenants);
    const tenant: TenantInstance | undefined =
      (tenantId && tenants[tenantId]) ||
      tenants['tenant-bistro'] ||
      tenantList[0];

    if (!tenant) {
      res.status(404).json({ error: 'Établissement introuvable.' });
      return;
    }

    const order = tenant.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }

    const allowedProviders = ['orange_money', 'mtn_momo', 'cash', 'card'];
    const rawProvider = typeof body.provider === 'string' ? body.provider : (order.paymentProvider || 'cash');
    const provider = allowedProviders.includes(rawProvider) ? rawProvider : 'cash';
    order.paymentProvider = provider;
    order.paymentMethod = provider === 'orange_money' || provider === 'mtn_momo' ? 'mobile' : provider;
    order.paymentStatus = 'paid';
    order.cashierValidatedAt = new Date().toISOString();
    order.cashierName = typeof body.cashierName === 'string' && body.cashierName.trim()
      ? body.cashierName.trim().slice(0, 60)
      : 'Caisse Lite';
    order.paymentReference = order.paymentReference || `${provider.toUpperCase().slice(0, 4)}-${Math.floor(100000 + Math.random() * 899999)}`;

    if (order.status === 'served' && order.tableId) {
      const stillActive = tenant.orders.some(
        (o) => o.tableId === order.tableId && o.status !== 'served'
      );
      if (!stillActive) {
        const table = tenant.tables.find((t: RestaurantTable) => t.id === order.tableId);
        if (table && (table.status === 'occupied' || table.status === 'billing')) {
          table.status = 'vacant';
          io.to(tenant.id).emit('tables_updated', tenant.tables);
        }
      }
    }

    io.to(tenant.id).emit('order_updated', order);
    broadcastTenants();
    pushEvent(tenant, {
      type: 'payment_validated',
      title: `Paiement validé · #${order.id}`,
      message: `${order.total} ${tenant.billingSettings.currency} encaissé (${provider}) sur ${order.tableId}.`,
      targetRoles: ['cashier', 'server', 'admin', 'client'],
      orderId: order.id,
      tableId: order.tableId,
    });

    res.json({ order });
  });

  server.post('/api/legacy/reservations', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId : '';
    const tenantList: TenantInstance[] = Object.values(tenants);
    const tenant: TenantInstance | undefined =
      (tenantId && tenants[tenantId]) ||
      tenants['tenant-bistro'] ||
      tenantList[0];

    if (!tenant) {
      res.status(404).json({ error: 'Établissement introuvable.' });
      return;
    }

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 30) : '';
    if (!customerName || !customerPhone) {
      res.status(400).json({ error: 'Nom et téléphone requis.' });
      return;
    }

    const rawTableId = typeof body.tableId === 'string' ? body.tableId.trim() : '';
    const table = tenant.tables.find((t: RestaurantTable) => t.id === rawTableId) || tenant.tables.find((t: RestaurantTable) => t.status === 'vacant') || tenant.tables[0];
    const guestCount = Math.min(20, Math.max(1, Math.floor(Number(body.guestCount) || 2)));
    const date = typeof body.date === 'string' && body.date.trim() ? body.date.trim().slice(0, 20) : new Date().toISOString().slice(0, 10);
    const time = typeof body.time === 'string' && body.time.trim() ? body.time.trim().slice(0, 10) : '20:00';
    const reservation: Reservation = {
      id: `res-${Date.now()}`,
      code: generateReservationCode(tenant.billingSettings.invoicePrefix),
      customerName,
      customerPhone,
      customerEmail: typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 80) : '',
      date,
      time,
      guestCount,
      tableId: table ? table.id : 'T1',
      zone: table ? table.zone : 'Salle principale',
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 180) : '',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    if (table && table.status === 'vacant') {
      table.status = 'reserved';
      io.to(tenant.id).emit('tables_updated', tenant.tables);
    }

    tenant.reservations.unshift(reservation);
    io.to(tenant.id).emit('reservations_updated', tenant.reservations);
    pushEvent(tenant, {
      type: 'reservation',
      title: `Réservation ${reservation.code}`,
      message: `${reservation.customerName} (${reservation.guestCount} pers.) · ${reservation.tableId} à ${reservation.time}.`,
      targetRoles: ['cashier', 'server', 'admin'],
      reservationCode: reservation.code,
      tableId: reservation.tableId,
    });
    res.status(201).json({ reservation });
  });

  server.all(/.*/, (req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  httpServer.listen(port, () => {
    console.log(`> TableoX multi-tenant ready on http://${hostname}:${port}`);
  });
});
