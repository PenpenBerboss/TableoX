import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

export type ProductOption = {
  name: string;
  price: number;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  options?: ProductOption[];
};

export type OrderItem = {
  productId: string;
  quantity: number;
  price: number;
  name: string;
  selectedOptions?: ProductOption[];
};

export type OrderType = 'dine_in' | 'takeaway';

export type Order = {
  id: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'preparing' | 'ready' | 'delivered';
  paymentMethod: 'cash' | 'card' | 'mobile';
  paymentStatus: 'paid' | 'unpaid';
  orderType: OrderType;
  createdAt: string;
};

interface AppState {
  socket: Socket | null;
  products: Product[];
  orders: Order[];
  cart: OrderItem[];
  userRole: 'admin' | 'cashier' | 'kitchen' | null;
  orderType: OrderType;
  receiptOrder: Order | null;
  connectSocket: () => void;
  addToCart: (product: Product, selectedOptions?: ProductOption[]) => void;
  decreaseQuantity: (cartItemIndex: number) => void;
  removeFromCart: (cartItemIndex: number) => void;
  clearCart: () => void;
  setOrderType: (type: OrderType) => void;
  submitOrder: (paymentMethod: Order['paymentMethod']) => void;
  closeReceipt: () => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  setUserRole: (role: AppState['userRole']) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  socket: null,
  products: [],
  orders: [],
  cart: [],
  userRole: null,
  orderType: 'dine_in',
  receiptOrder: null,

  connectSocket: () => {
    if (get().socket) return;
    
    const socket = io();
    
    socket.on('init', ({ orders, products }) => {
      set({ orders, products });
    });

    socket.on('order_added', (order) => {
      set((state) => ({ orders: [...state.orders, order] }));
    });

    socket.on('order_updated', (updatedOrder) => {
      set((state) => ({
        orders: state.orders.map(o => o.id === updatedOrder.id ? updatedOrder : o)
      }));
    });

    socket.on('products_updated', (products) => {
      set({ products });
    });

    set({ socket });
  },

  addToCart: (product, selectedOptions = []) => {
    set((state) => {
      // Check if exact same product with same options exists
      const existingIndex = state.cart.findIndex(item => {
        if (item.productId !== product.id) return false;
        const itemOpts = item.selectedOptions || [];
        if (itemOpts.length !== selectedOptions.length) return false;
        return selectedOptions.every(opt => itemOpts.some(io => io.name === opt.name));
      });

      if (existingIndex >= 0) {
        const newCart = [...state.cart];
        newCart[existingIndex].quantity += 1;
        return { cart: newCart };
      }

      const optionsPrice = selectedOptions.reduce((sum, opt) => sum + opt.price, 0);
      return {
        cart: [...state.cart, { 
          productId: product.id, 
          name: product.name, 
          price: product.price + optionsPrice, 
          quantity: 1,
          selectedOptions 
        }]
      };
    });
  },

  decreaseQuantity: (cartItemIndex) => {
    set((state) => {
      const item = state.cart[cartItemIndex];
      if (item && item.quantity > 1) {
        const newCart = [...state.cart];
        newCart[cartItemIndex].quantity -= 1;
        return { cart: newCart };
      } else {
        return {
          cart: state.cart.filter((_, index) => index !== cartItemIndex)
        };
      }
    });
  },

  removeFromCart: (cartItemIndex) => {
    set((state) => ({
      cart: state.cart.filter((_, index) => index !== cartItemIndex)
    }));
  },

  clearCart: () => set({ cart: [] }),

  setOrderType: (type) => set({ orderType: type }),

  submitOrder: (paymentMethod) => {
    const { cart, socket, orderType } = get();
    if (!socket || cart.length === 0) return;

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    
    const newOrderPayload = {
      items: cart,
      total,
      paymentMethod,
      paymentStatus: 'paid', // Assume paid immediately for POS
      orderType
    };

    socket.emit('new_order', newOrderPayload);

    // Create a local copy for the receipt
    const receipt: Order = {
      id: 'PENDING...', // Will be updated by server, but we show local receipt immediately
      ...newOrderPayload,
      status: 'pending',
      paymentStatus: 'paid',
      createdAt: new Date().toISOString()
    };

    set({ receiptOrder: receipt });
    get().clearCart();
  },

  closeReceipt: () => set({ receiptOrder: null }),

  updateOrderStatus: (orderId, status) => {
    const { socket } = get();
    if (socket) {
      socket.emit('update_order_status', { orderId, status });
    }
  },

  setUserRole: (role) => set({ userRole: role }),

  addProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('add_product', product);
  },

  updateProduct: (product) => {
    const { socket } = get();
    if (socket) socket.emit('update_product', product);
  },

  deleteProduct: (productId) => {
    const { socket } = get();
    if (socket) socket.emit('delete_product', productId);
  }
}));
