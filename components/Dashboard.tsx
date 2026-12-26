'use client';

import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  useStore,
  Product,
  Order,
  ServerStaff,
  ServiceCategory,
  RestaurantTable,
  UserRoleKey,
  DEFAULT_MENU_BADGES,
} from '@/store/useStore';
import {
  formatMoney,
  getCategoryLabel,
  getPaymentLabel,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  USER_ROLE_META,
} from '@/lib/format';
import DishImage from '@/components/DishImage';
import AdminSettings from '@/components/AdminSettings';
import ReceiptModal from '@/components/ReceiptModal';

const LOCAL_IMAGE_CHOICES = [
  { label: 'Poulet Braisé Royal', path: '/images/item_poulet_braise.jpg' },
  { label: 'Bar Grillé aux Herbes', path: '/images/item_poisson_braise.jpg' },
  { label: 'Brochettes Épicées', path: '/images/item_soya_brochettes.jpg' },
  { label: 'Double Smash Signature', path: '/images/item_burger_smash.jpg' },
  { label: 'Burger & Aloco', path: '/images/dish_mboa_burger_1798203857726.jpg' },
  { label: 'Wrap Bœuf Grillé', path: '/images/item_wrap_suya.jpg' },
  { label: 'Alloco Doré', path: '/images/item_alloco_dore.jpg' },
  { label: 'Infusion Hibiscus', path: '/images/item_bissap_glace.jpg' },
  { label: 'Gingembre Passion', path: '/images/item_gingembre_passion.jpg' },
  { label: 'Brownie Cacao', path: '/images/item_brownie_cacao.jpg' },
  { label: 'Milkshake Vanille', path: '/images/item_milkshake_vanille.jpg' },
  { label: 'Côtes d’Agneau Grillées', path: '/images/item_cotes_agneau.jpg' },
  { label: 'Risotto Safrané Gambas', path: '/images/item_risotto_gambas.jpg' },
  { label: 'Poke Bowl Saumon', path: '/images/item_poke_saumon.jpg' },
  { label: 'Bao Poulet Croustillant', path: '/images/item_bao_poulet.jpg' },
  { label: 'Cocktail Ambré Romarin', path: '/images/item_cocktail_ambre.jpg' },
  { label: 'Panna Cotta Passion', path: '/images/item_panna_cotta.jpg' },
  { label: 'Vin Rouge Grand Cru Bordeaux', path: '/images/item_wine_red_bordeaux.jpg' },
  { label: 'Vin Blanc Chablis & Rosé', path: '/images/item_wine_white_chablis.jpg' },
  { label: 'Champagne Brut Prestige', path: '/images/item_wine_champagne_brut.jpg' },
  { label: 'Whisky Single Malt 18 Ans', path: '/images/item_whisky_single_malt.jpg' },
  { label: 'Whisky Réserve Japonaise', path: '/images/item_whisky_reserve.jpg' },
];

const CATEGORY_ICON_CHOICES = [
  { label: 'Couverts', value: 'fa-solid fa-utensils' },
  { label: 'Grillades', value: 'fa-solid fa-fire-flame-curved' },
  { label: 'Burger', value: 'fa-solid fa-burger' },
  { label: 'Wrap / Pain', value: 'fa-solid fa-bread-slice' },
  { label: 'Bol / Entrée', value: 'fa-solid fa-bowl-food' },
  { label: 'Boisson / Bar', value: 'fa-solid fa-martini-glass-citrus' },
  { label: 'Vin / Verre', value: 'fa-solid fa-wine-glass' },
  { label: 'Cave / Bouteille', value: 'fa-solid fa-wine-bottle' },
  { label: 'Whisky / Spiritueux', value: 'fa-solid fa-whiskey-glass' },
  { label: 'Champagne', value: 'fa-solid fa-champagne-glasses' },
  { label: 'Fromages / Accords', value: 'fa-solid fa-cheese' },
  { label: 'Café / Chaud', value: 'fa-solid fa-mug-hot' },
  { label: 'Dessert', value: 'fa-solid fa-ice-cream' },
  { label: 'Pizza', value: 'fa-solid fa-pizza-slice' },
];

