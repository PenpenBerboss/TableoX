'use client';

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useStore, Product } from '@/store/useStore';
import { formatFCFA, getCategoryLabel, ORDER_STATUS_META } from '@/lib/format';
import DishImage from '@/components/DishImage';

const LOCAL_IMAGE_CHOICES = [
  { label: 'Poulet Braisé Royal', path: '/images/item_poulet_braise.jpg' },
  { label: 'Poisson Braisé Bar', path: '/images/item_poisson_braise.jpg' },
  { label: 'Brochettes Soya', path: '/images/item_soya_brochettes.jpg' },
  { label: 'Double Smash Burger', path: '/images/item_burger_smash.jpg' },
  { label: 'Burger & Aloco', path: '/images/dish_mboa_burger_1798203857726.jpg' },
  { label: 'Wrap Suya', path: '/images/item_wrap_suya.jpg' },
  { label: 'Alloco Doré', path: '/images/item_alloco_dore.jpg' },
  { label: 'Foléré Glacé (Bissap)', path: '/images/item_bissap_glace.jpg' },
  { label: 'Gingembre Passion', path: '/images/item_gingembre_passion.jpg' },
  { label: 'Brownie Cacao', path: '/images/item_brownie_cacao.jpg' },
  { label: 'Milkshake Vanille', path: '/images/item_milkshake_vanille.jpg' },
];

