import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { computeTotals } from '@/lib/format';
import {
  PLAN_PRICES,
  buildOrderNotifications,
  buildSeedLocalState,
  createTenantInstance,
  generateReservationCode,
  getTenantSummaries,
  loadLocalState,
  makeInitials,
  normalizeRoleKey,
  pickAvailableServer,
  saveLocalState,
  slugify,
  type LocalDbState,
  type LocalTenantInstance,
} from '@/lib/localBackend';

export type ProductOption = {
  name: string;
  price: number;
};

export type CourseGroup = 'Entrée' | 'Plat principal' | 'Boisson' | 'Dessert';

export type Product = {
  id: string;
  sku?: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  stock: number;
  image: string;
  ticketType?: 'KOT' | 'BOT';
  course?: CourseGroup;
  vintage?: string;
  origin?: string;
  servingTemp?: string;
  format?: string;
  options?: ProductOption[];
};

export type OrderItem = {
  productId: string;
  quantity: number;
  price: number;
  name: string;
  image?: string;
  ticketType?: 'KOT' | 'BOT';
  course?: CourseGroup;
  guestNumber?: number;
  selectedOptions?: ProductOption[];
};

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export type OrderStatus = 'pending' | 'preparing' | 'finished' | 'served';

export type PaymentProvider = 'orange_money' | 'mtn_momo' | 'card' | 'cash';

export type UserRoleKey = 'admin' | 'cashier' | 'kitchen' | 'server' | 'host';

export type TenantType = 'restaurant' | 'hotel_bar' | 'snack' | 'cafe' | 'lounge' | 'canteen' | 'wine_cellar';

export type SubscriptionPlan = 'essentiel' | 'pro' | 'entreprise';

export type TenantStatus = 'active' | 'suspended';

export type TenantSummary = {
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
  currency: string;
  paymentMethodLast: string;
  createdAt: string;
  tablesCount: number;
  productsCount: number;
  usersCount: number;
  ordersCount: number;
  revenue: number;
  logoUrl?: string;
};

export type NotificationLog = {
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

export type ServerStaff = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: string;
  roleKey?: UserRoleKey;
  zone: string;
  available: boolean;
  active?: boolean;
  avatarInitials: string;
};

export type ServiceCategory = {
  id: string;
  label: string;
  icon: string;
  ticketType: 'KOT' | 'BOT';
};

export type RestaurantTable = {
  id: string;
  label: string;
  zone: string;
  seats: number;
  status: 'vacant' | 'reserved' | 'occupied' | 'billing' | 'merged';
};