export default function Dashboard() {
  const {
    orders,
    products,
    servers,
    tables,
    categories,
    reservations,
    billingSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    addUser,
    updateUser,
    deleteUser,
    toggleServerAvailability,
    addCategory,
    updateCategory,
    deleteCategory,
    addTable,
    updateTable,
    deleteTable,
  } = useStore();

  const currency = billingSettings.currency || 'FCFA';

  const [activeTab, setActiveTab] = useState<'stats' | 'orders' | 'menu' | 'services' | 'tables' | 'users' | 'billing'>('stats');
  const [menuSearch, setMenuSearch] = useState('');
  const [receiptView, setReceiptView] = useState<Order | null>(null);

  // Product modal state (dual image mode: URL or File Upload or Gallery)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [imageMode, setImageMode] = useState<'upload' | 'url' | 'gallery'>('upload');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'grillades',
    badge: '',
    price: '',
    stock: '',
    image: LOCAL_IMAGE_CHOICES[0].path,
    ticketType: 'KOT' as 'KOT' | 'BOT',
    vintage: '',
    origin: '',
    servingTemp: '',
    format: '',
  });

  const configuredBadges = useMemo(() => {
    const base =
      billingSettings.menuBadges && billingSettings.menuBadges.length > 0
        ? billingSettings.menuBadges
        : DEFAULT_MENU_BADGES;
    if (formData.badge && !base.includes(formData.badge)) {
      return [...base, formData.badge];
    }
    return base;
  }, [billingSettings.menuBadges, formData.badge]);

  // User CRUD modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ServerStaff | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Serveur',
    roleKey: 'server' as UserRoleKey,
    zone: 'Salle principale',
    available: true,
    active: true,
  });

  // Service/Category CRUD modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ServiceCategory | null>(null);
  const [catForm, setCatForm] = useState({
    id: '',
    label: '',
    icon: 'fa-solid fa-utensils',
    ticketType: 'KOT' as 'KOT' | 'BOT',
  });

  // Table CRUD modal state
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [tableForm, setTableForm] = useState({
    id: '',
    label: '',
    zone: 'Salle principale',
    seats: '4',
  });

  const totalRevenue = useMemo(() => orders.reduce((sum, o) => sum + o.total, 0), [orders]);
  const totalItemsSold = useMemo(
    () => orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0),
    [orders]
  );
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock),
    [products]
  );
  const pendingCashierCount = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'awaiting_cashier').length,
    [orders]
  );

  const chartData = useMemo(() => {
    const map: Record<string, number> = {};
    categories.forEach((c) => {
      map[c.id] = 0;
    });
    orders.forEach((o) => {
      o.items.forEach((item) => {
        const p = products.find((prod) => prod.id === item.productId);
        if (p) map[p.category] = (map[p.category] || 0) + item.quantity;
      });
    });
    return Object.entries(map).map(([cat, ventes]) => ({
      name: getCategoryLabel(cat, categories),
      ventes,
    }));
  }, [orders, products, categories]);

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
        getCategoryLabel(p.category, categories).toLowerCase().includes(q)
    );
  }, [products, menuSearch, categories]);

  // Product modal handlers
  const openProductModal = (product?: Product) => {
    setUploadError('');
    if (product) {
      setEditingProduct(product);
      setImageMode(product.image.startsWith('http') ? 'url' : product.image.startsWith('/uploads/') ? 'upload' : 'gallery');
      setFormData({
        name: product.name,
        description: product.description || '',
        category: product.category,
        badge: product.badge || '',
        price: product.price.toString(),
        stock: product.stock.toString(),
        image: product.image || LOCAL_IMAGE_CHOICES[0].path,
        ticketType: product.ticketType || (product.category === 'drink' ? 'BOT' : 'KOT'),
        vintage: product.vintage || '',
        origin: product.origin || '',
        servingTemp: product.servingTemp || '',
        format: product.format || '',
      });
    } else {
      setEditingProduct(null);
      setImageMode('upload');
      setFormData({
        name: '',
        description: '',
        category: categories[0]?.id || 'grillades',
        badge: '',
        price: '',
        stock: '25',
        image: LOCAL_IMAGE_CHOICES[0].path,
        ticketType: categories[0]?.ticketType || 'KOT',
        vintage: '',
        origin: '',
        servingTemp: '',
        format: '',
      });
    }
    setIsModalOpen(true);
  };

  const handleImageFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Veuillez sélectionner un fichier image (PNG, JPG, WebP, GIF).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError("L'image dépasse la limite de 4 Mo.");
      return;
    }
    setUploadError('');
    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Lecture impossible'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json();
        setFormData((prev) => ({ ...prev, image: data.url }));
      } else if (res && (res.status === 400 || res.status === 413)) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Échec de téléversement.');
      } else {
        setFormData((prev) => ({ ...prev, image: dataUrl }));
      }
    } catch (err: any) {
      setUploadError(err.message || "Erreur lors de l'import de l'image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const catObj = categories.find((c) => c.id === formData.category);
    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      category: formData.category,
      badge: formData.badge.trim() || undefined,
      price: Math.max(0, parseInt(formData.price, 10) || 0),
      stock: Math.max(0, parseInt(formData.stock, 10) || 0),
      image: formData.image.trim() || LOCAL_IMAGE_CHOICES[0].path,
      ticketType: catObj?.ticketType || formData.ticketType,
      vintage: formData.vintage.trim() || undefined,
      origin: formData.origin.trim() || undefined,
      servingTemp: formData.servingTemp.trim() || undefined,
      format: formData.format.trim() || undefined,
    };
    if (editingProduct) updateProduct({ ...editingProduct, ...payload });
    else addProduct(payload);
    setIsModalOpen(false);
  };

  // User modal handlers
  const openUserModal = (user?: ServerStaff) => {
    if (user) {
      setEditingUser(user);
      setUserForm({
        name: user.name,
        email: user.email || '',
        phone: user.phone || '',
        role: user.role,
        roleKey: user.roleKey || 'server',
        zone: user.zone,
        available: user.available,
        active: user.active !== false,
      });
    } else {
      setEditingUser(null);
      setUserForm({
        name: '',
        email: '',
        phone: '',
        role: 'Serveur',
        roleKey: 'server',
        zone: 'Salle principale',
        available: true,
        active: true,
      });
    }
    setUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      updateUser({ ...editingUser, ...userForm });
    } else {
      addUser(userForm);
    }
    setUserModalOpen(false);
  };

  // Category/Service modal handlers
  const openCatModal = (cat?: ServiceCategory) => {
    if (cat) {
      setEditingCat(cat);
      setCatForm({ ...cat });
    } else {
      setEditingCat(null);
      setCatForm({ id: '', label: '', icon: 'fa-solid fa-utensils', ticketType: 'KOT' });
    }
    setCatModalOpen(true);
  };

  const handleSaveCat = (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      editingCat?.id ||
      catForm.label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-');
    const payload: ServiceCategory = {
      id,
      label: catForm.label.trim(),
      icon: catForm.icon,
      ticketType: catForm.ticketType,
    };
    if (editingCat) updateCategory(payload);
    else addCategory(payload);
    setCatModalOpen(false);
  };

  // Table modal handlers
  const openTableModal = (tbl?: RestaurantTable) => {
    if (tbl) {
      setEditingTable(tbl);
      setTableForm({
        id: tbl.id,
        label: tbl.label,
        zone: tbl.zone,
        seats: String(tbl.seats),
      });
    } else {
      setEditingTable(null);
      setTableForm({ id: `T${tables.length + 1}`, label: `Table ${tables.length + 1}`, zone: 'Salle principale', seats: '4' });
    }
    setTableModalOpen(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: RestaurantTable = {
      id: tableForm.id.trim().toUpperCase(),
      label: tableForm.label.trim() || `Table ${tableForm.id}`,
      zone: tableForm.zone.trim() || 'Salle principale',
      seats: Math.max(1, Math.min(8, parseInt(tableForm.seats, 10) || 4)),
      status: editingTable ? editingTable.status : 'vacant',
    };
    if (editingTable) updateTable(payload);
    else addTable(payload);
    setTableModalOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto bg-[#F6F7FC]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEEFF] rounded-xl">
            {[
              { id: 'stats', label: 'Statistiques', icon: 'fa-solid fa-chart-column' },
              { id: 'orders', label: 'Commandes', icon: 'fa-solid fa-receipt' },
              { id: 'menu', label: 'Produits & Boissons', icon: 'fa-solid fa-utensils' },
              { id: 'services', label: 'Services', icon: 'fa-solid fa-layer-group' },
              { id: 'tables', label: 'Tables', icon: 'fa-solid fa-chair' },
              { id: 'users', label: 'Utilisateurs', icon: 'fa-solid fa-users' },
              { id: 'billing', label: 'Facturation & QR', icon: 'fa-solid fa-gear' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white text-[#474AF0] shadow-xs'
                    : 'text-[#5A607F] hover:text-[#14162B]'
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
              onClick={() => openProductModal()}
              className="px-4 py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Nouveau produit / boisson
            </button>
          )}
          {activeTab === 'services' && (
            <button
              type="button"
              onClick={() => openCatModal()}
              className="px-4 py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Nouveau service
            </button>
          )}
          {activeTab === 'tables' && (
            <button
              type="button"
              onClick={() => openTableModal()}
              className="px-4 py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
              Ajouter une table
            </button>
          )}
          {activeTab === 'users' && (
            <button
              type="button"
              onClick={() => openUserModal()}
              className="px-4 py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-user-plus text-xs" aria-hidden="true" />
              Nouvel utilisateur
            </button>
          )}
        </div>

        {/* STATS */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Chiffre d'affaires", value: formatMoney(totalRevenue, currency), icon: 'fa-solid fa-coins', tone: 'bg-[#EEF0FF] text-[#474AF0]' },
                { label: 'Paiements à valider', value: pendingCashierCount, icon: 'fa-solid fa-cash-register', tone: 'bg-[#FEF6E4] text-[#9A6700]' },
                { label: 'Réservations actives', value: reservations.filter((r) => r.status === 'confirmed').length, icon: 'fa-regular fa-calendar-check', tone: 'bg-[#E6F6F4] text-[#0F9B8E]' },
                { label: 'Alertes stock', value: lowStockProducts.length, icon: 'fa-solid fa-triangle-exclamation', tone: 'bg-[#FCEEF1] text-[#D1435B]' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E2E5F0] rounded-2xl p-5 flex items-center gap-4">
                  <span className={`w-12 h-12 rounded-xl ${kpi.tone} flex items-center justify-center shrink-0`}>
                    <i className={`${kpi.icon} text-lg`} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#5A607F] truncate">{kpi.label}</p>
                    <p className="text-xl sm:text-2xl font-black text-[#14162B] tabular-nums truncate">
                      {kpi.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E2E5F0] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-black text-[#14162B]">Ventes par service</h3>
                  <span className="text-xs font-bold text-[#5A607F] tabular-nums">{totalItemsSold} articles</span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF0FF" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#5A607F' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#5A607F' }} />
                      <Tooltip
                        cursor={{ fill: '#F6F7FC' }}
                        contentStyle={{ borderRadius: '12px', border: '1px solid #E2E5F0', boxShadow: '0 8px 24px rgba(20, 22, 43,0.08)' }}
                      />
                      <Bar dataKey="ventes" fill="#474AF0" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-[#E2E5F0] rounded-2xl p-5">
                  <h3 className="text-base font-black text-[#14162B] mb-4">Top 5 produits</h3>
                  <div className="space-y-3">
                    {topProducts.map((p, idx) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-[#EEF0FF] text-[#474AF0] text-xs font-black flex items-center justify-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E2E5F0] shrink-0">
                          <DishImage src={p.image} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-[#14162B] truncate">{p.name}</p>
                          <p className="text-xs text-[#5A607F] tabular-nums">{p.sales} vendus</p>
                        </div>
                        <span className="text-xs font-black text-[#474AF0] tabular-nums whitespace-nowrap">
                          {formatMoney(p.price, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#E2E5F0] rounded-2xl p-5">
                  <h3 className="text-base font-black text-[#14162B] mb-4">Alertes stock faible</h3>
                  {lowStockProducts.length === 0 ? (
                    <p className="text-sm text-[#5A607F] text-center py-4">Tous les stocks sont bons.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FCEEF1] border border-[#F3CCD4]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#14162B] truncate">{p.name}</p>
                            <p className="text-xs text-[#B63249] font-bold tabular-nums">{p.stock} restants</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateProduct({ ...p, stock: p.stock + 15 })}
                            className="px-3 py-1.5 rounded-lg bg-[#0F9B8E] hover:bg-[#0A7A70] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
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

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F6F7FC] text-[#5A607F] text-xs border-b border-[#E2E5F0]">
                    <th className="py-3.5 px-5 font-bold">Facture</th>
                    <th className="py-3.5 px-4 font-bold">Table / Client</th>
                    <th className="py-3.5 px-4 font-bold">Paiement</th>
                    <th className="py-3.5 px-4 font-bold">Statut</th>
                    <th className="py-3.5 px-4 font-bold text-right">Total</th>
                    <th className="py-3.5 px-5 font-bold text-right">Reçu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0FF]">
                  {orders.map((ord) => {
                    const st = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                    const pMeta = PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.unpaid;
                    return (
                      <tr key={ord.id} className="hover:bg-[#F6F7FC]">
                        <td className="py-3.5 px-5 font-black text-[#14162B] tabular-nums">#{ord.id}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#474AF0]">{ord.tableId}</span>
                          <span className="text-[#5A607F]"> · {ord.customerName}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-bold text-[#14162B]">{getPaymentLabel(ord.paymentMethod, ord.paymentProvider)}</p>
                          <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${pMeta.className}`}>
                            {pMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${st.className}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#14162B] tabular-nums whitespace-nowrap">
                          {formatMoney(ord.total, currency)}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setReceiptView(ord)}
                            className="text-xs font-bold text-[#474AF0] hover:underline cursor-pointer"
                          >
                            QR & PDF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU & STOCKS (Produits & Boissons) */}
        {activeTab === 'menu' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E2E5F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-base font-black text-[#14162B]">Catalogue ({filteredMenu.length} articles)</h3>
              <div className="relative w-full sm:w-64">
                <i className="fa-solid fa-magnifying-glass text-xs text-[#8F95B0] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Filtrer plats et boissons..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F6F7FC] text-[#5A607F] text-xs border-b border-[#E2E5F0]">
                    <th className="py-3.5 px-5 font-bold">Article</th>
                    <th className="py-3.5 px-4 font-bold">Service / Station</th>
                    <th className="py-3.5 px-4 font-bold text-right">Prix</th>
                    <th className="py-3.5 px-4 font-bold text-right">Stock</th>
                    <th className="py-3.5 px-5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0FF]">
                  {filteredMenu.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F6F7FC]">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E2E5F0] shrink-0">
                            <DishImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-[#14162B] truncate">{product.name}</p>
                              {product.badge && (
                                <span className="px-2 py-0.5 rounded-md bg-[#EEF0FF] text-[#2B2EC0] border border-[#CFD2FB] text-[10px] font-bold whitespace-nowrap">
                                  {product.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5A607F] truncate max-w-xs">{product.description}</p>
                            {(product.vintage || product.origin || product.servingTemp || product.format) && (
                              <p className="text-[11px] font-semibold text-[#474AF0] truncate max-w-xs mt-0.5">
                                {[product.vintage, product.origin, product.servingTemp, product.format]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-semibold text-[#14162B]">{getCategoryLabel(product.category, categories)}</span>
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            product.ticketType === 'BOT'
                              ? 'bg-[#E6F6F4] text-[#0A7A70]'
                              : 'bg-[#EEF0FF] text-[#3437D6]'
                          }`}
                        >
                          {product.ticketType === 'BOT' ? 'Bar / Cave' : 'Cuisine'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-black text-[#14162B] tabular-nums whitespace-nowrap">
                        {formatMoney(product.price, currency)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-black tabular-nums ${
                            product.stock <= 10 ? 'bg-[#FCEEF1] text-[#B63249]' : 'bg-[#E6F6F4] text-[#0A7A70]'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openProductModal(product)}
                            className="w-8 h-8 rounded-lg text-[#474AF0] hover:bg-[#EEF0FF] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Modifier"
                          >
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id)}
                            className="w-8 h-8 rounded-lg text-[#D1435B] hover:bg-[#FCEEF1] inline-flex items-center justify-center cursor-pointer"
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

        {/* SERVICES / CATEGORIES CRUD */}
        {activeTab === 'services' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.id).length;
              return (
                <div key={cat.id} className="bg-white border border-[#E2E5F0] rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center text-lg">
                        <i className={cat.icon} aria-hidden="true" />
                      </span>
                      <div>
                        <h4 className="font-bold text-[#14162B]">{cat.label}</h4>
                        <p className="text-xs text-[#5A607F]">{count} article{count > 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        cat.ticketType === 'BOT' ? 'bg-[#E6F6F4] text-[#0A7A70]' : 'bg-[#FEF6E4] text-[#9A6700]'
                      }`}
                    >
                      {cat.ticketType === 'BOT' ? 'Bar (BOT)' : 'Cuisine (KOT)'}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-[#E2E5F0]">
                    <button
                      type="button"
                      onClick={() => openCatModal(cat)}
                      className="flex-1 py-2 rounded-lg bg-[#F6F7FC] border border-[#E2E5F0] text-xs font-bold text-[#474AF0] hover:bg-[#EEF0FF] cursor-pointer"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="px-3 py-2 rounded-lg bg-[#F6F7FC] border border-[#E2E5F0] text-xs font-bold text-[#D1435B] hover:bg-[#FCEEF1] cursor-pointer"
                      aria-label={`Supprimer ${cat.label}`}
                    >
                      <i className="fa-regular fa-trash-can" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TABLES CRUD */}
        {activeTab === 'tables' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tables.map((t) => (
              <div key={t.id} className="bg-white border border-[#E2E5F0] rounded-2xl p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-black text-lg text-[#14162B]">{t.label}</h4>
                    <p className="text-xs text-[#5A607F]">{t.zone} · {t.seats} places</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#EEF0FF] text-[#474AF0] text-xs font-mono font-bold">
                    {t.id}
                  </span>
                </div>
                <div className="flex gap-2 pt-2 border-t border-[#E2E5F0]">
                  <button
                    type="button"
                    onClick={() => openTableModal(t)}
                    className="flex-1 py-2 rounded-lg bg-[#F6F7FC] border border-[#E2E5F0] text-xs font-bold text-[#474AF0] hover:bg-[#EEF0FF] cursor-pointer"
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTable(t.id)}
                    className="px-3 py-2 rounded-lg bg-[#F6F7FC] border border-[#E2E5F0] text-xs font-bold text-[#D1435B] hover:bg-[#FCEEF1] cursor-pointer"
                    aria-label={`Supprimer ${t.label}`}
                  >
                    <i className="fa-regular fa-trash-can" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* FULL USERS / STAFF MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="bg-white border border-[#E2E5F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F6F7FC] text-[#5A607F] text-xs border-b border-[#E2E5F0]">
                    <th className="py-3.5 px-5 font-bold">Utilisateur</th>
                    <th className="py-3.5 px-4 font-bold">Rôle</th>
                    <th className="py-3.5 px-4 font-bold">Contact</th>
                    <th className="py-3.5 px-4 font-bold">Zone</th>
                    <th className="py-3.5 px-4 font-bold">Statut</th>
                    <th className="py-3.5 px-5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0FF]">
                  {servers.map((u) => {
                    const rMeta = USER_ROLE_META[u.roleKey || 'server'] || USER_ROLE_META.server;
                    return (
                      <tr key={u.id} className="hover:bg-[#F6F7FC]">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <span className={`w-9 h-9 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${u.available ? 'bg-[#474AF0] text-white' : 'bg-[#DBD0C5] text-[#505673]'}`}>
                              {u.avatarInitials}
                            </span>
                            <div>
                              <p className="font-bold text-[#14162B]">{u.name}</p>
                              <p className="text-[11px] text-[#5A607F]">{u.role}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${rMeta.badgeClass}`}>
                            <i className={rMeta.icon} aria-hidden="true" />
                            {rMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#5A607F]">
                          <p>{u.email || '-'}</p>
                          <p className="tabular-nums">{u.phone || '-'}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#14162B]">{u.zone}</td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => toggleServerAvailability(u.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                              u.available ? 'bg-[#E6F6F4] text-[#0A7A70]' : 'bg-[#FCEEF1] text-[#B63249]'
                            }`}
                          >
                            {u.available ? 'Disponible' : 'Indisponible'}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openUserModal(u)}
                            className="w-8 h-8 rounded-lg text-[#474AF0] hover:bg-[#EEF0FF] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Modifier"
                          >
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteUser(u.id)}
                            className="w-8 h-8 rounded-lg text-[#D1435B] hover:bg-[#FCEEF1] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Supprimer"
                          >
                            <i className="fa-regular fa-trash-can" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BILLING & QR SETTINGS */}
        {activeTab === 'billing' && <AdminSettings />}
      </div>

      {/* PRODUCT & DRINK MODAL - DUAL IMAGE INPUT (Upload file OR Paste URL OR Gallery) */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#14162B]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-[#CFD2FB] max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-6 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
              <h3 className="text-lg font-black text-[#14162B]">
                {editingProduct ? 'Modifier le produit / boisson' : 'Nouveau produit / boisson'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#EEF0FF] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Nom</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex : Cocktail Hibiscus"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Service / Catégorie</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} ({c.ticketType === 'BOT' ? 'Bar' : 'Cuisine'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ingrédients, saveurs, accompagnement..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Prix ({currency})</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Mention / badge</label>
                  <select
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
                  >
                    <option value="">Aucun badge</option>
                    {configuredBadges.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Détails Cave & Sommelier (optionnel) */}
              <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#14162B] flex items-center gap-2">
                  <i className="fa-solid fa-wine-glass text-[#474AF0]" aria-hidden="true" />
                  <span>Détails Cave & Sommelier (optionnel)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A607F] mb-1">Millésime / Âge</label>
                    <input
                      type="text"
                      value={formData.vintage}
                      onChange={(e) => setFormData({ ...formData, vintage: e.target.value })}
                      placeholder="Ex : 2018 ou 18 ans"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#CFD2FB] text-xs outline-none focus:border-[#474AF0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A607F] mb-1">Appellation / Origine</label>
                    <input
                      type="text"
                      value={formData.origin}
                      onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                      placeholder="Ex : Bordeaux, Écosse"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#CFD2FB] text-xs outline-none focus:border-[#474AF0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A607F] mb-1">Température de service</label>
                    <input
                      type="text"
                      value={formData.servingTemp}
                      onChange={(e) => setFormData({ ...formData, servingTemp: e.target.value })}
                      placeholder="Ex : 17 °C ou 8 °C"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#CFD2FB] text-xs outline-none focus:border-[#474AF0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A607F] mb-1">Contenance / Service</label>
                    <input
                      type="text"
                      value={formData.format}
                      onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                      placeholder="Ex : Bouteille 75 cl · Verre 15 cl"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#CFD2FB] text-xs outline-none focus:border-[#474AF0]"
                    />
                  </div>
                </div>
              </div>

              {/* DUAL IMAGE PICKER */}
              <div className="bg-[#F6F7FC] border border-[#E2E5F0] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold text-[#14162B]">Image du produit / boisson</label>
                  <div className="flex gap-1 p-0.5 bg-[#E2E5F0] rounded-lg">
                    {[
                      { id: 'upload', label: 'Importer' },
                      { id: 'url', label: 'Lien URL' },
                      { id: 'gallery', label: 'Galerie' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setImageMode(m.id as typeof imageMode)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          imageMode === m.id ? 'bg-white text-[#474AF0] shadow-xs' : 'text-[#5A607F]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#CFD2FB] bg-white shrink-0">
                    <DishImage src={formData.image} alt={formData.name || 'Aperçu'} className="w-full h-full object-cover" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {imageMode === 'upload' && (
                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleImageFileUpload(f);
                          }}
                        />
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#474AF0] bg-white text-xs font-bold text-[#474AF0] hover:bg-[#EEF0FF] inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <i className={`fa-solid ${uploadingImage ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'}`} aria-hidden="true" />
                          {uploadingImage ? 'Import en cours…' : 'Choisir une image (PNG, JPG, WebP)'}
                        </button>
                      </div>
                    )}

                    {imageMode === 'url' && (
                      <input
                        type="url"
                        value={formData.image}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        placeholder="https://exemple.com/mon-plat.jpg"
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#CFD2FB] text-xs outline-none focus:border-[#474AF0]"
                      />
                    )}

                    {imageMode === 'gallery' && (
                      <select
                        value={formData.image}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-xs bg-white outline-none focus:border-[#474AF0]"
                      >
                        {LOCAL_IMAGE_CHOICES.map((ch) => (
                          <option key={ch.path} value={ch.path}>{ch.label}</option>
                        ))}
                      </select>
                    )}

                    {uploadError && (
                      <p className="text-[11px] font-bold text-[#D1435B] mt-1">{uploadError}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-[#CFD2FB] text-[#14162B] text-sm font-bold hover:bg-[#EEF0FF] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-sm font-bold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USER CRUD MODAL */}
      {userModalOpen && (
        <div
          onClick={() => setUserModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#14162B]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md border border-[#CFD2FB] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-6 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
              <h3 className="font-black text-[#14162B]">{editingUser ? 'Modifier l’utilisateur' : 'Nouvel utilisateur'}</h3>
              <button type="button" onClick={() => setUserModalOpen(false)} className="w-8 h-8 rounded-lg hover:bg-[#EEF0FF] flex items-center justify-center cursor-pointer">
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-3.5 overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Nom complet</label>
                <input type="text" required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Rôle système</label>
                  <select
                    value={userForm.roleKey}
                    onChange={(e) => setUserForm({ ...userForm, roleKey: e.target.value as UserRoleKey })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]"
                  >
                    <option value="server">Serveur(se)</option>
                    <option value="cashier">Caissier(ère)</option>
                    <option value="kitchen">Cuisine / Chef</option>
                    <option value="host">Accueil</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Poste affiché</label>
                  <input type="text" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">E-mail</label>
                  <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Téléphone</label>
                  <input type="tel" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Zone affectée</label>
                <input type="text" value={userForm.zone} onChange={(e) => setUserForm({ ...userForm, zone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setUserModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-bold cursor-pointer">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#474AF0] text-white text-sm font-bold cursor-pointer">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SERVICE / CATEGORY CRUD MODAL */}
      {catModalOpen && (
        <div
          onClick={() => setCatModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#14162B]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm border border-[#CFD2FB] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-5 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
              <h4 className="font-black text-[#14162B]">{editingCat ? 'Modifier le service' : 'Nouveau service'}</h4>
              <button type="button" onClick={() => setCatModalOpen(false)} className="w-8 h-8 rounded-lg hover:bg-[#EEF0FF] flex items-center justify-center cursor-pointer">
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveCat} className="p-5 space-y-3.5 overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Nom du service / catégorie</label>
                <input type="text" required value={catForm.label} onChange={(e) => setCatForm({ ...catForm, label: e.target.value })} placeholder="Ex : Cocktails & Vins" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Station</label>
                  <select value={catForm.ticketType} onChange={(e) => setCatForm({ ...catForm, ticketType: e.target.value as 'KOT' | 'BOT' })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]">
                    <option value="KOT">Cuisine (KOT)</option>
                    <option value="BOT">Bar / Cave (BOT)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Icône</label>
                  <select value={catForm.icon} onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm bg-white outline-none focus:border-[#474AF0]">
                    {CATEGORY_ICON_CHOICES.map((ic) => (
                      <option key={ic.value} value={ic.value}>{ic.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setCatModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-bold cursor-pointer">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#474AF0] text-white text-sm font-bold cursor-pointer">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TABLE CRUD MODAL */}
      {tableModalOpen && (
        <div
          onClick={() => setTableModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#14162B]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm border border-[#CFD2FB] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-5 py-4 border-b border-[#E2E5F0] flex items-center justify-between shrink-0">
              <h4 className="font-black text-[#14162B]">{editingTable ? 'Modifier la table' : 'Nouvelle table'}</h4>
              <button type="button" onClick={() => setTableModalOpen(false)} className="w-8 h-8 rounded-lg hover:bg-[#EEF0FF] flex items-center justify-center cursor-pointer">
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveTable} className="p-5 space-y-3.5 overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Code (ex : T13)</label>
                <input type="text" required disabled={Boolean(editingTable)} value={tableForm.id} onChange={(e) => setTableForm({ ...tableForm, id: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0] disabled:bg-[#F1F3FF]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#14162B] mb-1">Nom affiché</label>
                <input type="text" required value={tableForm.label} onChange={(e) => setTableForm({ ...tableForm, label: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Zone</label>
                  <input type="text" required value={tableForm.zone} onChange={(e) => setTableForm({ ...tableForm, zone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14162B] mb-1">Places (1-8)</label>
                  <input type="number" min={1} max={8} required value={tableForm.seats} onChange={(e) => setTableForm({ ...tableForm, seats: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-[#CFD2FB] text-sm outline-none focus:border-[#474AF0]" />
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setTableModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#CFD2FB] text-sm font-bold cursor-pointer">Annuler</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#474AF0] text-white text-sm font-bold cursor-pointer">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receiptView && (
        <ReceiptModal
          order={receiptView}
          onClose={() => setReceiptView(null)}
          title={`Facture #${receiptView.id}`}
          printedBy="Administration"
          actionLabel="Fermer"
        />
      )}
    </motion.div>
  );
}
