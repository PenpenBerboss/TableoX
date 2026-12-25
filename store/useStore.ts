import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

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

interface AppState {
  socket: Socket | null;
  connected: boolean;
  products: Product[];
  orders: Order[];
  tables: RestaurantTable[];
  servers: ServerStaff[];
  cart: OrderItem[];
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
    discount?: number;
    zone?: string;
  }) => Order | null;

  closeReceipt: () => void;
  dismissToast: () => void;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;

  updateOrderStatus: (orderId: string, status: OrderStatus, serverId?: string) => void;
  assignOrderServer: (orderId: string, serverId: string) => void;
  toggleServerAvailability: (serverId: string) => void;
  updateTableStatus: (tableId: string, status: RestaurantTable['status']) => void;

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
  cart: [],
  userRole: 'landing',
  activeServerId: 'all',
  tableId: '',
  orderType: 'dine_in',
  receiptOrder: null,
  lastToast: null,

  connectSocket: () => {
    if (get().socket) return;

    const socket = io();

    socket.on('connect', () => {
      set({ connected: true });
    });

    socket.on('disconnect', () => {
      set({ connected: false });
    });

    socket.on('init', ({ orders, products, tables, servers }) => {
      set({
        orders: orders || [],
        products: products || [],
        tables: tables || [],
        servers: servers && servers.length > 0 ? servers : DEFAULT_SERVERS,
      });
    });

    socket.on('order_added', (order: Order) => {
      set((state) => {
        if (state.orders.some((o) => o.id === order.id)) return state;
        return { orders: [order, ...state.orders] };
      });
    });

    socket.on('order_updated', (updatedOrder: Order) => {
      set((state) => ({
        orders: state.orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
      }));
    });

    socket.on('products_updated', (products: Product[]) => {
      set({ products });
    });

    socket.on('tables_updated', (tables: RestaurantTable[]) => {
      set({ tables });
    });

    socket.on('servers_updated', (servers: ServerStaff[]) => {
      set({ servers });
    });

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
            course: product.course || (product.category === 'drink' ? 'Boisson' : product.category === 'dessert' ? 'Dessert' : product.category === 'side' ? 'Entrée' : 'Plat principal'),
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
      return {
        cart: state.cart.filter((_, index) => index !== cartItemIndex),
      };
    });
  },

  removeFromCart: (cartItemIndex) => {
    set((state) => ({
      cart: state.cart.filter((_, index) => index !== cartItemIndex),
    }));
  },

  clearCart: () => set({ cart: [] }),

  submitOrder: ({ paymentMethod, guestCount, customerName, customerPhone, remarks, discount = 0, zone }) => {
    const { cart, socket, orderType, tableId } = get();
    if (cart.length === 0) return null;

    const effectiveTable = orderType === 'dine_in' ? (tableId || 'T1') : orderType === 'takeaway' ? 'EMP' : 'LIV';
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.0); // Prix TTC affichés
    const total = Math.max(0, subtotal - discount + tax);

    const payload = {
      items: cart,
      subtotal,
      discount,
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

    if (socket) {
      socket.emit('new_order', payload);
    }

    const receipt: Order = {
      id: `MB-${Math.floor(1000 + Math.random() * 9000)}`,
      ...payload,
      status: 'pending',
      assignedServerId: null,
      assignedServerName: null,
      createdAt: new Date().toISOString(),
    };

    set({ receiptOrder: receipt });
    get().clearCart();
    get().showToast(`Commande envoyée en cuisine pour ${effectiveTable}`, 'success');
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
      get().showToast('Commande prête et attribuée automatiquement au serveur disponible', 'success');
    } else if (status === 'served') {
      get().showToast('Commande marquée comme servie', 'info');
    }
  },

  assignOrderServer: (orderId, serverId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('assign_order_server', { orderId, serverId });
    }
  },

  toggleServerAvailability: (serverId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('toggle_server_availability', { serverId });
    }
  },

  updateTableStatus: (tableId, status) => {
    const { socket } = get();
    if (socket) {
      socket.emit('update_table_status', { tableId, status });
    }
  },

  addProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('add_product', product);
    get().showToast(`Produit « ${product.name} » ajouté au menu`, 'success');
  },

  updateProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('update_product', product);
    get().showToast(`Produit « ${product.name} » mis à jour`, 'success');
  },

  deleteProduct: (productId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_product', productId);
    get().showToast('Produit retiré du menu', 'warning');
  },
}));
