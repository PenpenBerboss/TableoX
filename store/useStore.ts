import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { computeTotals } from '@/lib/format';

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

export type TenantType = 'restaurant' | 'hotel_bar' | 'snack' | 'cafe' | 'lounge' | 'canteen';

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

const DEFAULT_CATEGORIES: ServiceCategory[] = [
  { id: 'grillades', label: 'Grillades', icon: 'fa-solid fa-fire-flame-curved', ticketType: 'KOT' },
  { id: 'burger', label: 'Burgers', icon: 'fa-solid fa-burger', ticketType: 'KOT' },
  { id: 'wrap', label: 'Wraps & Tacos', icon: 'fa-solid fa-bread-slice', ticketType: 'KOT' },
  { id: 'side', label: 'Accompagnements', icon: 'fa-solid fa-bowl-food', ticketType: 'KOT' },
  { id: 'drink', label: 'Boissons', icon: 'fa-solid fa-martini-glass-citrus', ticketType: 'BOT' },
  { id: 'dessert', label: 'Desserts', icon: 'fa-solid fa-ice-cream', ticketType: 'KOT' },
];

const DEFAULT_SERVERS: ServerStaff[] = [
  { id: 's1', name: 'Éric Mballa', email: 'eric@tableox.app', phone: '+237 691 10 20 30', role: 'Serveur Senior', roleKey: 'server', zone: 'Salle principale', available: true, active: true, avatarInitials: 'EM' },
  { id: 's2', name: 'Clarisse Ngono', email: 'clarisse@tableox.app', phone: '+237 692 20 30 40', role: 'Serveuse', roleKey: 'server', zone: 'Terrasse', available: true, active: true, avatarInitials: 'CN' },
  { id: 's3', name: 'Boris Tchamba', email: 'boris@tableox.app', phone: '+237 693 30 40 50', role: 'Serveur', roleKey: 'server', zone: 'Salon VIP', available: true, active: true, avatarInitials: 'BT' },
  { id: 's4', name: 'Sonia Fopa', email: 'sonia@tableox.app', phone: '+237 694 40 50 60', role: 'Serveuse', roleKey: 'server', zone: 'Bar', available: false, active: true, avatarInitials: 'SF' },
  { id: 's5', name: 'Hélène Ngo', email: 'caisse@tableox.app', phone: '+237 695 50 60 70', role: 'Responsable Caisse', roleKey: 'cashier', zone: 'Caisse', available: true, active: true, avatarInitials: 'HN' },
];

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

