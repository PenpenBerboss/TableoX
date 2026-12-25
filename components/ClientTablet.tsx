'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import dynamic from 'next/dynamic';
import { useStore, Product, ProductOption, OrderType } from '@/store/useStore';
import {
  computeTotals,
  formatMoney,
  getCategoryIcon,
  getCategoryLabel,
  ORDER_STATUS_META,
} from '@/lib/format';
import BrandLogo from '@/components/BrandLogo';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';

const Table3DViewer = dynamic(() => import('@/components/Table3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] sm:h-[360px] rounded-2xl bg-[#F2EDFC] flex flex-col items-center justify-center text-[#7C5CBF]">
      <i className="fa-solid fa-cube text-3xl mb-2 opacity-60" aria-hidden="true" />
      <p className="text-xs font-bold">Chargement de la table 3D…</p>
    </div>
  ),
});

export default function ClientTablet() {
  const {
    products,
    orders,
    tables,
    cart,
    tableId,
    orderType,
    receiptOrder,
    billingSettings,
    clientSessionOrderIds,
    setTableId,
    setOrderType,
    addToCart,
    decreaseQuantity,
    removeFromCart,
    clearCart,
    submitOrder,
    closeReceipt,
    setUserRole,
  } = useStore();

  const currency = billingSettings.currency || 'FCFA';

  const [step, setStep] = useState<'table' | 'people' | 'order'>('table');
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [manualTable, setManualTable] = useState<string>('');
  const [numPeople, setNumPeople] = useState<number>(4);
  const [currentPerson, setCurrentPerson] = useState<number>(1);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'mobile' | 'cash' | 'card'>('mobile');

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartViewMode, setCartViewMode] = useState<'guest' | 'course'>('guest');
  const [mobileCartOpen, setMobileCartOpen] = useState<boolean>(false);
  const [myOrdersModalOpen, setMyOrdersModalOpen] = useState<boolean>(false);

  const [optionProduct, setOptionProduct] = useState<Product | null>(null);
  const [chosenOptions, setChosenOptions] = useState<ProductOption[]>([]);

  // CONFIDENTIALITÉ STRICTE : le client ne voit QUE ses propres commandes de session
  const mySessionOrders = useMemo(
    () => orders.filter((o) => clientSessionOrderIds.includes(o.id)),
    [orders, clientSessionOrderIds]
  );

  const zones = useMemo(
    () => ['Toutes', ...Array.from(new Set(tables.map((t) => t.zone)))],
    [tables]
  );

  const filteredTables = useMemo(
    () => (selectedZone === 'Toutes' ? tables : tables.filter((t) => t.zone === selectedZone)),
    [tables, selectedZone]
  );

  const selectedTableObj = tables.find((t) => t.id === tableId);

  const categories = useMemo(() => {
    const cats = ['all', 'grillades', 'burger', 'wrap', 'side', 'drink', 'dessert'];
    return cats.map((key) => ({
      key,
      label: getCategoryLabel(key),
      icon: getCategoryIcon(key),
      count: key === 'all' ? products.length : products.filter((p) => p.category === key).length,
    }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const rawSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const totals = useMemo(
    () =>
      computeTotals({
        subtotal: rawSubtotal,
        discountRate: billingSettings.defaultDiscountRate,
        vatEnabled: billingSettings.vatEnabled,
        vatRate: billingSettings.vatRate,
        vatIncluded: billingSettings.vatIncluded,
        serviceChargeRate: billingSettings.serviceChargeRate,
      }),
    [rawSubtotal, billingSettings]
  );

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const availablePayments = useMemo(() => {
    const all: Array<{ id: 'mobile' | 'cash' | 'card'; label: string; icon: string }> = [];
    if (billingSettings.acceptedPayments.mobile) {
      all.push({ id: 'mobile', label: 'Mobile Money', icon: 'fa-solid fa-mobile-screen' });
    }
    if (billingSettings.acceptedPayments.cash) {
      all.push({ id: 'cash', label: 'Espèces', icon: 'fa-solid fa-money-bill-wave' });
    }
    if (billingSettings.acceptedPayments.card) {
      all.push({ id: 'card', label: 'Carte', icon: 'fa-regular fa-credit-card' });
    }
    return all.length > 0 ? all : [{ id: 'cash' as const, label: 'Espèces', icon: 'fa-solid fa-money-bill-wave' }];
  }, [billingSettings.acceptedPayments]);

  const handleChooseTable = (id: string, seats?: number) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    setTableId(clean);
    if (seats && seats >= 1 && seats <= 8) setNumPeople(seats);
    setStep('people');
  };

  const handleStartOrdering = (count: number) => {
    setNumPeople(count);
    setCurrentPerson(1);
    setStep('order');
  };

  const handleBack = () => {
    if (step === 'order') {
      if (currentPerson > 1) setCurrentPerson(currentPerson - 1);
      else setStep('people');
    } else if (step === 'people') {
      setStep('table');
    } else {
      setUserRole('landing');
    }
  };

  const handleProductClick = (product: Product) => {
    if (product.stock <= 0) return;
    if (product.options && product.options.length > 0) {
      setOptionProduct(product);
      setChosenOptions([]);
    } else {
      addToCart(product, [], currentPerson);
    }
  };

  const toggleOption = (opt: ProductOption) => {
    setChosenOptions((prev) =>
      prev.some((o) => o.name === opt.name)
        ? prev.filter((o) => o.name !== opt.name)
        : [...prev, opt]
    );
  };

  const confirmAddWithOptions = () => {
    if (!optionProduct) return;
    addToCart(optionProduct, chosenOptions, currentPerson);
    setOptionProduct(null);
    setChosenOptions([]);
  };

  const handleNextOrSubmit = () => {
    if (currentPerson < numPeople) {
      setCurrentPerson((p) => p + 1);
      return;
    }
    if (cart.length === 0) return;
    submitOrder({
      paymentMethod,
      guestCount: numPeople,
      customerName: customerName || `Table ${tableId}`,
      customerPhone,
      remarks,
      zone: selectedTableObj?.zone,
    });
    setRemarks('');
    setMobileCartOpen(false);
  };

  const handleReceiptDone = () => {
    closeReceipt();
    setStep('people');
    setCurrentPerson(1);
  };

  const groupedCart = useMemo(() => {
    const groups: Record<string, { items: Array<{ item: typeof cart[0]; idx: number }>; total: number }> = {};
    cart.forEach((item, idx) => {
      const key =
        cartViewMode === 'guest'
          ? `Personne ${item.guestNumber || 1}`
          : item.course || 'Plat principal';
      if (!groups[key]) groups[key] = { items: [], total: 0 };
      groups[key].items.push({ item, idx });
      groups[key].total += item.price * item.quantity;
    });
    return Object.entries(groups);
  }, [cart, cartViewMode]);

  // ========== STEP 1: TABLE PICKER (Clean, zero leaked orders from other tables) ==========
  if (step === 'table') {
    return (
      <div className="min-h-screen bg-[#FAF9FD] flex flex-col">
        <div className="brand-accent-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#EAE5F3] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="px-3 py-2 rounded-xl border border-[#EAE5F3] text-sm font-bold text-[#1F1830] hover:border-[#7C5CBF] hover:text-[#7C5CBF] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span className="hidden sm:inline">Retour</span>
            </button>
            <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#655B7A] whitespace-nowrap">
            Étape 1 / 3 · Emplacement
          </span>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8"
        >
          <div className="text-center max-w-xl mx-auto">
            <h1 className="text-2xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
              Bienvenue chez {billingSettings.institutionName}
            </h1>
            <p className="text-[#655B7A] mt-2 text-sm sm:text-base">
              Sélectionnez votre mode de service et choisissez votre emplacement.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
            {(
              [
                { id: 'dine_in', label: 'Sur place', icon: 'fa-solid fa-chair' },
                { id: 'takeaway', label: 'À emporter', icon: 'fa-solid fa-bag-shopping' },
                { id: 'delivery', label: 'Livraison', icon: 'fa-solid fa-motorcycle' },
              ] as Array<{ id: OrderType; label: string; icon: string }>
            ).map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => {
                  setOrderType(svc.id);
                  if (svc.id !== 'dine_in') {
                    setTableId(svc.id === 'takeaway' ? 'EMP' : 'LIV');
                    setStep('people');
                  }
                }}
                className={`py-3.5 px-3 rounded-xl font-bold text-sm border transition-all flex flex-col sm:flex-row items-center justify-center gap-2 cursor-pointer ${
                  orderType === svc.id
                    ? 'bg-[#7C5CBF] text-white border-[#7C5CBF] shadow-sm'
                    : 'bg-white text-[#655B7A] border-[#EAE5F3] hover:border-[#7C5CBF]'
                }`}
              >
                <i className={svc.icon} aria-hidden="true" />
                <span className="whitespace-nowrap">{svc.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#EAE5F3] rounded-2xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      selectedZone === z
                        ? 'bg-[#1F1830] text-white'
                        : 'bg-[#F4F1FA] text-[#655B7A] hover:bg-[#EAE2F8]'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleChooseTable(manualTable);
                }}
                className="flex items-center gap-2 w-full md:w-auto"
              >
                <input
                  type="text"
                  value={manualTable}
                  onChange={(e) => setManualTable(e.target.value)}
                  placeholder="N° table (ex : T4)"
                  className="flex-1 md:w-44 px-3.5 py-2 rounded-lg border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#7C5CBF] hover:bg-[#6343A8] text-white text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Continuer
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#655B7A]">
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#0E9F84]" aria-hidden="true" /> Libre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#7C5CBF]" aria-hidden="true" /> Occupée
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#D99B26]" aria-hidden="true" /> Réservée
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {filteredTables.map((t) => {
                const style =
                  t.status === 'vacant'
                    ? 'bg-[#E8F7F4] border-[#C5EAE2] text-[#0A7E68] hover:bg-[#0E9F84] hover:text-white'
                    : t.status === 'occupied'
                      ? 'bg-[#F2EDFC] border-[#DFD2F8] text-[#5B3E9E] hover:border-[#7C5CBF]'
                      : t.status === 'reserved'
                        ? 'bg-[#FEF6E4] border-[#F5DDA6] text-[#9A6700] hover:border-[#D99B26]'
                        : 'bg-[#F4F2F7] border-[#E0DAE8] text-[#5A526B] hover:border-[#7C5CBF]';

                const label =
                  t.status === 'vacant'
                    ? 'Libre'
                    : t.status === 'occupied'
                      ? 'Occupée'
                      : t.status === 'reserved'
                        ? 'Réservée'
                        : 'Groupe';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleChooseTable(t.id, t.seats)}
                    className={`rounded-2xl border p-4 text-center transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col items-center gap-1.5 ${style}`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-85">{label}</span>
                    <i className="fa-solid fa-chair text-lg my-0.5" aria-hidden="true" />
                    <span className="text-lg font-black tabular-nums">{t.id}</span>
                    <span className="text-[11px] font-bold opacity-80">{t.seats} places</span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.main>
      </div>
    );
  }

  // ========== STEP 2: NUMBER OF SEATS + LIVE INTERACTIVE 3D TABLE ==========
  if (step === 'people') {
    return (
      <div className="min-h-screen bg-[#FAF9FD] flex flex-col">
        <div className="brand-accent-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#EAE5F3] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="px-3 py-2 rounded-xl border border-[#EAE5F3] text-sm font-bold text-[#1F1830] hover:border-[#7C5CBF] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              Retour
            </button>
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="text-sm font-bold text-[#655B7A] hover:text-[#1F1830] whitespace-nowrap cursor-pointer px-2"
            >
              Accueil
            </button>
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#7C5CBF] whitespace-nowrap">
            Table {tableId} · Étape 2 / 3
          </span>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          {/* Live Interactive 3D Table */}
          <div className="lg:col-span-7 space-y-3">
            <Table3DViewer
              seats={numPeople}
              tableLabel={`Table ${tableId}`}
              heightClass="h-[310px] sm:h-[420px]"
            />
            <p className="text-xs text-[#655B7A] text-center">
              <i className="fa-solid fa-hand-pointer mr-1.5 text-[#7C5CBF]" aria-hidden="true" />
              Faites pivoter votre table 3D pour prévisualiser la disposition des {numPeople} {numPeople > 1 ? 'places' : 'place'}.
            </p>
          </div>

          {/* Seat Count & Optional Info */}
          <div className="lg:col-span-5 bg-white border border-[#EAE5F3] rounded-2xl p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="text-2xl font-black text-[#1F1830] tracking-tight">
                Combien êtes-vous ?
              </h2>
              <p className="text-sm text-[#655B7A] mt-1.5">
                La table 3D s’adapte automatiquement au nombre de personnes choisi.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNumPeople(n)}
                  className={`py-4 rounded-xl border text-xl font-black tabular-nums transition-all cursor-pointer ${
                    numPeople === n
                      ? 'bg-[#7C5CBF] text-white border-[#7C5CBF] shadow-sm'
                      : 'bg-[#FAF9FD] text-[#1F1830] border-[#EAE5F3] hover:border-[#7C5CBF] hover:bg-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#655B7A] mb-1">
                  Votre nom ou groupe (optionnel)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex : Table Invités"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#655B7A] mb-1">
                  Téléphone pour le reçu (optionnel)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ex : +237 6XX XX XX XX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3DBF4] text-sm outline-none focus:border-[#7C5CBF]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleStartOrdering(numPeople)}
              className="w-full py-4 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Passer la commande ({numPeople} {numPeople > 1 ? 'pers.' : 'pers.'})</span>
              <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </button>
          </div>
        </motion.main>
      </div>
    );
  }

  // ========== STEP 3: CLEAN PRIVATE ORDERING WORKSPACE ==========
  const CartPanelContent = (
    <div className="flex flex-col h-full">
      <div className="p-4 sm:p-5 border-b border-[#EAE5F3] flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-lg font-black text-[#1F1830]">Ma commande</h2>
          <p className="text-xs text-[#655B7A] font-bold">
            Table {tableId} · {numPeople} {numPeople > 1 ? 'convives' : 'convive'} · {totalItemsCount} art.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#F2EDFC] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setCartViewMode('guest')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'guest' ? 'bg-white text-[#7C5CBF] shadow-xs' : 'text-[#655B7A]'
            }`}
          >
            Convives
          </button>
          <button
            type="button"
            onClick={() => setCartViewMode('course')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'course' ? 'bg-white text-[#7C5CBF] shadow-xs' : 'text-[#655B7A]'
            }`}
          >
            Services
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-[#655B7A] p-6">
            <span className="w-14 h-14 rounded-2xl bg-[#F2EDFC] inline-flex items-center justify-center text-2xl text-[#9F82DC] mb-3">
              <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            </span>
            <p className="font-bold text-sm text-[#1F1830]">Sélection vide</p>
            <p className="text-xs mt-1">
              Ajoutez des articles pour <span className="font-bold text-[#7C5CBF]">Personne {currentPerson}</span>.
            </p>
          </div>
        ) : (
          groupedCart.map(([groupName, group]) => (
            <div key={groupName} className="bg-[#FAF9FD] border border-[#EAE5F3] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-white border-b border-[#EAE5F3] flex items-center justify-between text-xs font-black">
                <span className="text-[#1F1830] inline-flex items-center gap-2">
                  <i
                    className={`fa-solid ${
                      cartViewMode === 'guest' ? 'fa-user text-[#7C5CBF]' : 'fa-bell-concierge text-[#0E9F84]'
                    }`}
                    aria-hidden="true"
                  />
                  {groupName}
                </span>
                <span className="text-[#7C5CBF] tabular-nums">{formatMoney(group.total, currency)}</span>
              </div>
              <div className="divide-y divide-[#EAE5F3]">
                {group.items.map(({ item, idx }) => (
                  <div key={`${item.productId}-${idx}`} className="p-3 flex items-start gap-2.5 bg-white">
                    <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#EAE5F3]">
                      <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1F1830] leading-tight truncate">{item.name}</p>
                      <p className="text-xs font-black text-[#0E9F84] tabular-nums mt-0.5">
                        {formatMoney(item.price * item.quantity, currency)}
                      </p>
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedOptions.map((o) => (
                            <span
                              key={o.name}
                              className="text-[10px] font-bold bg-[#F2EDFC] text-[#6343A8] px-1.5 py-0.5 rounded"
                            >
                              + {o.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => removeFromCart(idx)}
                        className="text-[#9E95B3] hover:text-[#D1435B] text-xs cursor-pointer"
                        aria-label={`Retirer ${item.name}`}
                      >
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                      </button>
                      <div className="flex items-center gap-1 bg-[#FAF9FD] border border-[#EAE5F3] rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(idx)}
                          className="w-6 h-6 rounded hover:bg-[#EAE5F3] text-xs flex items-center justify-center cursor-pointer"
                          aria-label="Diminuer"
                        >
                          <i className="fa-solid fa-minus text-[10px]" aria-hidden="true" />
                        </button>
                        <span className="text-xs font-black w-5 text-center tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const prod = products.find((p) => p.id === item.productId);
                            if (prod) addToCart(prod, item.selectedOptions || [], item.guestNumber || 1);
                          }}
                          className="w-6 h-6 rounded bg-[#7C5CBF] text-white hover:bg-[#6343A8] text-xs flex items-center justify-center cursor-pointer"
                          aria-label="Augmenter"
                        >
                          <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-[#EAE5F3] bg-white space-y-3 shrink-0">
        {currentPerson === numPeople && (
          <>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Instruction particulière (ex : allergies, sans piment)..."
              className="w-full px-3 py-2 rounded-xl border border-[#E3DBF4] text-xs outline-none focus:border-[#7C5CBF]"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {availablePayments.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    paymentMethod === m.id
                      ? 'bg-[#F2EDFC] border-[#7C5CBF] text-[#5B3E9E]'
                      : 'bg-white border-[#EAE5F3] text-[#655B7A]'
                  }`}
                >
                  <i className={m.icon} aria-hidden="true" />
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="space-y-1 text-xs pt-1">
          <div className="flex justify-between text-[#655B7A]">
            <span>Sous-total</span>
            <span className="font-bold text-[#1F1830] tabular-nums">{formatMoney(totals.subtotal, currency)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-[#0E9F84]">
              <span>Remise ({billingSettings.defaultDiscountRate}%)</span>
              <span className="tabular-nums">- {formatMoney(totals.discount, currency)}</span>
            </div>
          )}
          {billingSettings.vatEnabled && (
            <div className="flex justify-between text-[#655B7A]">
              <span>
                TVA {billingSettings.vatRate}%{billingSettings.vatIncluded ? ' incl.' : ''}
              </span>
              <span className="tabular-nums">{formatMoney(totals.tax, currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-black pt-1.5 border-t border-[#EAE5F3]">
            <span className="text-[#1F1830]">Total</span>
            <span className="text-[#7C5CBF] tabular-nums">{formatMoney(totals.total, currency)}</span>
          </div>
        </div>

        <div className="flex gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-3.5 py-3 rounded-xl border border-[#EAE5F3] text-[#655B7A] hover:text-[#D1435B] hover:border-[#D1435B] transition-colors cursor-pointer"
              aria-label="Vider le panier"
            >
              <i className="fa-regular fa-trash-can" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={currentPerson === numPeople && cart.length === 0}
            onClick={handleNextOrSubmit}
            className="flex-1 py-3.5 px-4 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {currentPerson < numPeople ? (
              <>
                <span>Personne {currentPerson + 1}</span>
                <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
              </>
            ) : (
              <>
                <i className="fa-solid fa-paper-plane text-xs" aria-hidden="true" />
                <span>Valider · {formatMoney(totals.total, currency)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-[#FAF9FD] overflow-hidden">
      <div className="brand-accent-bar h-1 w-full shrink-0" aria-hidden="true" />

      <header className="bg-white border-b border-[#EAE5F3] px-3 sm:px-5 h-16 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="h-9 px-3 rounded-xl border border-[#EAE5F3] text-xs sm:text-sm font-bold text-[#1F1830] hover:border-[#7C5CBF] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
            <span className="hidden sm:inline">Retour</span>
          </button>
          <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#EAE5F3] text-xs font-bold text-[#655B7A] whitespace-nowrap">
            <span className="text-[#7C5CBF]">Table {tableId}</span>
            <span>·</span>
            <span>
              Convive <span className="text-[#1F1830] tabular-nums">{currentPerson}/{numPeople}</span>
            </span>
          </div>
        </div>

        <div className="relative flex-1 max-w-sm hidden sm:block">
          <i className="fa-solid fa-magnifying-glass text-[#9E95B3] text-xs absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher dans la carte..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F4F1FA] text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#7C5CBF]/20 border border-transparent focus:border-[#7C5CBF]"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Bouton privé : uniquement MES commandes de cette session */}
          {mySessionOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setMyOrdersModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-[#E8F7F4] text-[#0A7E68] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:bg-[#D5F0EA] transition-colors"
            >
              <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
              <span className="hidden sm:inline">Mes commandes</span>
              <span className="tabular-nums">({mySessionOrders.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="lg:hidden px-3 py-2 rounded-xl bg-[#7C5CBF] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            <span className="tabular-nums">{totalItemsCount}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Guest Stepper — Private to this table only */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {Array.from({ length: numPeople }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPerson(p)}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  currentPerson === p
                    ? 'bg-[#1F1830] text-white shadow-xs'
                    : 'bg-white border border-[#EAE5F3] text-[#655B7A] hover:border-[#7C5CBF]'
                }`}
              >
                <i className="fa-solid fa-user text-[10px]" aria-hidden="true" />
                Personne {p}
              </button>
            ))}
          </div>

          <div className="sm:hidden relative w-full">
            <i className="fa-solid fa-magnifying-glass text-[#9E95B3] text-xs absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher dans la carte..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#EAE5F3] text-sm outline-none focus:border-[#7C5CBF]"
            />
          </div>

          {/* Categories Tile Strip */}
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`min-w-[104px] p-3 rounded-xl border text-left transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#7C5CBF] text-white border-[#7C5CBF] shadow-sm'
                      : 'bg-white text-[#1F1830] border-[#EAE5F3] hover:border-[#7C5CBF]'
                  }`}
                >
                  <i
                    className={`${cat.icon} text-base mb-2 block ${active ? 'text-white' : 'text-[#7C5CBF]'}`}
                    aria-hidden="true"
                  />
                  <p className="text-xs font-black truncate">{cat.label}</p>
                  <p className={`text-[11px] tabular-nums mt-0.5 ${active ? 'text-white/80' : 'text-[#655B7A]'}`}>
                    {cat.count} articles
                  </p>
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#EAE5F3] rounded-2xl py-16 text-center text-[#655B7A]">
              <i className="fa-solid fa-magnifying-glass text-3xl mb-3 opacity-30" aria-hidden="true" />
              <p className="font-bold text-sm text-[#1F1830]">Aucun article trouvé</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="mt-2 text-xs font-bold text-[#7C5CBF] hover:underline cursor-pointer"
              >
                Afficher toute la carte
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-6"
            >
              {filteredProducts.map((product) => {
                const outOfStock = product.stock <= 0;
                return (
                  <motion.button
                    layout
                    key={product.id}
                    type="button"
                    whileTap={{ scale: outOfStock ? 1 : 0.98 }}
                    disabled={outOfStock}
                    onClick={() => handleProductClick(product)}
                    className={`group text-left bg-white border border-[#EAE5F3] rounded-2xl overflow-hidden transition-all duration-150 flex flex-col ${
                      outOfStock
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:border-[#7C5CBF] hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1FA]">
                      <DishImage
                        src={product.image}
                        alt={product.name}
                        category={product.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {product.badge && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-[#7C5CBF] text-white text-[10px] font-black">
                          {product.badge}
                        </span>
                      )}
                      {outOfStock && (
                        <span className="absolute inset-0 bg-[#1F1830]/50 text-white text-xs font-black flex items-center justify-center">
                          Indisponible
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <h3 className="text-sm font-black text-[#1F1830] leading-snug line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-[#655B7A] mt-1 line-clamp-2 flex-1">
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F2EDFC]">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-black text-[#7C5CBF] tabular-nums">
                            {formatMoney(product.price, currency)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-[#9E95B3] line-through tabular-nums">
                              {formatMoney(product.originalPrice, currency)}
                            </span>
                          )}
                        </div>
                        <span className="w-7 h-7 rounded-lg bg-[#F2EDFC] text-[#7C5CBF] group-hover:bg-[#7C5CBF] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
                          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </div>

        <aside className="hidden lg:flex w-[345px] xl:w-[375px] bg-white border-l border-[#EAE5F3] flex-col shrink-0">
          {CartPanelContent}
        </aside>
      </div>

      {/* Mobile Cart Drawer */}
      <AnimatePresence>
        {mobileCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-[#1F1830]/45 backdrop-blur-xs flex justify-end"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="w-full max-w-sm bg-white h-full flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-end px-4 pt-3">
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="w-9 h-9 rounded-lg hover:bg-[#F2EDFC] flex items-center justify-center text-[#1F1830] cursor-pointer"
                  aria-label="Fermer"
                >
                  <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">{CartPanelContent}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Private "My Orders" Status Modal (only THIS client's submitted orders) */}
      {myOrdersModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1830]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#E3DBF4]">
            <div className="px-5 py-4 border-b border-[#EAE5F3] flex items-center justify-between">
              <h3 className="text-base font-black text-[#1F1830]">Suivi de vos commandes</h3>
              <button
                type="button"
                onClick={() => setMyOrdersModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#F2EDFC] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {mySessionOrders.map((ord) => {
                const st = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                return (
                  <div key={ord.id} className="border border-[#EAE5F3] rounded-xl p-4 space-y-2 bg-[#FAF9FD]">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-[#1F1830] tabular-nums">#{ord.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black ${st.className}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#655B7A]">
                      {ord.items.reduce((s, i) => s + i.quantity, 0)} articles ·{' '}
                      <span className="font-black text-[#7C5CBF] tabular-nums">{formatMoney(ord.total, currency)}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Product Options Modal */}
      {optionProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1830]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18 }}
            className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#E3DBF4]"
          >
            <div className="relative h-44 bg-[#F4F1FA]">
              <DishImage
                src={optionProduct.image}
                alt={optionProduct.name}
                category={optionProduct.category}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setOptionProduct(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#1F1830] flex items-center justify-center shadow-md cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xl font-black text-[#1F1830]">{optionProduct.name}</h3>
                <p className="text-xs text-[#655B7A] mt-1">{optionProduct.description}</p>
                <p className="text-base font-black text-[#7C5CBF] mt-2 tabular-nums">
                  {formatMoney(optionProduct.price, currency)} · Personne {currentPerson}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-black text-[#1F1830]">Personnaliser (optionnel)</p>
                {optionProduct.options?.map((opt) => {
                  const active = chosenOptions.some((o) => o.name === opt.name);
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => toggleOption(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F2EDFC] border-[#7C5CBF] text-[#5B3E9E] font-bold'
                          : 'bg-white border-[#EAE5F3] text-[#1F1830] hover:border-[#7C5CBF]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <i
                          className={`fa-solid ${active ? 'fa-square-check text-[#7C5CBF]' : 'fa-regular fa-square text-[#9E95B3]'}`}
                          aria-hidden="true"
                        />
                        {opt.name}
                      </span>
                      <span className="text-xs font-bold tabular-nums">
                        {opt.price > 0 ? `+ ${formatMoney(opt.price, currency)}` : 'Inclus'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={confirmAddWithOptions}
                className="w-full py-3.5 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Ajouter ·{' '}
                {formatMoney(
                  optionProduct.price + chosenOptions.reduce((sum, o) => sum + o.price, 0),
                  currency
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          onClose={handleReceiptDone}
          onAction={handleReceiptDone}
          title="Commande transmise avec succès"
          actionLabel="Nouvelle commande à cette table"
        />
      )}
    </div>
  );
}
