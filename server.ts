import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import next from 'next';
import { parse } from 'url';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

type ServerStaff = {
  id: string;
  name: string;
  role: string;
  zone: string;
  available: boolean;
  avatarInitials: string;
};

type RestaurantTable = {
  id: string;
  label: string;
  zone: string;
  seats: number;
  status: 'vacant' | 'reserved' | 'occupied' | 'merged';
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
  options?: { name: string; price: number }[];
};

app.prepare().then(() => {
  const server = express();
  const httpServer = createServer(server);
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  // Serveurs disponibles
  const servers: ServerStaff[] = [
    { id: 's1', name: 'Éric Mballa', role: 'Serveur Senior', zone: 'Salle principale', available: true, avatarInitials: 'EM' },
    { id: 's2', name: 'Clarisse Ngono', role: 'Serveuse', zone: 'Terrasse', available: true, avatarInitials: 'CN' },
    { id: 's3', name: 'Boris Tchamba', role: 'Serveur', zone: 'Salon VIP', available: true, avatarInitials: 'BT' },
    { id: 's4', name: 'Sonia Fopa', role: 'Serveuse', zone: 'Bar', available: true, avatarInitials: 'SF' },
  ];

  // Plan de salle & Zones
  const tables: RestaurantTable[] = [
    { id: 'T1', label: 'Table 1', zone: 'Salle principale', seats: 4, status: 'occupied' },
    { id: 'T2', label: 'Table 2', zone: 'Salle principale', seats: 2, status: 'vacant' },
    { id: 'T3', label: 'Table 3', zone: 'Salle principale', seats: 4, status: 'occupied' },
    { id: 'T4', label: 'Table 4', zone: 'Salle principale', seats: 6, status: 'reserved' },
    { id: 'T5', label: 'Table 5', zone: 'Terrasse', seats: 4, status: 'occupied' },
    { id: 'T6', label: 'Table 6', zone: 'Terrasse', seats: 2, status: 'vacant' },
    { id: 'T7', label: 'Table 7', zone: 'Terrasse', seats: 6, status: 'occupied' },
    { id: 'T8', label: 'Table 8', zone: 'Salon VIP', seats: 8, status: 'occupied' },
    { id: 'T9', label: 'Table 9', zone: 'Salon VIP', seats: 4, status: 'reserved' },
    { id: 'T10', label: 'Table 10', zone: 'Bar', seats: 2, status: 'vacant' },
    { id: 'T11', label: 'Table 11', zone: 'Bar', seats: 4, status: 'vacant' },
    { id: 'T12', label: 'Table 12', zone: 'Terrasse', seats: 4, status: 'merged' },
  ];

  // Menu MboaEATS — Prix en FCFA & images locales variées (0 lien externe cassé)
  let products: Product[] = [
    {
      id: 'p1',
      sku: 'MB-G01',
      name: 'Poulet Braisé Royal',
      description: 'Quart de poulet mariné aux épices du terroir, plantains caramélisés & sauce poivre vert de Penja.',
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
        { name: 'Sauce Piment Fort', price: 0 },
        { name: 'Bâton de Manioc', price: 400 },
      ],
    },
    {
      id: 'p2',
      sku: 'MB-G02',
      name: 'Poisson Braisé Bar',
      description: 'Bar entier grillé au charbon, épices njansang & citron vert avec accompagnement au choix.',
      category: 'grillades',
      price: 6500,
      badge: 'Chef',
      stock: 14,
      image: '/images/item_poisson_braise.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Extra Piment Vert', price: 0 },
        { name: 'Frites de Plantain', price: 700 },
        { name: 'Miondo (2 pcs)', price: 500 },
      ],
    },
    {
      id: 'p3',
      sku: 'MB-G03',
      name: 'Brochettes Soya Bœuf',
      description: 'Brochettes de bœuf tendre enrobées de kankankan maison, oignons rouges & tomates grillées.',
      category: 'grillades',
      price: 3000,
      stock: 8,
      image: '/images/item_soya_brochettes.jpg',
      ticketType: 'KOT',
      course: 'Entrée',
      options: [
        { name: 'Extra Kankankan', price: 200 },
        { name: 'Sans piment', price: 0 },
      ],
    },
    {
      id: 'p4',
      sku: 'MB-B01',
      name: 'Double Smash Mboa',
      description: 'Double steak grillé, cheddar fondant, oignons caramélisés, sauce maison & frites aloco.',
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
      sku: 'MB-B02',
      name: 'Burger Plantain Signature',
      description: 'Pain brioché sésame, steak bœuf braisé, rondelles de plantain mûr & mayonnaise épicée.',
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
      sku: 'MB-W01',
      name: 'Wrap Suya Bœuf',
      description: 'Galette grillée garnie de bœuf suya, avocat frais, chou croquant & sauce yaourt aux herbes.',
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
        { name: 'Piment doux', price: 0 },
      ],
    },
    {
      id: 'p7',
      sku: 'MB-W02',
      name: 'Tacos Grillades Mixte',
      description: 'Poulet braisé et bœuf soya dans une tortilla toastée avec sauce fromagère crémeuse.',
      category: 'wrap',
      price: 3900,
      stock: 19,
      image: '/images/dish_suya_wrap_1798203858506.jpg',
      ticketType: 'KOT',
      course: 'Plat principal',
      options: [
        { name: 'Supplément Frites', price: 600 },
        { name: 'Sauce Poivre Vert', price: 300 },
      ],
    },
    {
      id: 'p8',
      sku: 'MB-S01',
      name: 'Alloco Doré & Sauce',
      description: 'Bananes plantains mûres frites croustillantes servies avec une sauce tomate pimentée.',
      category: 'side',
      price: 1500,
      stock: 48,
      image: '/images/item_alloco_dore.jpg',
      ticketType: 'KOT',
      course: 'Entrée',
      options: [{ name: 'Sauce Piment Maison', price: 0 }],
    },
    {
      id: 'p9',
      sku: 'MB-S02',
      name: 'Plantains Sauce Poivre',
      description: 'Tranches de plantain caramélisées nappées de notre émulsion au poivre vert de Penja.',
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
      sku: 'MB-S03',
      name: 'Salade Poivrons Grillés',
      description: 'Poivrons tricolores croquants, oignons rouges marinés, persil frais & filet de citron vert.',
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
      sku: 'MB-S04',
      name: 'Coleslaw Épicé Maison',
      description: 'Chou violet et blanc émincé finement, carottes fraîches & crème citronnée légère.',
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
      sku: 'MB-S05',
      name: 'Salade Fraîcheur Douala',
      description: 'Mélange croquant de crudités de saison, avocat mûr & agrumes pressés.',
      category: 'side',
      price: 2200,
      stock: 16,
      image: '/images/item_salade_fraiche.jpg',
      ticketType: 'KOT',
      course: 'Entrée',
      options: [{ name: 'Dés de Poulet', price: 800 }],
    },
    {
      id: 'p13',
      sku: 'MB-D01',
      name: 'Foléré Glacé (Bissap)',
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
      sku: 'MB-D02',
      name: 'Gingembre Passion',
      description: 'Jus de gingembre pressé à froid, fruit de la passion frais & rondelle de citron vert.',
      category: 'drink',
      price: 1500,
      stock: 52,
      image: '/images/item_gingembre_passion.jpg',
      ticketType: 'BOT',
      course: 'Boisson',
      options: [
        { name: 'Peu sucré', price: 0 },
        { name: 'Extra menthe', price: 0 },
      ],
    },
    {
      id: 'p15',
      sku: 'MB-D03',
      name: 'Duo Cocktails Sans Alcool',
      description: 'Coffret dégustation réunissant un Foléré glacé et un Gingembre Passion frais.',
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
      sku: 'MB-DS1',
      name: 'Brownie Cacao Cameroun',
      description: 'Brownie fondant au chocolat noir 70% du Cameroun parsemé de grué de cacao torréfié.',
      category: 'dessert',
      price: 2500,
      badge: 'Coup de cœur',
      stock: 18,
      image: '/images/item_brownie_cacao.jpg',
      ticketType: 'KOT',
      course: 'Dessert',
      options: [{ name: 'Boule Glace Vanille', price: 600 }],
    },
    {
      id: 'p17',
      sku: 'MB-DS2',
      name: 'Milkshake Vanille Caramel',
      description: 'Onctueux milkshake à la vanille bourbon, chantilly légère & filet de caramel beurre salé.',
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
      sku: 'MB-DS3',
      name: 'Combo Pause Gourmande',
      description: 'Notre brownie cacao intense accompagné de son milkshake vanille caramel.',
      category: 'dessert',
      price: 4200,
      originalPrice: 4700,
      badge: 'Promo',
      stock: 12,
      image: '/images/dish_artisan_dessert_1798203860484.jpg',
      ticketType: 'KOT',
      course: 'Dessert',
      options: [{ name: 'À partager (2 cuillères)', price: 0 }],
    },
  ];

  // Sélection intelligente du serveur libre ayant le moins de commandes actives
  const pickAvailableServer = (preferredServerId?: string): ServerStaff | null => {
    if (preferredServerId) {
      const explicit = servers.find((s) => s.id === preferredServerId);
      if (explicit) return explicit;
    }

    const availableList = servers.filter((s) => s.available);
    const pool = availableList.length > 0 ? availableList : servers;
    if (pool.length === 0) return null;

    // Charge actuelle = commandes 'finished' attribuées non encore servies
    const workload = pool.map((srv) => ({
      server: srv,
      activeCount: orders.filter(
        (o) => o.assignedServerId === srv.id && o.status === 'finished'
      ).length,
    }));

    workload.sort((a, b) => a.activeCount - b.activeCount);
    const minLoad = workload[0].activeCount;
    const leastBusy = workload.filter((w) => w.activeCount === minLoad);
    return leastBusy[Math.floor(Math.random() * leastBusy.length)].server;
  };

  // Commandes initiales réalistes
  let orders: any[] = [
    {
      id: 'MB-2041',
      tableId: 'T1',
      zone: 'Salle principale',
      guestCount: 3,
      customerName: 'Famille Kamdem',
      customerPhone: '677 12 34 56',
      remarks: 'Bien cuit pour le poulet, piment à part.',
      assignedServerId: 's1',
      assignedServerName: 'Éric Mballa',
      items: [
        { productId: 'p1', name: 'Poulet Braisé Royal', price: 4500, quantity: 2, image: '/images/item_poulet_braise.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1, selectedOptions: [{ name: 'Extra Plantains', price: 500 }] },
        { productId: 'p13', name: 'Foléré Glacé (Bissap)', price: 1200, quantity: 3, image: '/images/item_bissap_glace.jpg', ticketType: 'BOT', course: 'Boisson', guestNumber: 2 },
      ],
      subtotal: 12600,
      discount: 0,
      tax: 0,
      total: 12600,
      status: 'finished',
      paymentMethod: 'mobile',
      paymentStatus: 'paid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    },
    {
      id: 'MB-2042',
      tableId: 'T5',
      zone: 'Terrasse',
      guestCount: 2,
      customerName: 'Aïcha & Yvan',
      remarks: 'Servir les boissons immédiatement.',
      assignedServerId: 's2',
      assignedServerName: 'Clarisse Ngono',
      items: [
        { productId: 'p2', name: 'Poisson Braisé Bar', price: 6500, quantity: 1, image: '/images/item_poisson_braise.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
        { productId: 'p14', name: 'Gingembre Passion', price: 1500, quantity: 2, image: '/images/item_gingembre_passion.jpg', ticketType: 'BOT', course: 'Boisson', guestNumber: 2 },
      ],
      subtotal: 9500,
      discount: 0,
      tax: 0,
      total: 9500,
      status: 'finished',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    },
    {
      id: 'MB-2043',
      tableId: 'T3',
      zone: 'Salle principale',
      guestCount: 2,
      customerName: 'Nadine Fotso',
      assignedServerId: null,
      assignedServerName: null,
      items: [
        { productId: 'p4', name: 'Double Smash Mboa', price: 4200, quantity: 2, image: '/images/item_burger_smash.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
        { productId: 'p8', name: 'Alloco Doré & Sauce', price: 1500, quantity: 1, image: '/images/item_alloco_dore.jpg', ticketType: 'KOT', course: 'Entrée', guestNumber: 2 },
      ],
      subtotal: 9900,
      discount: 0,
      tax: 0,
      total: 9900,
      status: 'preparing',
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
    },
    {
      id: 'MB-2044',
      tableId: 'T7',
      zone: 'Terrasse',
      guestCount: 4,
      customerName: 'Table Entreprise',
      remarks: 'Sans oignons sur 1 wrap.',
      assignedServerId: null,
      assignedServerName: null,
      items: [
        { productId: 'p6', name: 'Wrap Suya Bœuf', price: 3500, quantity: 2, image: '/images/item_wrap_suya.jpg', ticketType: 'KOT', course: 'Plat principal', guestNumber: 1 },
        { productId: 'p3', name: 'Brochettes Soya Bœuf', price: 3000, quantity: 2, image: '/images/item_soya_brochettes.jpg', ticketType: 'KOT', course: 'Entrée', guestNumber: 3 },
      ],
      subtotal: 13000,
      discount: 0,
      tax: 0,
      total: 13000,
      status: 'pending',
      paymentMethod: 'mobile',
      paymentStatus: 'paid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    },
    {
      id: 'MB-2045',
      tableId: 'T8',
      zone: 'Salon VIP',
      guestCount: 5,
      customerName: 'M. Essomba',
      assignedServerId: 's3',
      assignedServerName: 'Boris Tchamba',
      items: [
        { productId: 'p1', name: 'Poulet Braisé Royal', price: 4500, quantity: 2, image: '/images/item_poulet_braise.jpg', ticketType: 'KOT', course: 'Plat principal' },
        { productId: 'p16', name: 'Brownie Cacao Cameroun', price: 2500, quantity: 2, image: '/images/item_brownie_cacao.jpg', ticketType: 'KOT', course: 'Dessert' },
        { productId: 'p15', name: 'Duo Cocktails Sans Alcool', price: 2400, quantity: 2, image: '/images/dish_tropical_drink_1798203860229.jpg', ticketType: 'BOT', course: 'Boisson' },
      ],
      subtotal: 18800,
      discount: 0,
      tax: 0,
      total: 18800,
      status: 'served',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      orderType: 'dine_in',
      createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
      finishedAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
      servedAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
    },
    {
      id: 'MB-2046',
      tableId: 'EMP',
      zone: 'Comptoir',
      guestCount: 1,
      customerName: 'Patrick Biya',
      assignedServerId: 's4',
      assignedServerName: 'Sonia Fopa',
      items: [
        { productId: 'p7', name: 'Tacos Grillades Mixte', price: 3900, quantity: 1, image: '/images/dish_suya_wrap_1798203858506.jpg', ticketType: 'KOT', course: 'Plat principal' },
        { productId: 'p17', name: 'Milkshake Vanille Caramel', price: 2200, quantity: 1, image: '/images/item_milkshake_vanille.jpg', ticketType: 'BOT', course: 'Dessert' },
      ],
      subtotal: 6100,
      discount: 0,
      tax: 0,
      total: 6100,
      status: 'served',
      paymentMethod: 'mobile',
      paymentStatus: 'paid',
      orderType: 'takeaway',
      createdAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    },
  ];

  // Socket.io
  io.on('connection', (socket) => {
    socket.emit('init', { orders, products, tables, servers });

    socket.on('new_order', (order) => {
      const id = `MB-${Math.floor(2050 + orders.length * 3 + Math.random() * 10)}`;
      const newOrder = {
        ...order,
        id,
        status: 'pending',
        assignedServerId: null,
        assignedServerName: null,
        createdAt: new Date().toISOString(),
      };

      // Décrémenter le stock produit
      (newOrder.items || []).forEach((item: any) => {
        const product = products.find((p) => p.id === item.productId);
        if (product) {
          product.stock = Math.max(0, product.stock - item.quantity);
        }
      });

      // Mettre à jour le statut de la table si sur place
      if (newOrder.orderType === 'dine_in' && newOrder.tableId) {
        const table = tables.find((t) => t.id === newOrder.tableId);
        if (table) {
          table.status = 'occupied';
          io.emit('tables_updated', tables);
        }
      }

      orders.unshift(newOrder);
      io.emit('order_added', newOrder);
      io.emit('products_updated', products);
    });

    socket.on('update_order_status', ({ orderId, status, serverId }) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      order.status = status;

      // Quand la cuisine termine la commande : attribution auto au serveur libre le moins chargé
      if (status === 'finished') {
        order.finishedAt = new Date().toISOString();
        if (!order.assignedServerId || serverId) {
          const picked = pickAvailableServer(serverId);
          if (picked) {
            order.assignedServerId = picked.id;
            order.assignedServerName = picked.name;
          }
        }
      }

      if (status === 'served') {
        order.servedAt = new Date().toISOString();
        // Libère la table uniquement si plus aucune commande active pour cette table
        const stillActive = orders.some(
          (o) => o.tableId === order.tableId && o.status !== 'served'
        );
        if (!stillActive) {
          const table = tables.find((t) => t.id === order.tableId);
          if (table && table.status === 'occupied') {
            table.status = 'vacant';
            io.emit('tables_updated', tables);
          }
        }
      }

      io.emit('order_updated', order);
    });

    socket.on('assign_order_server', ({ orderId, serverId }) => {
      const order = orders.find((o) => o.id === orderId);
      const srv = servers.find((s) => s.id === serverId);
      if (order && srv) {
        order.assignedServerId = srv.id;
        order.assignedServerName = srv.name;
        io.emit('order_updated', order);
      }
    });

    socket.on('toggle_server_availability', ({ serverId }) => {
      const srv = servers.find((s) => s.id === serverId);
      if (srv) {
        srv.available = !srv.available;
        io.emit('servers_updated', servers);
      }
    });

    socket.on('update_table_status', ({ tableId, status }) => {
      const table = tables.find((t) => t.id === tableId);
      if (table) {
        table.status = status;
        io.emit('tables_updated', tables);
      }
    });

    // CRUD Produits
    socket.on('add_product', (product) => {
      const newProduct: Product = {
        ...product,
        id: `p${Date.now()}`,
        sku: product.sku || `MB-${Math.floor(100 + Math.random() * 900)}`,
        ticketType: product.category === 'drink' ? 'BOT' : 'KOT',
        course: product.category === 'drink' ? 'Boisson' : product.category === 'dessert' ? 'Dessert' : product.category === 'side' ? 'Entrée' : 'Plat principal',
      };
      products.unshift(newProduct);
      io.emit('products_updated', products);
    });

    socket.on('update_product', (updatedProduct) => {
      const index = products.findIndex((p) => p.id === updatedProduct.id);
      if (index !== -1) {
        products[index] = {
          ...products[index],
          ...updatedProduct,
          ticketType: updatedProduct.category === 'drink' ? 'BOT' : 'KOT',
        };
        io.emit('products_updated', products);
      }
    });

    socket.on('delete_product', (productId) => {
      products = products.filter((p) => p.id !== productId);
      io.emit('products_updated', products);
    });
  });

  // Next.js handler
  server.all(/.*/, (req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  httpServer.listen(port, () => {
    console.log(`> MboaEATS ready on http://${hostname}:${port}`);
  });
});
