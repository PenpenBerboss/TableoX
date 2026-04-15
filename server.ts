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

app.prepare().then(() => {
  const server = express();
  const httpServer = createServer(server);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
    },
  });

    // Mock Data
  const servers = ['s1', 's2', 's3'];
  let ingredients: any[] = [
    { id: 'i1', name: 'Pain Burger', stock: 150, unit: 'pcs' },
    { id: 'i2', name: 'Steak Haché', stock: 200, unit: 'pcs' },
    { id: 'i3', name: 'Tranche Fromage', stock: 300, unit: 'pcs' },
    { id: 'i4', name: 'Salade', stock: 50, unit: 'kg' },
    { id: 'i5', name: 'Tomate', stock: 40, unit: 'kg' },
    { id: 'i6', name: 'Oignon', stock: 30, unit: 'kg' },
    { id: 'i7', name: 'Pomme de terre', stock: 500, unit: 'kg' },
    { id: 'i8', name: 'Sauce Burger', stock: 20, unit: 'L' },
    { id: 'i9', name: 'Poulet Pané', stock: 100, unit: 'pcs' },
    { id: 'i10', name: 'Pain Wrap', stock: 100, unit: 'pcs' },
  ];

  let products: any[] = [
    { id: '1', name: 'Classic Burger', category: 'burger', price: 8.5, stock: 50, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i1', qty: 1 }, { id: 'i2', qty: 1 }, { id: 'i4', qty: 0.05 }, { id: 'i5', qty: 0.05 }, { id: 'i8', qty: 0.02 }], options: [{ name: 'Extra Fromage', price: 1.0 }, { name: 'Bacon', price: 1.5 }] },
    { id: '2', name: 'Cheese Burger', category: 'burger', price: 9.5, stock: 40, image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i1', qty: 1 }, { id: 'i2', qty: 1 }, { id: 'i3', qty: 2 }, { id: 'i8', qty: 0.02 }], options: [{ name: 'Extra Fromage', price: 1.0 }, { name: 'Bacon', price: 1.5 }] },
    { id: '3', name: 'Veggie Burger', category: 'burger', price: 8.0, stock: 30, image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i1', qty: 1 }, { id: 'i4', qty: 0.1 }, { id: 'i5', qty: 0.1 }, { id: 'i6', qty: 0.05 }], options: [{ name: 'Extra Fromage', price: 1.0 }] },
    { id: '4', name: 'Double Cheese', category: 'burger', price: 12.0, stock: 25, image: 'https://images.unsplash.com/photo-1603064752734-4c48eff53d05?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i1', qty: 1 }, { id: 'i2', qty: 2 }, { id: 'i3', qty: 3 }, { id: 'i8', qty: 0.03 }], options: [{ name: 'Bacon', price: 1.5 }] },
    { id: '5', name: 'Chicken Burger', category: 'burger', price: 9.0, stock: 45, image: 'https://images.unsplash.com/photo-1615719413546-198b25453f85?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i1', qty: 1 }, { id: 'i9', qty: 1 }, { id: 'i4', qty: 0.05 }], options: [{ name: 'Extra Fromage', price: 1.0 }, { name: 'Bacon', price: 1.5 }] },
    { id: '6', name: 'Bacon Burger', category: 'burger', price: 10.5, stock: 35, image: 'https://images.unsplash.com/photo-1594212691516-069e832e9dc3?auto=format&fit=crop&w=300&q=80', options: [{ name: 'Extra Fromage', price: 1.0 }, { name: 'Double Bacon', price: 2.0 }] },
    { id: '7', name: 'Fish Burger', category: 'burger', price: 8.5, stock: 20, image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=300&q=80', options: [{ name: 'Extra Fromage', price: 1.0 }] },
    { id: '8', name: 'Spicy Burger', category: 'burger', price: 9.5, stock: 30, image: 'https://images.unsplash.com/photo-1582196016295-f8c8bd4b3a99?auto=format&fit=crop&w=300&q=80', options: [{ name: 'Extra Fromage', price: 1.0 }, { name: 'Jalapenos', price: 0.5 }] },
    { id: '9', name: 'Chicken Wrap', category: 'wrap', price: 7.5, stock: 40, image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i10', qty: 1 }, { id: 'i9', qty: 1 }, { id: 'i4', qty: 0.05 }] },
    { id: '10', name: 'Beef Wrap', category: 'wrap', price: 8.0, stock: 35, image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=300&q=80' },
    { id: '11', name: 'Veggie Wrap', category: 'wrap', price: 7.0, stock: 25, image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=300&q=80' },
    { id: '12', name: 'Fries (S)', category: 'side', price: 2.5, stock: 100, image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i7', qty: 0.15 }], options: [{ name: 'Sauce Cheddar', price: 1.0 }] },
    { id: '13', name: 'Fries (M)', category: 'side', price: 3.5, stock: 100, image: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i7', qty: 0.25 }], options: [{ name: 'Sauce Cheddar', price: 1.0 }] },
    { id: '14', name: 'Fries (L)', category: 'side', price: 4.5, stock: 100, image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=300&q=80', recipe: [{ id: 'i7', qty: 0.40 }], options: [{ name: 'Sauce Cheddar', price: 1.0 }] },
    { id: '15', name: 'Onion Rings', category: 'side', price: 4.5, stock: 60, image: 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=300&q=80' },
    { id: '16', name: 'Nuggets (6)', category: 'side', price: 5.0, stock: 80, image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=300&q=80' },
    { id: '17', name: 'Cola', category: 'drink', price: 2.5, stock: 200, image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=300&q=80', options: [{ name: 'Glaçons', price: 0 }] },
    { id: '18', name: 'Water', category: 'drink', price: 1.5, stock: 300, image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=300&q=80' },
    { id: '19', name: 'Ice Tea', category: 'drink', price: 2.5, stock: 150, image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=300&q=80', options: [{ name: 'Glaçons', price: 0 }] },
    { id: '20', name: 'Orange Juice', category: 'drink', price: 3.0, stock: 100, image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=300&q=80' },
    { id: '21', name: 'Milkshake Vanille', category: 'dessert', price: 4.5, stock: 40, image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=300&q=80' },
    { id: '22', name: 'Milkshake Chocolat', category: 'dessert', price: 4.5, stock: 40, image: 'https://images.unsplash.com/photo-1553177595-4de2bb0842b9?auto=format&fit=crop&w=300&q=80' },
    { id: '23', name: 'Brownie', category: 'dessert', price: 3.5, stock: 30, image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=300&q=80' },
    { id: '24', name: 'Cookie', category: 'dessert', price: 2.0, stock: 50, image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=300&q=80' }
  ];

  let clients: any[] = [
    { id: 'c1', name: 'Jean Dupont', phone: '0601020304', points: 150 },
    { id: 'c2', name: 'Marie Martin', phone: '0611223344', points: 320 },
    { id: 'c3', name: 'Paul Leroy', phone: '0699887766', points: 45 }
  ];

  let orders: any[] = Array.from({ length: 12 }).map((_, i) => {
    const isRecent = i < 4;
    const status = isRecent ? (i % 2 === 0 ? 'pending' : 'preparing') : (i % 3 === 0 ? 'ready' : 'delivered');
    return {
      id: `mock${i+1}`,
      items: [
        { productId: products[i % products.length].id, name: products[i % products.length].name, price: products[i % products.length].price, quantity: (i % 3) + 1 },
        { productId: products[(i + 5) % products.length].id, name: products[(i + 5) % products.length].name, price: products[(i + 5) % products.length].price, quantity: 1 }
      ],
      total: products[i % products.length].price * ((i % 3) + 1) + products[(i + 5) % products.length].price,
      status,
      paymentMethod: i % 2 === 0 ? 'card' : 'cash',
      paymentStatus: 'paid',
      orderType: i % 2 === 0 ? 'dine_in' : 'takeaway',
      createdAt: new Date(Date.now() - 1000 * 60 * (i * 15 + 5)).toISOString()
    };
  });

  // Socket.io logic
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Send initial state
    socket.emit('init', { orders, products });

    // Handle new order
    socket.on('new_order', (order) => {
      const newOrder = {
        ...order,
        id: Math.random().toString(36).substring(2, 9),
        status: 'pending',
        assignedServerId: servers[Math.floor(Math.random() * servers.length)],
        createdAt: new Date().toISOString(),
      };
      
      // Update stock (simple + advanced)
      newOrder.items.forEach((item: any) => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          // Simple stock deduction
          product.stock -= item.quantity;
          
          // Advanced stock deduction (ingredients)
          if (product.recipe) {
            product.recipe.forEach((ingredientReq: any) => {
              const ingredient = ingredients.find(i => i.id === ingredientReq.id);
              if (ingredient) {
                ingredient.stock -= (ingredientReq.qty * item.quantity);
              }
            });
          }
        }
      });

      orders.push(newOrder);
      io.emit('order_added', newOrder);
      io.emit('products_updated', products);
      // We could also emit 'ingredients_updated' if we had an admin view for it
    });

    // Handle order status update
    socket.on('update_order_status', ({ orderId, status }) => {
      const order = orders.find(o => o.id === orderId);
      if (order) {
        order.status = status;
        
        // If order is finished, assign a random server if not already assigned
        if (status === 'finished' && !order.assignedServerId) {
          order.assignedServerId = servers[Math.floor(Math.random() * servers.length)];
        }
        
        io.emit('order_updated', order);
      }
    });

    // Product CRUD
    socket.on('add_product', (product) => {
      const newProduct = { ...product, id: Math.random().toString(36).substring(2, 9) };
      products.push(newProduct);
      io.emit('products_updated', products);
    });

    socket.on('update_product', (updatedProduct) => {
      const index = products.findIndex(p => p.id === updatedProduct.id);
      if (index !== -1) {
        products[index] = updatedProduct;
        io.emit('products_updated', products);
      }
    });

    socket.on('delete_product', (productId) => {
      products = products.filter(p => p.id !== productId);
      io.emit('products_updated', products);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  // Next.js handler
  server.all(/.*/, (req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