export type Reservation = {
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

export type LiveEvent = {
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

export const DEFAULT_MENU_BADGES: string[] = [
  'Spécialité du chef',
  'Recommandé',
  'Populaire',
  'Fait maison',
  'Promo',
  'Nouveau',
];

export type BillingSettings = {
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

export type Order = {
  id: string;
  tableId: string;
  zone?: string;
  guestCount: number;
  customerName: string;
  customerPhone?: string;
  reservationCode?: string;
  remarks?: string;
  assignedServerId: string | null;
  assignedServerName?: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  serviceCharge?: number;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentMethod: 'cash' | 'card' | 'mobile';
  paymentProvider?: PaymentProvider;
  paymentReference?: string;
  paymentPhone?: string;
  paymentStatus: 'paid' | 'awaiting_cashier' | 'unpaid';
  clientPaidAt?: string;
  cashierValidatedAt?: string;
  cashierName?: string;
  receiptPrintedAt?: string;
  orderType: OrderType;
  deliveryAddress?: string;
  deliveryQuarter?: string;
  deliveryNote?: string;
  createdAt: string;
  finishedAt?: string;
  servedAt?: string;
};

export type AppView = 'landing' | 'server' | 'kitchen' | 'cashier' | 'client' | 'admin' | 'superadmin';

export type RealtimeMode = 'connecting' | 'socket' | 'local';

export const DEFAULT_BILLING_SETTINGS: BillingSettings = {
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
};

const INITIAL_SEED = buildSeedLocalState();
const INITIAL_TENANT = INITIAL_SEED.tenants['tenant-bistro'] || Object.values(INITIAL_SEED.tenants)[0];
const DEFAULT_SERVERS: ServerStaff[] = INITIAL_TENANT.servers;
const DEFAULT_CATEGORIES: ServiceCategory[] = INITIAL_TENANT.categories;

// Client-only local database cache & cross-tab BroadcastChannel
let localDb: LocalDbState = INITIAL_SEED;
let localDbHydrated = false;
let realtimeInitStarted = false;
let syncChannel: BroadcastChannel | null = null;
const TAB_ID = `tab-${Math.random().toString(36).slice(2, 10)}`;

function ensureLocalDb(): LocalDbState {
  if (!localDbHydrated && typeof window !== 'undefined') {
    localDb = loadLocalState();
    localDbHydrated = true;
  }
  return localDb;
}

function getActiveLocalTenant(tenantId: string): LocalTenantInstance {
  const db = ensureLocalDb();
  if (db.tenants[tenantId]) return db.tenants[tenantId];
  return db.tenants['tenant-bistro'] || Object.values(db.tenants)[0];
}

function persistAndBroadcastLocal(db: LocalDbState, event?: LiveEvent) {
  localDb = db;
  localDbHydrated = true;
  saveLocalState(db);
  if (syncChannel) {
    try {
      syncChannel.postMessage({ source: TAB_ID, state: db, event });
    } catch {
      // Ignore postMessage issues
    }
  }
}

function snapshotFromTenant(
  db: LocalDbState,
  tenant: LocalTenantInstance,
  resetSession = false
): Partial<AppState> {
  return {
    activeTenantId: tenant.id,
    tenants: getTenantSummaries(db.tenants),
    notifications: [...db.notifications],
    orders: [...tenant.orders],
    products: [...tenant.products],
    tables: [...tenant.tables],
    servers: tenant.servers.length > 0 ? [...tenant.servers] : [...DEFAULT_SERVERS],
    categories: tenant.categories.length > 0 ? [...tenant.categories] : [...DEFAULT_CATEGORIES],
    reservations: [...tenant.reservations],
    events: [...tenant.events],
    billingSettings: {
      ...DEFAULT_BILLING_SETTINGS,
      ...tenant.billingSettings,
      menuBadges:
        tenant.billingSettings.menuBadges && tenant.billingSettings.menuBadges.length > 0
          ? [...tenant.billingSettings.menuBadges]
          : [...DEFAULT_MENU_BADGES],
      acceptedPayments: {
        ...DEFAULT_BILLING_SETTINGS.acceptedPayments,
        ...(tenant.billingSettings.acceptedPayments || {}),
      },
    },
    ...(resetSession
      ? {
          cart: [],
          clientSessionOrderIds: [],
          activeReservation: null,
          activeServerId: 'all',
          tableId: '',
          receiptOrder: null,
        }
      : {}),
  };
}

interface CreateTenantPayload {
  name: string;
  type: TenantType;
  city: string;
  country: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  plan: SubscriptionPlan;
  currency?: string;
  paymentMethod?: string;
}

interface AppState {
  socket: Socket | null;
  connected: boolean;
  mode: RealtimeMode;
  tenants: TenantSummary[];
  activeTenantId: string;
  notifications: NotificationLog[];
  products: Product[];
  orders: Order[];
  tables: RestaurantTable[];
  servers: ServerStaff[];
  categories: ServiceCategory[];
  reservations: Reservation[];
  events: LiveEvent[];
  billingSettings: BillingSettings;
  cart: OrderItem[];
  clientSessionOrderIds: string[];
  activeReservation: Reservation | null;
  checkinError: string | null;
  userRole: AppView;
  activeServerId: string;
  tableId: string;
  orderType: OrderType;
  receiptOrder: Order | null;
  lastToast: { message: string; tone: 'success' | 'info' | 'warning' } | null;

  connectSocket: () => void;
  setUserRole: (role: AppView) => void;
  setActiveServerId: (serverId: string) => void;
  setOrderType: (type: OrderType) => void;
  setTableId: (tableId: string) => void;

  // Multi-tenant & Super Admin actions
  switchTenant: (tenantId: string, targetRole?: AppView) => void;
  createTenant: (payload: CreateTenantPayload) => void;
  updateTenant: (tenantId: string, patch: Partial<TenantSummary>) => void;
  deleteTenant: (tenantId: string) => void;
  resendNotification: (notificationId: string) => void;

  addToCart: (product: Product, selectedOptions?: ProductOption[], guestNumber?: number) => void;
  decreaseQuantity: (cartItemIndex: number) => void;
  removeFromCart: (cartItemIndex: number) => void;
  clearCart: () => void;

  submitOrder: (params: {
    paymentMethod: Order['paymentMethod'];
    paymentProvider?: PaymentProvider;
    guestCount: number;
    customerName?: string;
    customerPhone?: string;
    reservationCode?: string;
    remarks?: string;
    zone?: string;
    deliveryAddress?: string;
    deliveryQuarter?: string;
    deliveryNote?: string;
  }) => Order | null;

  // Reservations & Check-in
  createReservation: (payload: Omit<Reservation, 'id' | 'code' | 'status' | 'createdAt'>) => void;
  checkinReservation: (code: string) => void;
  clearCheckinError: () => void;
  clearActiveReservation: () => void;
  updateReservationStatus: (id: string, status: Reservation['status']) => void;

  // Payment & Cashier Sync
  confirmClientPayment: (params: { orderId: string; provider: PaymentProvider; phone?: string; reference?: string }) => void;
  validateCashierPayment: (orderId: string, cashierName?: string) => void;
  markReceiptPrinted: (orderId: string, by?: string) => void;

  closeReceipt: () => void;
  openReceipt: (order: Order) => void;
  dismissToast: () => void;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;

  updateOrderStatus: (orderId: string, status: OrderStatus, serverId?: string) => void;
  assignOrderServer: (orderId: string, serverId: string) => void;
  toggleServerAvailability: (serverId: string) => void;

  // CRUD Users
  addUser: (user: Omit<ServerStaff, 'id' | 'avatarInitials'>) => void;
  updateUser: (user: ServerStaff) => void;
  deleteUser: (userId: string) => void;

  // CRUD Tables
  updateTableStatus: (tableId: string, status: RestaurantTable['status']) => void;
  addTable: (table: RestaurantTable) => void;
  updateTable: (table: RestaurantTable) => void;
  deleteTable: (tableId: string) => void;

  // CRUD Categories / Services
  addCategory: (cat: ServiceCategory) => void;
  updateCategory: (cat: ServiceCategory) => void;
  deleteCategory: (catId: string) => void;

  // Billing & Products
  updateBillingSettings: (settings: BillingSettings) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
}

function activeSocket(): Socket | null {
  if (typeof window === 'undefined') return null;
  const s = useStore.getState().socket;
  return s && s.connected ? s : null;
}

function pushLocalEvent(
  db: LocalDbState,
  tenant: LocalTenantInstance,
  event: Omit<LiveEvent, 'id' | 'createdAt'>
): LiveEvent {
  const entry: LiveEvent = {
    ...event,
    id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
  };
  tenant.events = [entry, ...tenant.events].slice(0, 80);
  persistAndBroadcastLocal(db, entry);

  const role = useStore.getState().userRole;
  if (role !== 'landing' && entry.targetRoles.includes(role as any)) {
    const canShow =
      role !== 'client' ||
      (entry.orderId && useStore.getState().clientSessionOrderIds.includes(entry.orderId)) ||
      (entry.reservationCode && useStore.getState().activeReservation?.code === entry.reservationCode);
    if (canShow) {
      const tone = entry.type === 'payment_validated' || entry.type === 'payment_client' ? 'success' : 'info';
      useStore.getState().showToast(entry.title, tone);
    }
  }
  return entry;
}

export const useStore = create<AppState>((set, get) => ({
  socket: null,
  connected: false,
  mode: 'connecting',
  tenants: getTenantSummaries(INITIAL_SEED.tenants),
  activeTenantId: INITIAL_TENANT.id,
  notifications: [...INITIAL_SEED.notifications],
  products: [...INITIAL_TENANT.products],
  orders: [...INITIAL_TENANT.orders],
  tables: [...INITIAL_TENANT.tables],
  servers: [...INITIAL_TENANT.servers],
  categories: [...INITIAL_TENANT.categories],
  reservations: [...INITIAL_TENANT.reservations],
  events: [...INITIAL_TENANT.events],
  billingSettings: { ...INITIAL_TENANT.billingSettings },
  cart: [],
  clientSessionOrderIds: [],
  activeReservation: null,
  checkinError: null,
  userRole: 'landing',
  activeServerId: 'all',
  tableId: '',
  orderType: 'dine_in',
  receiptOrder: null,
  lastToast: null,

  connectSocket: () => {
    if (typeof window === 'undefined' || realtimeInitStarted) return;
    realtimeInitStarted = true;

    // 1. Hydrate immediately from localStorage so deployed serverless instances show real persisted data right away.
    const db = ensureLocalDb();
    const initialTenant = getActiveLocalTenant(get().activeTenantId);
    set(snapshotFromTenant(db, initialTenant, false));

    const enableLocalMode = () => {
      set({ socket: null, connected: false, mode: 'local' });

      if (typeof BroadcastChannel !== 'undefined' && !syncChannel) {
        syncChannel = new BroadcastChannel('tableox-sync');
        syncChannel.onmessage = (msg) => {
          const data = msg?.data;
          if (!data || data.source === TAB_ID || !data.state?.tenants) return;
          localDb = data.state as LocalDbState;
          localDbHydrated = true;
          const active = getActiveLocalTenant(get().activeTenantId);
          set(snapshotFromTenant(localDb, active, false));
          if (data.event) {
            const evt = data.event as LiveEvent;
            const role = get().userRole;
            if (role !== 'landing' && evt.targetRoles.includes(role as any)) {
              const tone = evt.type === 'payment_validated' || evt.type === 'payment_client' ? 'success' : 'info';
              get().showToast(evt.title, tone);
            }
          }
        };
      }
    };

    // 2. Probe HTTP 200 endpoint to avoid ever hitting /socket.io (404) on Vercel/serverless hosting.
    fetch('/api/realtime-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { socket: false }))
      .then((info) => {
        if (!info || info.socket !== true) {
          enableLocalMode();
          return;
        }

        const socket = io({
          reconnectionAttempts: 3,
          reconnectionDelay: 1000,
          timeout: 4000,
        });

        let failedAttempts = 0;

        socket.on('connect', () => {
          failedAttempts = 0;
          set({ connected: true, mode: 'socket' });
        });

        socket.on('disconnect', () => set({ connected: false }));

        socket.on('connect_error', () => {
          failedAttempts += 1;
          set({ connected: false });
          if (failedAttempts >= 3) {
            socket.close();
            enableLocalMode();
          }
        });

        socket.on(
          'init',
          ({ tenantId, orders, products, tables, servers, categories, reservations, billingSettings, events, tenants, notifications }) => {
            set({
              activeTenantId: tenantId || 'tenant-bistro',
              orders: orders || [],
              products: products || [],
              tables: tables || [],
              servers: servers && servers.length > 0 ? servers : DEFAULT_SERVERS,
              categories: categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES,
              reservations: reservations || [],
              events: events || [],
              billingSettings: billingSettings
                ? {
                    ...DEFAULT_BILLING_SETTINGS,
                    ...billingSettings,
                    menuBadges:
                      billingSettings.menuBadges && billingSettings.menuBadges.length > 0
                        ? billingSettings.menuBadges
                        : [...DEFAULT_MENU_BADGES],
                  }
                : DEFAULT_BILLING_SETTINGS,
              tenants: tenants || get().tenants,
              notifications: notifications || get().notifications,
              cart: [],
              clientSessionOrderIds: [],
              activeReservation: null,
              activeServerId: 'all',
              tableId: '',
              receiptOrder: null,
            });
          }
        );

        socket.on('tenants_updated', (tenants: TenantSummary[]) => set({ tenants }));
        socket.on('notifications_updated', (notifications: NotificationLog[]) => set({ notifications }));

        socket.on('tenant_created_ack', ({ name }: { tenantId: string; name: string }) => {
          get().showToast(`Espace « ${name} » créé et activé avec sa base dédiée !`, 'success');
        });

        socket.on('notification_sent', ({ orderId }: { orderId: string }) => {
          const role = get().userRole;
          if (role !== 'landing') {
            get().showToast(`SMS & WhatsApp envoyés pour #${orderId}`, 'success');
          }
        });

        socket.on('order_added', (order: Order) => {
          set((state) => {
            if (state.orders.some((o) => o.id === order.id)) return state;
            return { orders: [order, ...state.orders] };
          });
        });

        socket.on('order_created_ack', (order: Order) => {
          set((state) => ({
            clientSessionOrderIds: state.clientSessionOrderIds.includes(order.id)
              ? state.clientSessionOrderIds
              : [order.id, ...state.clientSessionOrderIds],
            receiptOrder: order,
          }));
        });

        socket.on('order_updated', (updatedOrder: Order) => {
          set((state) => ({
            orders: state.orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
            receiptOrder:
              state.receiptOrder && state.receiptOrder.id === updatedOrder.id
                ? updatedOrder
                : state.receiptOrder,
          }));
        });

        socket.on('reservation_created_ack', (reservation: Reservation) => {
          set({ activeReservation: reservation, checkinError: null });
          get().showToast(`Réservation confirmée · Code ${reservation.code}`, 'success');
        });

        socket.on('reservation_checked_in', (reservation: Reservation) => {
          set({
            activeReservation: reservation,
            tableId: reservation.tableId,
            checkinError: null,
          });
          get().showToast(`Bienvenue ${reservation.customerName} · Table ${reservation.tableId} ouverte`, 'success');
        });

        socket.on('reservation_checkin_error', ({ message }: { message: string }) => {
          set({ checkinError: message });
          get().showToast(message, 'warning');
        });

        socket.on('live_event', (evt: LiveEvent) => {
          set((state) => ({ events: [evt, ...state.events].slice(0, 80) }));
          const role = get().userRole;
          if (role !== 'landing' && evt.targetRoles.includes(role as any)) {
            if (role === 'client') {
              const isMine =
                (evt.orderId && get().clientSessionOrderIds.includes(evt.orderId)) ||
                (evt.reservationCode && get().activeReservation?.code === evt.reservationCode);
              if (!isMine) return;
            }
            const tone = evt.type === 'payment_validated' || evt.type === 'payment_client' ? 'success' : 'info';
            get().showToast(evt.title, tone);
          }
        });

        socket.on('products_updated', (products: Product[]) => set({ products }));
        socket.on('tables_updated', (tables: RestaurantTable[]) => set({ tables }));
        socket.on('servers_updated', (servers: ServerStaff[]) => set({ servers }));
        socket.on('categories_updated', (categories: ServiceCategory[]) => set({ categories }));
        socket.on('reservations_updated', (reservations: Reservation[]) => set({ reservations }));
        socket.on('billing_updated', (billingSettings: BillingSettings) => set({ billingSettings }));

        set({ socket });
      })
      .catch(() => {
        enableLocalMode();
      });
  },

  setUserRole: (role) => set({ userRole: role }),
  setActiveServerId: (activeServerId) => set({ activeServerId }),
  setOrderType: (orderType) => set({ orderType }),
  setTableId: (tableId) => set({ tableId }),

  switchTenant: (tenantId, targetRole) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('switch_tenant', { tenantId });
    } else {
      const db = ensureLocalDb();
      const target = db.tenants[tenantId];
      if (target) {
        set(snapshotFromTenant(db, target, true));
      }
    }
    const found = get().tenants.find((t) => t.id === tenantId);
    if (targetRole) {
      set({ userRole: targetRole });
    }
    if (found) {
      get().showToast(`Espace actif : ${found.name}`, 'info');
    }
  },

  createTenant: (payload) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('create_tenant', payload);
      return;
    }

    const cleanName = String(payload?.name || '').trim();
    if (!cleanName) return;

    const db = ensureLocalDb();
    const baseSlug = slugify(cleanName);
    let id = `tenant-${baseSlug}`;
    while (db.tenants[id]) {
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

    db.tenants[created.id] = created;
    const onboardingSms: NotificationLog = {
      id: `notif-onb-${Date.now()}`,
      tenantId: created.id,
      tenantName: created.name,
      channel: 'sms',
      recipientPhone: created.ownerPhone,
      recipientName: created.ownerName,
      orderId: `SUB-${created.billingSettings.invoicePrefix}`,
      title: `Activation espace ${created.name}`,
      body: `Bienvenue sur TableoX ! Votre espace ${created.name} (forfait ${plan.toUpperCase()}) est actif.`,
      status: 'simulated',
      createdAt: new Date().toISOString(),
    };
    db.notifications = [onboardingSms, ...db.notifications].slice(0, 200);
    persistAndBroadcastLocal(db);
    set(snapshotFromTenant(db, created, true));
    get().showToast(`Espace « ${created.name} » créé et activé !`, 'success');
  },

  updateTenant: (tenantId, patch) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_tenant', { tenantId, patch });
      get().showToast('Établissement mis à jour', 'success');
      return;
    }

    const db = ensureLocalDb();
    const target = db.tenants[tenantId];
    if (!target || !patch) return;

    if (typeof patch.name === 'string' && patch.name.trim()) {
      target.name = patch.name.trim();
      target.billingSettings.institutionName = target.name;
    }
    if (patch.plan === 'essentiel' || patch.plan === 'pro' || patch.plan === 'entreprise') {
      target.plan = patch.plan;
      target.monthlyPrice = PLAN_PRICES[patch.plan];
    }
    if (patch.status === 'active' || patch.status === 'suspended') {
      target.status = patch.status;
    }
    if (typeof patch.city === 'string') target.city = patch.city.trim();
    if (typeof patch.country === 'string') target.country = patch.country.trim();
    if (typeof patch.ownerName === 'string') target.ownerName = patch.ownerName.trim();
    if (typeof patch.ownerPhone === 'string') target.ownerPhone = patch.ownerPhone.trim();
    if (typeof patch.type === 'string') target.type = patch.type;
    if (typeof patch.currency === 'string' && patch.currency.trim()) target.billingSettings.currency = patch.currency.trim();
    if (typeof patch.logoUrl === 'string') target.billingSettings.logoUrl = patch.logoUrl.trim();

    persistAndBroadcastLocal(db);
    const current = getActiveLocalTenant(get().activeTenantId);
    set(snapshotFromTenant(db, current, false));
    get().showToast('Établissement mis à jour', 'success');
  },

  deleteTenant: (tenantId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('delete_tenant', { tenantId });
      get().showToast('Établissement supprimé', 'warning');
      return;
    }

    const db = ensureLocalDb();
    if (Object.keys(db.tenants).length <= 1 || !db.tenants[tenantId]) return;
    delete db.tenants[tenantId];
    const fallback = Object.values(db.tenants)[0];
    const nextTenantId = get().activeTenantId === tenantId ? fallback.id : get().activeTenantId;
    persistAndBroadcastLocal(db);
    set(snapshotFromTenant(db, getActiveLocalTenant(nextTenantId), get().activeTenantId === tenantId));
    get().showToast('Établissement supprimé', 'warning');
  },

  resendNotification: (notificationId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('resend_notification', { notificationId });
      get().showToast('Notification renvoyée (simulation)', 'success');
      return;
    }

    const db = ensureLocalDb();
    const found = db.notifications.find((n) => n.id === notificationId);
    if (!found) return;
    const resent: NotificationLog = {
      ...found,
      id: `notif-re-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      title: `${found.title} (renvoyé)`,
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    db.notifications = [resent, ...db.notifications].slice(0, 200);
    persistAndBroadcastLocal(db);
    set({ notifications: [...db.notifications] });
    get().showToast('Notification renvoyée (simulation)', 'success');
  },

  addToCart: (product, selectedOptions = [], guestNumber = 1) => {
    set((state) => {
      const existingIndex = state.cart.findIndex((item) => {
        if (item.productId !== product.id) return false;
        if ((item.guestNumber || 1) !== guestNumber) return false;
        const itemOpts = item.selectedOptions || [];
        if (itemOpts.length !== selectedOptions.length) return false;
        return selectedOptions.every((opt) => itemOpts.some((io) => io.name === opt.name));
      });

      if (existingIndex >= 0) {
        const newCart = [...state.cart];
        newCart[existingIndex] = {
          ...newCart[existingIndex],
          quantity: newCart[existingIndex].quantity + 1,
        };
        return { cart: newCart };
      }

      const optionsPrice = selectedOptions.reduce((sum, opt) => sum + opt.price, 0);
      return {
        cart: [
          ...state.cart,
          {
            productId: product.id,
            name: product.name,
            image: product.image,
            ticketType: product.ticketType || (product.category === 'drink' ? 'BOT' : 'KOT'),
            course:
              product.course ||
              (product.category === 'drink'
                ? 'Boisson'
                : product.category === 'dessert'
                  ? 'Dessert'
                  : product.category === 'side'
                    ? 'Entrée'
                    : 'Plat principal'),
            guestNumber,
            price: product.price + optionsPrice,
            quantity: 1,
            selectedOptions,
          },
        ],
      };
    });
  },

  decreaseQuantity: (cartItemIndex) => {
    set((state) => {
      const item = state.cart[cartItemIndex];
      if (!item) return state;
      if (item.quantity > 1) {
        const newCart = [...state.cart];
        newCart[cartItemIndex] = { ...item, quantity: item.quantity - 1 };
        return { cart: newCart };
      }
      return { cart: state.cart.filter((_, index) => index !== cartItemIndex) };
    });
  },

  removeFromCart: (cartItemIndex) => {
    set((state) => ({ cart: state.cart.filter((_, index) => index !== cartItemIndex) }));
  },

  clearCart: () => set({ cart: [] }),

  submitOrder: ({ paymentMethod, paymentProvider, guestCount, customerName, customerPhone, reservationCode, remarks, zone, deliveryAddress, deliveryQuarter, deliveryNote }) => {
    const { cart, orderType, tableId, billingSettings } = get();
    if (cart.length === 0) return null;

    const effectiveTable =
      orderType === 'dine_in' ? tableId || 'T1' : orderType === 'takeaway' ? 'EMP' : 'LIV';
    const rawSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const { subtotal, discount, serviceCharge, tax, total } = computeTotals({
      subtotal: rawSubtotal,
      discountRate: billingSettings.defaultDiscountRate,
      vatEnabled: billingSettings.vatEnabled,
      vatRate: billingSettings.vatRate,
      vatIncluded: billingSettings.vatIncluded,
      serviceChargeRate: billingSettings.serviceChargeRate,
      currency: billingSettings.currency,
    });

    const resolvedProvider: PaymentProvider =
      paymentProvider ||
      (paymentMethod === 'mobile' ? 'orange_money' : paymentMethod === 'card' ? 'card' : 'cash');

    const payload = {
      items: cart,
      subtotal,
      discount,
      serviceCharge,
      tax,
      total,
      paymentMethod,
      paymentProvider: resolvedProvider,
      paymentStatus: 'unpaid' as const,
      orderType,
      tableId: effectiveTable,
      zone: zone || (orderType === 'dine_in' ? 'Salle principale' : orderType === 'delivery' ? (deliveryQuarter?.trim() || 'Livraison') : 'Comptoir'),
      guestCount,
      customerName: customerName?.trim() || (orderType === 'delivery' ? 'Client livraison' : `Table ${effectiveTable}`),
      customerPhone: customerPhone?.trim() || '',
      reservationCode: reservationCode || undefined,
      remarks: remarks?.trim() || '',
      deliveryAddress: deliveryAddress?.trim() || '',
      deliveryQuarter: deliveryQuarter?.trim() || '',
      deliveryNote: deliveryNote?.trim() || '',
    };

    const socket = activeSocket();
    if (socket) {
      const tempId = `${billingSettings.invoicePrefix}-${billingSettings.nextInvoiceNumber}`;
      socket.emit('new_order', payload);
      const receipt: Order = {
        id: tempId,
        ...payload,
        status: 'pending',
        assignedServerId: null,
        assignedServerName: null,
        createdAt: new Date().toISOString(),
      };
      set({ receiptOrder: receipt });
      get().clearCart();
      return receipt;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const id = `${tenant.billingSettings.invoicePrefix}-${tenant.billingSettings.nextInvoiceNumber++}`;
    const newOrder: Order = {
      id,
      ...payload,
      status: 'pending',
      assignedServerId: null,
      assignedServerName: null,
      createdAt: new Date().toISOString(),
    };

    newOrder.items.forEach((item) => {
      const product = tenant.products.find((p) => p.id === item.productId);
      if (product) product.stock = Math.max(0, product.stock - item.quantity);
    });

    if (newOrder.orderType === 'dine_in' && newOrder.tableId) {
      const table = tenant.tables.find((t) => t.id === newOrder.tableId);
      if (table) {
        table.status = 'occupied';
      }
    }

    tenant.orders = [newOrder, ...tenant.orders];
    pushLocalEvent(db, tenant, {
      type: 'order',
      title: `Nouvelle commande #${newOrder.id}`,
      message: `Table ${newOrder.tableId} (${newOrder.guestCount} pers.) · ${newOrder.total} ${tenant.billingSettings.currency} · transmise en cuisine.`,
      targetRoles: ['kitchen', 'server', 'cashier', 'admin'],
      orderId: newOrder.id,
      tableId: newOrder.tableId,
    });

    set((state) => ({
      ...snapshotFromTenant(db, tenant, false),
      clientSessionOrderIds: state.clientSessionOrderIds.includes(newOrder.id)
        ? state.clientSessionOrderIds
        : [newOrder.id, ...state.clientSessionOrderIds],
      receiptOrder: newOrder,
      cart: [],
    }));
    return newOrder;
  },

  createReservation: (payload) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('create_reservation', payload);
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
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

    tenant.reservations = [reservation, ...tenant.reservations];
    if (chosenTable && chosenTable.status === 'vacant') {
      chosenTable.status = 'reserved';
    }

    pushLocalEvent(db, tenant, {
      type: 'reservation',
      title: 'Réservation confirmée',
      message: `${reservation.customerName} · Table ${reservation.tableId} (${reservation.guestCount} pers.) · Code ${reservation.code}.`,
      targetRoles: ['cashier', 'admin', 'server'],
      reservationCode: reservation.code,
      tableId: reservation.tableId,
    });

    set({
      ...snapshotFromTenant(db, tenant, false),
      activeReservation: reservation,
      checkinError: null,
    });
    get().showToast(`Réservation confirmée · Code ${reservation.code}`, 'success');
  },

  checkinReservation: (code) => {
    set({ checkinError: null });
    const socket = activeSocket();
    if (socket) {
      socket.emit('checkin_reservation', { code });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const normalized = String(code || '').trim().toUpperCase();
    const res = tenant.reservations.find(
      (r) => r.code.toUpperCase() === normalized && r.status !== 'cancelled'
    );
    if (!res) {
      const msg = `Aucune réservation active trouvée pour le code « ${normalized} ».`;
      set({ checkinError: msg });
      get().showToast(msg, 'warning');
      return;
    }

    res.status = 'checked_in';
    const table = tenant.tables.find((t) => t.id === res.tableId);
    if (table) table.status = 'occupied';

    pushLocalEvent(db, tenant, {
      type: 'checkin',
      title: 'Client installé à table',
      message: `${res.customerName} (${res.code}) a déverrouillé la Table ${res.tableId} (${res.guestCount} pers.).`,
      targetRoles: ['server', 'cashier', 'kitchen', 'admin'],
      reservationCode: res.code,
      tableId: res.tableId,
    });

    set({
      ...snapshotFromTenant(db, tenant, false),
      activeReservation: { ...res },
      tableId: res.tableId,
      checkinError: null,
    });
    get().showToast(`Bienvenue ${res.customerName} · Table ${res.tableId} ouverte`, 'success');
  },

  clearCheckinError: () => set({ checkinError: null }),
  clearActiveReservation: () => set({ activeReservation: null }),

  updateReservationStatus: (id, status) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_reservation_status', { id, status });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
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
    }
    persistAndBroadcastLocal(db);
    set(snapshotFromTenant(db, tenant, false));
  },

  confirmClientPayment: ({ orderId, provider, phone, reference }) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('confirm_client_payment', { orderId, provider, phone, reference });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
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
    if (table) table.status = 'billing';

    const [waLog, smsLog] = buildOrderNotifications(tenant, order, 'payment_initiated');
    db.notifications = [waLog, smsLog, ...db.notifications].slice(0, 200);

    const providerLabel =
      provider === 'orange_money'
        ? 'Orange Money'
        : provider === 'mtn_momo'
          ? 'MTN MoMo'
          : provider === 'card'
            ? 'Carte bancaire'
            : 'Espèces';

    pushLocalEvent(db, tenant, {
      type: 'payment_client',
      title: `Paiement ${providerLabel} initié`,
      message: `Table ${order.tableId} (#${order.id}) · Réf ${order.paymentReference}.`,
      targetRoles: ['server', 'cashier', 'admin', 'client'],
      orderId: order.id,
      tableId: order.tableId,
      assignedServerId: order.assignedServerId,
    });

    set((state) => ({
      ...snapshotFromTenant(db, tenant, false),
      receiptOrder: state.receiptOrder?.id === order.id ? { ...order } : state.receiptOrder,
    }));
  },

  validateCashierPayment: (orderId, cashierName) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('validate_cashier_payment', { orderId, cashierName });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const order = tenant.orders.find((o) => o.id === orderId);
    if (!order) return;

    order.paymentStatus = 'paid';
    order.cashierValidatedAt = new Date().toISOString();
    order.cashierName = String(cashierName || 'Caisse principale');

    const table = tenant.tables.find((t) => t.id === order.tableId);
    if (table) table.status = order.status === 'served' ? 'vacant' : 'occupied';

    if (order.reservationCode) {
      const res = tenant.reservations.find((r) => r.code === order.reservationCode);
      if (res && order.status === 'served') res.status = 'completed';
    }

    const [waLog, smsLog] = buildOrderNotifications(tenant, order, 'payment_validated');
    db.notifications = [waLog, smsLog, ...db.notifications].slice(0, 200);

    pushLocalEvent(db, tenant, {
      type: 'payment_validated',
      title: `Transaction validée · #${order.id}`,
      message: `Table ${order.tableId} encaissée par ${order.cashierName}.`,
      targetRoles: ['client', 'server', 'cashier', 'admin'],
      orderId: order.id,
      tableId: order.tableId,
      assignedServerId: order.assignedServerId,
    });

    set((state) => ({
      ...snapshotFromTenant(db, tenant, false),
      receiptOrder: state.receiptOrder?.id === order.id ? { ...order } : state.receiptOrder,
    }));
  },

  markReceiptPrinted: (orderId, by) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('mark_receipt_printed', { orderId, by });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const order = tenant.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.receiptPrintedAt = new Date().toISOString();

    pushLocalEvent(db, tenant, {
      type: 'print',
      title: `Facture imprimée #${order.id}`,
      message: `Ticket thermique édité pour Table ${order.tableId} par ${by || 'Serveur'}.`,
      targetRoles: ['server', 'cashier', 'admin'],
      orderId: order.id,
      tableId: order.tableId,
      assignedServerId: order.assignedServerId,
    });

    set((state) => ({
      ...snapshotFromTenant(db, tenant, false),
      receiptOrder: state.receiptOrder?.id === order.id ? { ...order } : state.receiptOrder,
    }));
  },

  closeReceipt: () => set({ receiptOrder: null }),
  openReceipt: (order) => set({ receiptOrder: order }),

  showToast: (message, tone = 'info') => {
    set({ lastToast: { message, tone } });
    setTimeout(() => {
      const current = get().lastToast;
      if (current && current.message === message) {
        set({ lastToast: null });
      }
    }, 3800);
  },

  dismissToast: () => set({ lastToast: null }),

  updateOrderStatus: (orderId, status, serverId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_order_status', { orderId, status, serverId });
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      const order = tenant.orders.find((o) => o.id === orderId);
      if (order) {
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
          pushLocalEvent(db, tenant, {
            type: 'kitchen',
            title: `Commande prête · #${order.id}`,
            message: `Table ${order.tableId} prête en cuisine, attribuée à ${order.assignedServerName || 'l’équipe'}.`,
            targetRoles: ['server', 'client', 'cashier', 'admin'],
            orderId: order.id,
            tableId: order.tableId,
            assignedServerId: order.assignedServerId,
          });
        } else if (status === 'served') {
          order.servedAt = new Date().toISOString();
          const stillActive = tenant.orders.some(
            (o) => o.tableId === order.tableId && o.status !== 'served'
          );
          if (!stillActive && order.paymentStatus === 'paid') {
            const table = tenant.tables.find((t) => t.id === order.tableId);
            if (table && (table.status === 'occupied' || table.status === 'billing')) {
              table.status = 'vacant';
            }
          }
          persistAndBroadcastLocal(db);
        } else {
          persistAndBroadcastLocal(db);
        }
        set((state) => ({
          ...snapshotFromTenant(db, tenant, false),
          receiptOrder: state.receiptOrder?.id === order.id ? { ...order } : state.receiptOrder,
        }));
      }
    }

    if (status === 'finished') {
      get().showToast('Commande prête et attribuée automatiquement', 'success');
    } else if (status === 'served') {
      get().showToast('Commande marquée comme servie', 'info');
    }
  },

  assignOrderServer: (orderId, serverId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('assign_order_server', { orderId, serverId });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const order = tenant.orders.find((o) => o.id === orderId);
    const srv = tenant.servers.find((s) => s.id === serverId);
    if (order && srv) {
      order.assignedServerId = srv.id;
      order.assignedServerName = srv.name;
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
  },

  toggleServerAvailability: (serverId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('toggle_server_availability', { serverId });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const srv = tenant.servers.find((s) => s.id === serverId);
    if (srv) {
      srv.available = !srv.available;
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
  },

  addUser: (user) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('add_user', user);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      const newUser: ServerStaff = {
        id: `u${Date.now()}`,
        name: String(user.name || 'Utilisateur').trim(),
        email: String(user.email || '').trim(),
        phone: String(user.phone || '').trim(),
        role: String(user.role || 'Serveur').trim(),
        roleKey: normalizeRoleKey(user.roleKey),
        zone: String(user.zone || 'Salle principale').trim(),
        available: user.available !== false,
        active: user.active !== false,
        avatarInitials: makeInitials(String(user.name || 'TB')),
      };
      tenant.servers = [...tenant.servers, newUser];
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`Utilisateur « ${user.name} » ajouté`, 'success');
  },

  updateUser: (user) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_user', user);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.servers = tenant.servers.map((s) =>
        s.id === user.id
          ? { ...s, ...user, avatarInitials: makeInitials(String(user.name || s.name)) }
          : s
      );
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`Profil « ${user.name} » mis à jour`, 'success');
  },

  deleteUser: (userId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('delete_user', userId);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.servers = tenant.servers.filter((s) => s.id !== userId);
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast('Utilisateur supprimé', 'warning');
  },

  updateTableStatus: (tableId, status) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_table_status', { tableId, status });
      return;
    }

    const db = ensureLocalDb();
    const tenant = getActiveLocalTenant(get().activeTenantId);
    const table = tenant.tables.find((t) => t.id === tableId);
    if (table) {
      table.status = status;
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
  },

  addTable: (table) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('add_table', table);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      const cleanId = String(table.id || `T${tenant.tables.length + 1}`).trim().toUpperCase();
      if (!tenant.tables.some((t) => t.id === cleanId)) {
        tenant.tables = [
          ...tenant.tables,
          {
            id: cleanId,
            label: String(table.label || `Table ${cleanId}`).trim(),
            zone: String(table.zone || 'Salle principale').trim(),
            seats: Math.max(1, Math.min(8, Number(table.seats) || 4)),
            status: table.status || 'vacant',
          },
        ];
        persistAndBroadcastLocal(db);
        set(snapshotFromTenant(db, tenant, false));
      }
    }
    get().showToast(`Table ${table.id} ajoutée`, 'success');
  },

  updateTable: (table) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_table', table);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.tables = tenant.tables.map((t) =>
        t.id === table.id
          ? { ...t, ...table, seats: Math.max(1, Math.min(8, Number(table.seats) || t.seats)) }
          : t
      );
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`Table ${table.id} mise à jour`, 'success');
  },

  deleteTable: (tableId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('delete_table', tableId);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.tables = tenant.tables.filter((t) => t.id !== tableId);
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`Table ${tableId} supprimée`, 'warning');
  },

  addCategory: (cat) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('add_category', cat);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      const cleanId = slugify(cat.id || cat.label || `cat-${Date.now()}`);
      if (!tenant.categories.some((c) => c.id === cleanId)) {
        tenant.categories = [
          ...tenant.categories,
          {
            id: cleanId,
            label: String(cat.label || cleanId).trim(),
            icon: String(cat.icon || 'fa-solid fa-utensils'),
            ticketType: cat.ticketType === 'BOT' ? 'BOT' : 'KOT',
          },
        ];
        persistAndBroadcastLocal(db);
        set(snapshotFromTenant(db, tenant, false));
      }
    }
    get().showToast(`Service « ${cat.label} » ajouté`, 'success');
  },

  updateCategory: (cat) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_category', cat);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.categories = tenant.categories.map((c) => (c.id === cat.id ? { ...c, ...cat } : c));
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`Service « ${cat.label} » mis à jour`, 'success');
  },

  deleteCategory: (catId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('delete_category', catId);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.categories = tenant.categories.filter((c) => c.id !== catId);
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast('Service supprimé', 'warning');
  },

  updateBillingSettings: (settings) => {
    const socket = activeSocket();
    if (socket) {
      set({ billingSettings: settings });
      socket.emit('update_billing_settings', settings);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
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
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast('Paramètres de facturation enregistrés', 'success');
  },

  addProduct: (product) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('add_product', product);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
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
      tenant.products = [newProduct, ...tenant.products];
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`« ${product.name} » ajouté au menu`, 'success');
  },

  updateProduct: (product) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('update_product', product);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      const catMeta = tenant.categories.find((c) => c.id === product.category);
      tenant.products = tenant.products.map((p) =>
        p.id === product.id
          ? {
              ...p,
              ...product,
              ticketType:
                product.ticketType ||
                catMeta?.ticketType ||
                (product.category === 'drink' ? 'BOT' : 'KOT'),
            }
          : p
      );
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast(`« ${product.name} » mis à jour`, 'success');
  },

  deleteProduct: (productId) => {
    const socket = activeSocket();
    if (socket) {
      socket.emit('delete_product', productId);
    } else {
      const db = ensureLocalDb();
      const tenant = getActiveLocalTenant(get().activeTenantId);
      tenant.products = tenant.products.filter((p) => p.id !== productId);
      persistAndBroadcastLocal(db);
      set(snapshotFromTenant(db, tenant, false));
    }
    get().showToast('Produit retiré du menu', 'warning');
  },
}));
