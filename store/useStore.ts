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

export type ServerStaff = {
  id: string;
  name: string;
  role: string;
  zone: string;
  available: boolean;
  avatarInitials: string;
};

export type RestaurantTable = {
  id: string;
  label: string;
  zone: string;
  seats: number;
  status: 'vacant' | 'reserved' | 'occupied' | 'merged';
};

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
  paymentStatus: 'paid' | 'unpaid';
  orderType: OrderType;
  createdAt: string;
  finishedAt?: string;
  servedAt?: string;
};

export type AppView = 'landing' | 'server' | 'kitchen' | 'client' | 'admin';

export const DEFAULT_BILLING_SETTINGS: BillingSettings = {
  institutionName: 'Tabléo Bistro',
  legalName: 'Tabléo Hospitality SARL',
  tagline: 'Restauration, café & accueil sur mesure',
  address: '12 Avenue des Arts, Centre-Ville',
  phone: '+237 6 90 00 00 00',
  email: 'facturation@tableo.app',
  website: 'https://tableo.app',
  taxId: 'M012600045892A',
  currency: 'FCFA',
  vatEnabled: true,
  vatRate: 19.25,
  vatIncluded: true,
  serviceChargeRate: 0,
  defaultDiscountRate: 0,
  invoicePrefix: 'TB',
  nextInvoiceNumber: 2050,
  receiptFooter: 'Merci pour votre visite ! Scannez le QR code pour retrouver votre reçu.',
  showQrOnReceipt: true,
  qrMode: 'invoice',
  qrBaseUrl: 'https://tableo.app',
  acceptedPayments: {
    mobile: true,
    cash: true,
    card: true,
  },
};

interface AppState {
  socket: Socket | null;
  connected: boolean;
  products: Product[];
  orders: Order[];
  tables: RestaurantTable[];
  servers: ServerStaff[];
  billingSettings: BillingSettings;
  cart: OrderItem[];
  // Confidentialité client : seuls les IDs créés depuis CETTE tablette
  clientSessionOrderIds: string[];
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

  addToCart: (product: Product, selectedOptions?: ProductOption[], guestNumber?: number) => void;
  decreaseQuantity: (cartItemIndex: number) => void;
  removeFromCart: (cartItemIndex: number) => void;
  clearCart: () => void;

  submitOrder: (params: {
    paymentMethod: Order['paymentMethod'];
    guestCount: number;
    customerName?: string;
    customerPhone?: string;
    remarks?: string;
    zone?: string;
  }) => Order | null;

  closeReceipt: () => void;
  dismissToast: () => void;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;

  updateOrderStatus: (orderId: string, status: OrderStatus, serverId?: string) => void;
  assignOrderServer: (orderId: string, serverId: string) => void;
  toggleServerAvailability: (serverId: string) => void;
  updateTableStatus: (tableId: string, status: RestaurantTable['status']) => void;
  updateBillingSettings: (settings: BillingSettings) => void;

  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
}

const DEFAULT_SERVERS: ServerStaff[] = [
  { id: 's1', name: 'Éric Mballa', role: 'Serveur Senior', zone: 'Salle principale', available: true, avatarInitials: 'EM' },
  { id: 's2', name: 'Clarisse Ngono', role: 'Serveuse', zone: 'Terrasse', available: true, avatarInitials: 'CN' },
  { id: 's3', name: 'Boris Tchamba', role: 'Serveur', zone: 'Salon VIP', available: true, avatarInitials: 'BT' },
  { id: 's4', name: 'Sonia Fopa', role: 'Serveuse', zone: 'Bar', available: true, avatarInitials: 'SF' },
];

export const useStore = create<AppState>((set, get) => ({
  socket: null,
  connected: false,
  products: [],
  orders: [],
  tables: [],
  servers: DEFAULT_SERVERS,
  billingSettings: DEFAULT_BILLING_SETTINGS,
  cart: [],
  clientSessionOrderIds: [],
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

    socket.on('init', ({ orders, products, tables, servers, billingSettings }) => {
      set({
        orders: orders || [],
        products: products || [],
        tables: tables || [],
        servers: servers && servers.length > 0 ? servers : DEFAULT_SERVERS,
        billingSettings: billingSettings || DEFAULT_BILLING_SETTINGS,
      });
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
      }));
    });

    socket.on('products_updated', (products: Product[]) => set({ products }));
    socket.on('tables_updated', (tables: RestaurantTable[]) => set({ tables }));
    socket.on('servers_updated', (servers: ServerStaff[]) => set({ servers }));
    socket.on('billing_updated', (billingSettings: BillingSettings) => set({ billingSettings }));

    set({ socket });
  },

  setUserRole: (role) => set({ userRole: role }),
  setActiveServerId: (activeServerId) => set({ activeServerId }),
  setOrderType: (orderType) => set({ orderType }),
  setTableId: (tableId) => set({ tableId }),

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

  submitOrder: ({ paymentMethod, guestCount, customerName, customerPhone, remarks, zone }) => {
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
    });

    const payload = {
      items: cart,
      subtotal,
      discount,
      serviceCharge,
      tax,
      total,
      paymentMethod,
      paymentStatus: 'paid' as const,
      orderType,
      tableId: effectiveTable,
      zone: zone || (orderType === 'dine_in' ? 'Salle principale' : 'Comptoir'),
      guestCount,
      customerName: customerName?.trim() || `Table ${effectiveTable}`,
      customerPhone: customerPhone?.trim() || '',
      remarks: remarks?.trim() || '',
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
    get().showToast(`Commande envoyée pour ${effectiveTable}`, 'success');
    return receipt;
  },

  closeReceipt: () => set({ receiptOrder: null }),

  showToast: (message, tone = 'info') => {
    set({ lastToast: { message, tone } });
    setTimeout(() => {
      const current = get().lastToast;
      if (current && current.message === message) {
        set({ lastToast: null });
      }
    }, 3500);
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

  updateTableStatus: (tableId, status) => {
    const { socket } = get();
    if (socket) socket.emit('update_table_status', { tableId, status });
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