export const useStore = create<AppState>((set, get) => ({
  socket: null,
  connected: false,
  tenants: [],
  activeTenantId: 'tenant-bistro',
  notifications: [],
  products: [],
  orders: [],
  tables: [],
  servers: DEFAULT_SERVERS,
  categories: DEFAULT_CATEGORIES,
  reservations: [],
  events: [],
  billingSettings: DEFAULT_BILLING_SETTINGS,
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
    if (get().socket) return;

    const socket = io();

    socket.on('connect', () => set({ connected: true }));
    socket.on('disconnect', () => set({ connected: false }));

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
  },

  setUserRole: (role) => set({ userRole: role }),
  setActiveServerId: (activeServerId) => set({ activeServerId }),
  setOrderType: (orderType) => set({ orderType }),
  setTableId: (tableId) => set({ tableId }),

  switchTenant: (tenantId, targetRole) => {
    const { socket, tenants } = get();
    if (socket) {
      socket.emit('switch_tenant', { tenantId });
    }
    const found = tenants.find((t) => t.id === tenantId);
    if (targetRole) {
      set({ userRole: targetRole });
    }
    if (found) {
      get().showToast(`Espace actif : ${found.name}`, 'info');
    }
  },

  createTenant: (payload) => {
    const { socket } = get();
    if (socket) {
      socket.emit('create_tenant', payload);
    }
  },

  updateTenant: (tenantId, patch) => {
    const { socket } = get();
    if (socket) {
      socket.emit('update_tenant', { tenantId, patch });
      get().showToast('Établissement mis à jour', 'success');
    }
  },

  deleteTenant: (tenantId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('delete_tenant', { tenantId });
      get().showToast('Établissement supprimé', 'warning');
    }
  },

  resendNotification: (notificationId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('resend_notification', { notificationId });
      get().showToast('Notification renvoyée (simulation)', 'success');
    }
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
    const { cart, socket, orderType, tableId, billingSettings } = get();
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

    const tempId = `${billingSettings.invoicePrefix}-${billingSettings.nextInvoiceNumber}`;

    if (socket) {
      socket.emit('new_order', payload);
    }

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
  },

  createReservation: (payload) => {
    const { socket } = get();
    if (socket) socket.emit('create_reservation', payload);
  },

  checkinReservation: (code) => {
    set({ checkinError: null });
    const { socket } = get();
    if (socket) socket.emit('checkin_reservation', { code });
  },

  clearCheckinError: () => set({ checkinError: null }),
  clearActiveReservation: () => set({ activeReservation: null }),

  updateReservationStatus: (id, status) => {
    const { socket } = get();
    if (socket) socket.emit('update_reservation_status', { id, status });
  },

  confirmClientPayment: ({ orderId, provider, phone, reference }) => {
    const { socket } = get();
    if (socket) socket.emit('confirm_client_payment', { orderId, provider, phone, reference });
  },

  validateCashierPayment: (orderId, cashierName) => {
    const { socket } = get();
    if (socket) socket.emit('validate_cashier_payment', { orderId, cashierName });
  },

  markReceiptPrinted: (orderId, by) => {
    const { socket } = get();
    if (socket) socket.emit('mark_receipt_printed', { orderId, by });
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
    const { socket } = get();
    if (socket) {
      socket.emit('update_order_status', { orderId, status, serverId });
    }
    if (status === 'finished') {
      get().showToast('Commande prête et attribuée automatiquement', 'success');
    } else if (status === 'served') {
      get().showToast('Commande marquée comme servie', 'info');
    }
  },

  assignOrderServer: (orderId, serverId) => {
    const { socket } = get();
    if (socket) socket.emit('assign_order_server', { orderId, serverId });
  },

  toggleServerAvailability: (serverId) => {
    const { socket } = get();
    if (socket) socket.emit('toggle_server_availability', { serverId });
  },

  addUser: (user) => {
    const { socket } = get();
    if (socket) socket.emit('add_user', user);
    get().showToast(`Utilisateur « ${user.name} » ajouté`, 'success');
  },

  updateUser: (user) => {
    const { socket } = get();
    if (socket) socket.emit('update_user', user);
    get().showToast(`Profil « ${user.name} » mis à jour`, 'success');
  },

  deleteUser: (userId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_user', userId);
    get().showToast('Utilisateur supprimé', 'warning');
  },

  updateTableStatus: (tableId, status) => {
    const { socket } = get();
    if (socket) socket.emit('update_table_status', { tableId, status });
  },

  addTable: (table) => {
    const { socket } = get();
    if (socket) socket.emit('add_table', table);
    get().showToast(`Table ${table.id} ajoutée`, 'success');
  },

  updateTable: (table) => {
    const { socket } = get();
    if (socket) socket.emit('update_table', table);
    get().showToast(`Table ${table.id} mise à jour`, 'success');
  },

  deleteTable: (tableId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_table', tableId);
    get().showToast(`Table ${tableId} supprimée`, 'warning');
  },

  addCategory: (cat) => {
    const { socket } = get();
    if (socket) socket.emit('add_category', cat);
    get().showToast(`Service « ${cat.label} » ajouté`, 'success');
  },

  updateCategory: (cat) => {
    const { socket } = get();
    if (socket) socket.emit('update_category', cat);
    get().showToast(`Service « ${cat.label} » mis à jour`, 'success');
  },

  deleteCategory: (catId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_category', catId);
    get().showToast('Service supprimé', 'warning');
  },

  updateBillingSettings: (settings) => {
    set({ billingSettings: settings });
    const { socket } = get();
    if (socket) socket.emit('update_billing_settings', settings);
    get().showToast('Paramètres de facturation enregistrés', 'success');
  },

  addProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('add_product', product);
    get().showToast(`« ${product.name} » ajouté au menu`, 'success');
  },

  updateProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('update_product', product);
    get().showToast(`« ${product.name} » mis à jour`, 'success');
  },

  deleteProduct: (productId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_product', productId);
    get().showToast('Produit retiré du menu', 'warning');
  },
}));