export default function Dashboard() {
  const {
    orders,
    products,
    servers,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleServerAvailability,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'stats' | 'orders' | 'menu' | 'team'>('stats');
  const [menuSearch, setMenuSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'grillades',
    price: '',
    stock: '',
    image: LOCAL_IMAGE_CHOICES[0].path,
  });

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const totalItemsSold = useMemo(
    () => orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0),
    [orders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock),
    [products]
  );

  const chartData = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.category] = 0;
    });
    orders.forEach((o) => {
      o.items.forEach((item) => {
        const p = products.find((prod) => prod.id === item.productId);
        if (p) map[p.category] = (map[p.category] || 0) + item.quantity;
      });
    });
    return Object.entries(map).map(([cat, ventes]) => ({
      name: getCategoryLabel(cat),
      ventes,
    }));
  }, [orders, products]);

  const topProducts = useMemo(() => {
    return products
      .map((p) => ({
        ...p,
        sales: orders.reduce(
          (sum, o) =>
            sum +
            o.items
              .filter((i) => i.productId === p.id)
              .reduce((a, i) => a + i.quantity, 0),
          0
        ),
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
  }, [orders, products]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        getCategoryLabel(p.category).toLowerCase().includes(q)
    );
  }, [products, menuSearch]);

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description || '',
        category: product.category,
        price: product.price.toString(),
        stock: product.stock.toString(),
        image: product.image || LOCAL_IMAGE_CHOICES[0].path,
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        category: 'grillades',
        price: '',
        stock: '25',
        image: LOCAL_IMAGE_CHOICES[0].path,
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      category: formData.category,
      price: Math.max(0, parseInt(formData.price, 10) || 0),
      stock: Math.max(0, parseInt(formData.stock, 10) || 0),
      image: formData.image || LOCAL_IMAGE_CHOICES[0].path,
    };
    if (editingProduct) {
      updateProduct({ ...editingProduct, ...payload });
    } else {
      addProduct(payload);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F7F8F7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Sub Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EBF0ED] rounded-xl">
            {[
              { id: 'stats', label: 'Statistiques', icon: 'fa-solid fa-chart-column' },
              { id: 'orders', label: 'Commandes', icon: 'fa-solid fa-receipt' },
              { id: 'menu', label: 'Menu & Stocks', icon: 'fa-solid fa-utensils' },
              { id: 'team', label: 'Équipe', icon: 'fa-solid fa-users' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white text-[#007A5E] shadow-xs'
                    : 'text-[#4A5750] hover:text-[#142019]'
                }`}
              >
                <i className={t.icon} aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'menu' && (
            <button
              type="button"
              onClick={() => openModal()}
              className="px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Nouveau produit
            </button>
          )}
        </div>

        {/* STATS TAB */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Chiffre d'affaires", value: formatFCFA(totalRevenue), icon: 'fa-solid fa-coins', tone: 'bg-[#EBF5F2] text-[#007A5E]' },
                { label: 'Commandes totales', value: orders.length, icon: 'fa-solid fa-bag-shopping', tone: 'bg-[#142019] text-[#FCD116]' },
                { label: 'Articles vendus', value: totalItemsSold, icon: 'fa-solid fa-arrow-trend-up', tone: 'bg-[#FEF8DC] text-[#805F00]' },
                { label: 'Alertes stock faible', value: lowStockProducts.length, icon: 'fa-solid fa-triangle-exclamation', tone: 'bg-[#FCEEEF] text-[#CE1126]' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E4E9E6] rounded-2xl p-5 flex items-center gap-4">
                  <span className={`w-12 h-12 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                    <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#5A6860] truncate">{kpi.label}</p>
                    <p className="text-xl sm:text-2xl font-black text-[#142019] tabular-nums truncate">
                      {kpi.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E4E9E6] rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-black text-[#142019] mb-5">Ventes par catégorie</h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF1EF" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#5A6860' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#5A6860' }} />
                      <Tooltip
                        cursor={{ fill: '#F7F8F7' }}
                        contentStyle={{ borderRadius: '12px', border: '1px solid #E4E9E6', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
                      />
                      <Bar dataKey="ventes" fill="#007A5E" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-[#E4E9E6] rounded-2xl p-5">
                  <h3 className="text-base font-black text-[#142019] mb-4">Top 5 des plats</h3>
                  <div className="space-y-3">
                    {topProducts.map((p, idx) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-[#EBF5F2] text-[#007A5E] text-xs font-black flex items-center justify-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E4E9E6] shrink-0">
                          <DishImage src={p.image} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-[#142019] truncate">{p.name}</p>
                          <p className="text-xs text-[#5A6860] tabular-nums">{p.sales} vendus</p>
                        </div>
                        <span className="text-xs font-black text-[#007A5E] tabular-nums whitespace-nowrap">
                          {formatFCFA(p.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#E4E9E6] rounded-2xl p-5">
                  <h3 className="text-base font-black text-[#142019] mb-4">Alertes stock faible</h3>
                  {lowStockProducts.length === 0 ? (
                    <p className="text-sm text-[#5A6860] text-center py-4">Tous les stocks sont confortables.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FCEEEF] border border-[#F0C1C7]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#142019] truncate">{p.name}</p>
                            <p className="text-xs text-[#A50D1E] font-bold tabular-nums">{p.stock} restants</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateProduct({ ...p, stock: p.stock + 15 })}
                            className="px-3 py-1.5 rounded-lg bg-[#007A5E] hover:bg-[#00614B] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            +15 stock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-[#E4E9E6] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F8F7] text-[#5A6860] text-xs border-b border-[#E4E9E6]">
                    <th className="py-3.5 px-5 font-bold">ID</th>
                    <th className="py-3.5 px-4 font-bold">Table / Client</th>
                    <th className="py-3.5 px-4 font-bold">Serveur</th>
                    <th className="py-3.5 px-4 font-bold">Statut</th>
                    <th className="py-3.5 px-5 font-bold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EF]">
                  {orders.map((ord) => {
                    const st = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                    return (
                      <tr key={ord.id} className="hover:bg-[#FAFBFB]">
                        <td className="py-3.5 px-5 font-black text-[#142019] tabular-nums">#{ord.id}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#007A5E]">{ord.tableId}</span>
                          <span className="text-[#5A6860]"> · {ord.customerName}</span>
                        </td>
                        <td className="py-3.5 px-4 text-[#4A5750]">{ord.assignedServerName || 'En attente'}</td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${st.className}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right font-black text-[#142019] tabular-nums whitespace-nowrap">
                          {formatFCFA(ord.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU & STOCK CRUD TAB */}
        {activeTab === 'menu' && (
          <div className="bg-white border border-[#E4E9E6] rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E4E9E6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-base font-black text-[#142019]">Catalogue ({filteredMenu.length} produits)</h3>
              <div className="relative w-full sm:w-64">
                <i className="fa-solid fa-magnifying-glass text-xs text-[#9BA8A0] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Filtrer les produits..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F8F7] text-[#5A6860] text-xs border-b border-[#E4E9E6]">
                    <th className="py-3.5 px-5 font-bold">Produit</th>
                    <th className="py-3.5 px-4 font-bold">Catégorie</th>
                    <th className="py-3.5 px-4 font-bold text-right">Prix</th>
                    <th className="py-3.5 px-4 font-bold text-right">Stock</th>
                    <th className="py-3.5 px-5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EF]">
                  {filteredMenu.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FAFBFB]">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E4E9E6] shrink-0">
                            <DishImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
                          </div>
                          <span className="font-bold text-[#142019]">{product.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4A5750]">{getCategoryLabel(product.category)}</td>
                      <td className="py-3 px-4 text-right font-black text-[#142019] tabular-nums whitespace-nowrap">
                        {formatFCFA(product.price)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-black tabular-nums ${
                            product.stock <= 10 ? 'bg-[#FCEEEF] text-[#A50D1E]' : 'bg-[#EBF5F2] text-[#00614B]'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openModal(product)}
                            className="w-8 h-8 rounded-lg text-[#007A5E] hover:bg-[#EBF5F2] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Modifier"
                          >
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id)}
                            className="w-8 h-8 rounded-lg text-[#CE1126] hover:bg-[#FCEEEF] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Supprimer"
                          >
                            <i className="fa-regular fa-trash-can" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TEAM TAB */}
        {activeTab === 'team' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {servers.map((srv) => {
              const servedCount = orders.filter(
                (o) => o.assignedServerId === srv.id && o.status === 'served'
              ).length;
              const pendingCount = orders.filter(
                (o) => o.assignedServerId === srv.id && o.status === 'finished'
              ).length;

              return (
                <div key={srv.id} className="bg-white border border-[#E4E9E6] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-12 h-12 rounded-full text-sm font-black flex items-center justify-center shrink-0 ${
                        srv.available ? 'bg-[#007A5E] text-white' : 'bg-[#CBD4CE] text-[#3F4D45]'
                      }`}
                    >
                      {srv.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-black text-[#142019] truncate">{srv.name}</h4>
                      <p className="text-xs text-[#5A6860] truncate">{srv.role} · {srv.zone}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center bg-[#F7F8F7] rounded-xl p-3">
                    <div>
                      <p className="text-lg font-black text-[#CE1126] tabular-nums">{pendingCount}</p>
                      <p className="text-[11px] text-[#5A6860]">À servir</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-[#007A5E] tabular-nums">{servedCount}</p>
                      <p className="text-[11px] text-[#5A6860]">Servies</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleServerAvailability(srv.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                      srv.available
                        ? 'bg-[#EBF5F2] text-[#00614B] hover:bg-[#FCEEEF] hover:text-[#A50D1E]'
                        : 'bg-[#FCEEEF] text-[#A50D1E] hover:bg-[#EBF5F2] hover:text-[#00614B]'
                    }`}
                  >
                    {srv.available ? 'Disponible (passer Occupé)' : 'Occupé (passer Disponible)'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#142019]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#E4E9E6]">
            <div className="px-6 py-4 border-b border-[#E4E9E6] flex items-center justify-between">
              <h3 className="text-lg font-black text-[#142019]">
                {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#F2F4F2] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#142019] mb-1">Nom du produit</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#142019] mb-1">Description courte</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#142019] mb-1">Catégorie</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E] bg-white"
                  >
                    <option value="grillades">Grillades</option>
                    <option value="burger">Burgers</option>
                    <option value="wrap">Wraps & Tacos</option>
                    <option value="side">Accompagnements</option>
                    <option value="drink">Boissons</option>
                    <option value="dessert">Desserts</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#142019] mb-1">Prix (FCFA)</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#142019] mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#142019] mb-1">Visuel local</label>
                  <select
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E] bg-white"
                  >
                    {LOCAL_IMAGE_CHOICES.map((ch) => (
                      <option key={ch.path} value={ch.path}>
                        {ch.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-[#D4DCD7] text-[#142019] text-sm font-bold hover:bg-[#F2F4F2] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white text-sm font-bold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
