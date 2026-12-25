'use client';

import { useMemo, useState } from 'react';
import { useStore, Product, ProductOption, OrderType } from '@/store/useStore';
import {
  formatFCFA,
  getCategoryIcon,
  getCategoryLabel,
  ORDER_STATUS_META,
} from '@/lib/format';
import BrandLogo from '@/components/BrandLogo';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';

export default function ClientTablet() {
  const {
    products,
    orders,
    tables,
    cart,
    tableId,
    orderType,
    receiptOrder,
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

  const [step, setStep] = useState<'table' | 'people' | 'order'>('table');
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [manualTable, setManualTable] = useState<string>('');
  const [numPeople, setNumPeople] = useState<number>(2);
  const [currentPerson, setCurrentPerson] = useState<number>(1);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'mobile' | 'cash' | 'card'>('mobile');

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartViewMode, setCartViewMode] = useState<'guest' | 'course'>('guest');
  const [mobileCartOpen, setMobileCartOpen] = useState<boolean>(false);

  // Modal options produit
  const [optionProduct, setOptionProduct] = useState<Product | null>(null);
  const [chosenOptions, setChosenOptions] = useState<ProductOption[]>([]);

  const zones = useMemo(() => {
    const unique = Array.from(new Set(tables.map((t) => t.zone)));
    return ['Toutes', ...unique];
  }, [tables]);

  const filteredTables = useMemo(() => {
    if (selectedZone === 'Toutes') return tables;
    return tables.filter((t) => t.zone === selectedZone);
  }, [tables, selectedZone]);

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

  const activeTableOrders = useMemo(
    () => orders.filter((o) => o.status !== 'served').slice(0, 6),
    [orders]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleChooseTable = (id: string) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    setTableId(clean);
    setStep('people');
  };

  const handleStartOrdering = (count: number) => {
    setNumPeople(count);
    setCurrentPerson(1);
    setStep('order');
  };

  const handleBack = () => {
    if (step === 'order') {
      if (currentPerson > 1) {
        setCurrentPerson(currentPerson - 1);
      } else {
        setStep('people');
      }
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

  // Group cart items by guest or course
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

  // ========== STEP 1: TABLE & ZONE PICKER (inspired by screenshot 2) ==========
  if (step === 'table') {
    return (
      <div className="min-h-screen bg-[#F7F8F7] flex flex-col">
        <div className="cameroon-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#E4E9E6] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="px-3 py-2 rounded-lg border border-[#E4E9E6] text-sm font-bold text-[#142019] hover:border-[#007A5E] hover:text-[#007A5E] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span className="hidden sm:inline">Retour au menu</span>
            </button>
            <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#5A6860] whitespace-nowrap">
            Étape 1 / 3 · Choix de table
          </span>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h1 className="text-2xl sm:text-4xl font-black text-[#142019] tracking-tight">
              Bienvenue chez MboaEATS
            </h1>
            <p className="text-[#5A6860] mt-2 text-sm sm:text-base">
              Sélectionnez votre mode de service et votre table pour commencer la commande.
            </p>
          </div>

          {/* Service Type Selector */}
          <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto">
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
                    ? 'bg-[#007A5E] text-white border-[#007A5E]'
                    : 'bg-white text-[#4A5750] border-[#E4E9E6] hover:border-[#007A5E]'
                }`}
              >
                <i className={svc.icon} aria-hidden="true" />
                <span className="whitespace-nowrap">{svc.label}</span>
              </button>
            ))}
          </div>

          {/* Manual Input + Zone Filter */}
          <div className="bg-white border border-[#E4E9E6] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      selectedZone === z
                        ? 'bg-[#142019] text-white'
                        : 'bg-[#F2F4F2] text-[#4A5750] hover:bg-[#E4E9E6]'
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
                  placeholder="Ou saisir ex : T4"
                  className="flex-1 md:w-44 px-3.5 py-2 rounded-lg border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#007A5E] hover:bg-[#00614B] text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  Valider
                </button>
              </form>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#5A6860] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#007A5E]" aria-hidden="true" /> Libre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#CE1126]" aria-hidden="true" /> Occupée
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#D4A017]" aria-hidden="true" /> Réservée
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="fa-solid fa-square text-[#5A6860]" aria-hidden="true" /> Fusionnée
              </span>
            </div>

            {/* Tables Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {filteredTables.map((t) => {
                const statusStyles =
                  t.status === 'vacant'
                    ? 'bg-[#EBF5F2] border-[#B6DDD2] text-[#00614B] hover:border-[#007A5E] hover:bg-[#007A5E] hover:text-white'
                    : t.status === 'occupied'
                      ? 'bg-[#FCEEEF] border-[#F0C1C7] text-[#A50D1E] hover:border-[#CE1126]'
                      : t.status === 'reserved'
                        ? 'bg-[#FEF8DC] border-[#F2E090] text-[#805F00] hover:border-[#D4A017]'
                        : 'bg-[#EEF1EF] border-[#D4DCD7] text-[#3F4D45] hover:border-[#142019]';

                const statusLabel =
                  t.status === 'vacant'
                    ? 'Libre'
                    : t.status === 'occupied'
                      ? 'Occupée'
                      : t.status === 'reserved'
                        ? 'Réservée'
                        : 'Fusionnée';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleChooseTable(t.id)}
                    className={`group rounded-xl border p-4 text-center transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col items-center justify-center gap-1.5 ${statusStyles}`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-85">
                      {statusLabel}
                    </span>
                    <i className="fa-solid fa-chair text-xl my-0.5" aria-hidden="true" />
                    <span className="text-lg font-black tabular-nums">{t.id}</span>
                    <span className="text-[11px] font-bold opacity-80">
                      {t.seats} places · {t.zone.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ========== STEP 2: NUMBER OF PEOPLE ==========
  if (step === 'people') {
    return (
      <div className="min-h-screen bg-[#F7F8F7] flex flex-col">
        <div className="cameroon-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#E4E9E6] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="px-3 py-2 rounded-lg border border-[#E4E9E6] text-sm font-bold text-[#142019] hover:border-[#007A5E] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              Retour
            </button>
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="text-sm font-bold text-[#5A6860] hover:text-[#142019] whitespace-nowrap cursor-pointer px-2"
            >
              Retour au menu
            </button>
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#007A5E] whitespace-nowrap">
            Table {tableId} · Étape 2 / 3
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white border border-[#E4E9E6] rounded-2xl p-6 sm:p-10 max-w-xl w-full shadow-sm space-y-8">
            <div className="text-center">
              <span className="w-12 h-12 rounded-xl bg-[#EBF5F2] text-[#007A5E] inline-flex items-center justify-center text-xl mb-4">
                <i className="fa-solid fa-users" aria-hidden="true" />
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#142019]">
                Combien êtes-vous à table ?
              </h2>
              <p className="text-sm text-[#5A6860] mt-2">
                Nous prendrons la commande de chaque personne séparément avant l’envoi groupé en cuisine.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNumPeople(n)}
                  className={`py-5 rounded-xl border text-2xl font-black tabular-nums transition-all cursor-pointer ${
                    numPeople === n
                      ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-md'
                      : 'bg-[#F7F8F7] text-[#142019] border-[#E4E9E6] hover:border-[#007A5E] hover:bg-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5A6860] mb-1">
                  Nom du groupe (optionnel)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex : Famille Ndjock"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A6860] mb-1">
                  Téléphone (optionnel)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ex : 677 XX XX XX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DCD7] text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleStartOrdering(numPeople)}
              className="w-full py-4 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white font-bold text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Commencer pour {numPeople} {numPeople > 1 ? 'personnes' : 'personne'}</span>
              <i className="fa-solid fa-arrow-right text-sm" aria-hidden="true" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ========== STEP 3: FOODIV-STYLE TABLET ORDERING INTERFACE ==========
  const CartPanelContent = (
    <div className="flex flex-col h-full">
      <div className="p-4 sm:p-5 border-b border-[#E4E9E6] flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-lg font-black text-[#142019]">Ma commande</h2>
          <p className="text-xs text-[#5A6860] font-bold">
            Table {tableId} · {numPeople} {numPeople > 1 ? 'convives' : 'convive'} · {totalItemsCount} art.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#F2F4F2] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setCartViewMode('guest')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'guest' ? 'bg-white text-[#007A5E] shadow-xs' : 'text-[#5A6860]'
            }`}
          >
            Convives
          </button>
          <button
            type="button"
            onClick={() => setCartViewMode('course')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'course' ? 'bg-white text-[#007A5E] shadow-xs' : 'text-[#5A6860]'
            }`}
          >
            Services
          </button>
        </div>
      </div>

      {/* Grouped Items (inspired by screenshot 4) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-[#5A6860] p-6">
            <span className="w-14 h-14 rounded-2xl bg-[#F2F4F2] inline-flex items-center justify-center text-2xl text-[#9BA8A0] mb-3">
              <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            </span>
            <p className="font-bold text-sm text-[#142019]">Panier vide pour le moment</p>
            <p className="text-xs mt-1">
              Touchez un plat pour l’ajouter à la commande de la <span className="font-bold">Personne {currentPerson}</span>.
            </p>
          </div>
        ) : (
          groupedCart.map(([groupName, group]) => (
            <div key={groupName} className="bg-[#F7F8F7] border border-[#E4E9E6] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-white border-b border-[#E4E9E6] flex items-center justify-between text-xs font-black">
                <span className="text-[#142019] inline-flex items-center gap-2">
                  <i
                    className={`fa-solid ${
                      cartViewMode === 'guest' ? 'fa-user text-[#007A5E]' : 'fa-bell-concierge text-[#CE1126]'
                    }`}
                    aria-hidden="true"
                  />
                  {groupName}
                </span>
                <span className="text-[#007A5E] tabular-nums">{formatFCFA(group.total)}</span>
              </div>
              <div className="divide-y divide-[#E4E9E6]">
                {group.items.map(({ item, idx }) => (
                  <div key={`${item.productId}-${idx}`} className="p-3 flex items-start gap-2.5 bg-white/70">
                    <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#E4E9E6]">
                      <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#142019] leading-tight truncate">{item.name}</p>
                      <p className="text-xs font-black text-[#CE1126] tabular-nums mt-0.5">
                        {formatFCFA(item.price * item.quantity)}
                      </p>
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedOptions.map((o) => (
                            <span
                              key={o.name}
                              className="text-[10px] font-bold bg-[#FCEEEF] text-[#A50D1E] px-1.5 py-0.5 rounded"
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
                        className="text-[#9BA8A0] hover:text-[#CE1126] text-xs cursor-pointer"
                        aria-label={`Retirer ${item.name}`}
                      >
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                      </button>
                      <div className="flex items-center gap-1 bg-white border border-[#E4E9E6] rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(idx)}
                          className="w-6 h-6 rounded hover:bg-[#F2F4F2] text-xs flex items-center justify-center cursor-pointer"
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
                          className="w-6 h-6 rounded bg-[#007A5E] text-white hover:bg-[#00614B] text-xs flex items-center justify-center cursor-pointer"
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

      {/* Checkout Footer */}
      <div className="p-4 border-t border-[#E4E9E6] bg-white space-y-3 shrink-0">
        {currentPerson === numPeople && (
          <>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Note pour la cuisine (ex : sans piment)..."
              className="w-full px-3 py-2 rounded-lg border border-[#D4DCD7] text-xs outline-none focus:border-[#007A5E]"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'mobile', label: 'MoMo / OM', icon: 'fa-solid fa-mobile-screen' },
                  { id: 'cash', label: 'Espèces', icon: 'fa-solid fa-money-bill-wave' },
                  { id: 'card', label: 'Carte', icon: 'fa-regular fa-credit-card' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    paymentMethod === m.id
                      ? 'bg-[#EBF5F2] border-[#007A5E] text-[#00614B]'
                      : 'bg-white border-[#E4E9E6] text-[#5A6860]'
                  }`}
                >
                  <i className={m.icon} aria-hidden="true" />
                  {m.label}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="space-y-1 text-xs pt-1">
          <div className="flex justify-between text-[#5A6860]">
            <span>Sous-total TTC</span>
            <span className="font-bold text-[#142019] tabular-nums">{formatFCFA(subtotal)}</span>
          </div>
          <div className="flex justify-between text-base font-black pt-1.5 border-t border-[#E4E9E6]">
            <span className="text-[#142019]">Total</span>
            <span className="text-[#CE1126] tabular-nums">{formatFCFA(subtotal)}</span>
          </div>
        </div>

        <div className="flex gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-3.5 py-3 rounded-xl border border-[#E4E9E6] text-[#5A6860] hover:text-[#CE1126] hover:border-[#CE1126] transition-colors cursor-pointer"
              aria-label="Vider le panier"
            >
              <i className="fa-regular fa-trash-can" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={currentPerson === numPeople && cart.length === 0}
            onClick={handleNextOrSubmit}
            className="flex-1 py-3.5 px-4 rounded-xl bg-[#007A5E] hover:bg-[#00614B] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {currentPerson < numPeople ? (
              <>
                <span>Personne {currentPerson + 1}</span>
                <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
              </>
            ) : (
              <>
                <i className="fa-solid fa-paper-plane text-xs" aria-hidden="true" />
                <span>Valider · {formatFCFA(subtotal)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-[#F7F8F7] overflow-hidden">
      <div className="cameroon-bar h-1 w-full shrink-0" aria-hidden="true" />

      {/* Top Header */}
      <header className="bg-white border-b border-[#E4E9E6] px-3 sm:px-5 h-16 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="h-9 px-3 rounded-lg border border-[#E4E9E6] text-xs sm:text-sm font-bold text-[#142019] hover:border-[#007A5E] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
            <span className="hidden sm:inline">Retour</span>
          </button>
          <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#E4E9E6] text-xs font-bold text-[#5A6860] whitespace-nowrap">
            <span className="text-[#007A5E]">Table {tableId}</span>
            <span>·</span>
            <span>
              Convive <span className="text-[#142019] tabular-nums">{currentPerson}/{numPeople}</span>
            </span>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-sm hidden sm:block">
          <i className="fa-solid fa-magnifying-glass text-[#9BA8A0] text-xs absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un plat, boisson..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F2F4F2] text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#007A5E]/20 border border-transparent focus:border-[#007A5E]"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setUserRole('landing')}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-[#5A6860] hover:bg-[#F2F4F2] cursor-pointer whitespace-nowrap"
          >
            <i className="fa-solid fa-house" aria-hidden="true" />
            Accueil
          </button>
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="lg:hidden px-3 py-2 rounded-lg bg-[#007A5E] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            <span className="tabular-nums">{totalItemsCount}</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Center Menu Column */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Active Guest Stepper (mobile + desktop) */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {Array.from({ length: numPeople }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPerson(p)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    currentPerson === p
                      ? 'bg-[#142019] text-white'
                      : 'bg-white border border-[#E4E9E6] text-[#5A6860] hover:border-[#007A5E]'
                  }`}
                >
                  <i className="fa-solid fa-user text-[10px]" aria-hidden="true" />
                  Personne {p}
                </button>
              ))}
            </div>
            <div className="sm:hidden relative w-full">
              <i className="fa-solid fa-magnifying-glass text-[#9BA8A0] text-xs absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un plat..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E4E9E6] text-sm outline-none focus:border-[#007A5E]"
              />
            </div>
          </div>

          {/* Horizontal Order List Ticker (inspired by Foodiv screenshot 5) */}
          {activeTableOrders.length > 0 && (
            <div>
              <h2 className="text-sm font-black text-[#142019] mb-2.5 flex items-center gap-2">
                <span>Commandes en cours</span>
                <span className="text-xs font-bold text-[#5A6860] tabular-nums">· {activeTableOrders.length}</span>
              </h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {activeTableOrders.map((ord) => {
                  const st = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                  const boxColor =
                    ord.status === 'finished'
                      ? 'bg-[#007A5E]'
                      : ord.status === 'preparing'
                        ? 'bg-[#CE1126]'
                        : 'bg-[#D4A017]';
                  return (
                    <div
                      key={ord.id}
                      className="bg-white border border-[#E4E9E6] rounded-xl p-3 flex items-center gap-3 min-w-[200px] shrink-0"
                    >
                      <span className={`w-10 h-10 rounded-lg ${boxColor} text-white font-black text-xs flex items-center justify-center shrink-0 tabular-nums`}>
                        {ord.tableId}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-[#142019] truncate">{ord.customerName}</p>
                        <p className="text-[11px] text-[#5A6860] inline-flex items-center gap-1 mt-0.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} aria-hidden="true" />
                          {st.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Horizontal Categories Tile Strip (Foodiv screenshot 5) */}
          <div>
            <h2 className="text-sm font-black text-[#142019] mb-2.5">Catégories</h2>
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
                        ? 'bg-[#007A5E] text-white border-[#007A5E]'
                        : 'bg-white text-[#142019] border-[#E4E9E6] hover:border-[#007A5E]'
                    }`}
                  >
                    <i className={`${cat.icon} text-base mb-2 block ${active ? 'text-[#FCD116]' : 'text-[#007A5E]'}`} aria-hidden="true" />
                    <p className="text-xs font-black truncate">{cat.label}</p>
                    <p className={`text-[11px] tabular-nums mt-0.5 ${active ? 'text-white/80' : 'text-[#5A6860]'}`}>
                      {cat.count} articles
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-black text-[#142019]">
                {getCategoryLabel(selectedCategory)}
                <span className="text-xs font-bold text-[#5A6860] ml-2 tabular-nums">
                  ({filteredProducts.length})
                </span>
              </h2>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#E4E9E6] rounded-2xl py-16 text-center text-[#5A6860]">
                <i className="fa-solid fa-magnifying-glass text-3xl mb-3 opacity-30" aria-hidden="true" />
                <p className="font-bold text-sm text-[#142019]">Aucun plat trouvé</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-2 text-xs font-bold text-[#007A5E] hover:underline cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-6">
                {filteredProducts.map((product) => {
                  const outOfStock = product.stock <= 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleProductClick(product)}
                      className={`group text-left bg-white border border-[#E4E9E6] rounded-2xl overflow-hidden transition-all duration-150 flex flex-col ${
                        outOfStock
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:border-[#007A5E] hover:shadow-md cursor-pointer'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7F8F7]">
                        <DishImage
                          src={product.image}
                          alt={product.name}
                          category={product.category}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {product.badge && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#CE1126] text-white text-[10px] font-black">
                            {product.badge}
                          </span>
                        )}
                        {outOfStock && (
                          <span className="absolute inset-0 bg-[#142019]/50 text-white text-xs font-black flex items-center justify-center">
                            Rupture de stock
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-black text-[#142019] leading-snug line-clamp-1">
                            {product.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#5A6860] mt-1 line-clamp-2 flex-1">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F2F4F2]">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-black text-[#007A5E] tabular-nums">
                              {formatFCFA(product.price)}
                            </span>
                            {product.originalPrice && (
                              <span className="text-[11px] text-[#9BA8A0] line-through tabular-nums">
                                {formatFCFA(product.originalPrice)}
                              </span>
                            )}
                          </div>
                          <span className="w-7 h-7 rounded-lg bg-[#EBF5F2] text-[#007A5E] group-hover:bg-[#007A5E] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
                            <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Right Cart Sidebar */}
        <aside className="hidden lg:flex w-[340px] xl:w-[370px] bg-white border-l border-[#E4E9E6] flex-col shrink-0">
          {CartPanelContent}
        </aside>
      </div>

      {/* Mobile Slide-Over Cart Drawer */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[#142019]/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-sm bg-white h-full flex flex-col shadow-2xl animate-fade-in">
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-[#F2F4F2] flex items-center justify-center text-[#142019] cursor-pointer"
                aria-label="Fermer le panier"
              >
                <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{CartPanelContent}</div>
          </div>
        </div>
      )}

      {/* Product Options Modal */}
      {optionProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#142019]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#E4E9E6]">
            <div className="relative h-44 bg-[#F7F8F7]">
              <DishImage
                src={optionProduct.image}
                alt={optionProduct.name}
                category={optionProduct.category}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setOptionProduct(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#142019] flex items-center justify-center shadow-md cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xl font-black text-[#142019]">{optionProduct.name}</h3>
                <p className="text-xs text-[#5A6860] mt-1">{optionProduct.description}</p>
                <p className="text-base font-black text-[#007A5E] mt-2 tabular-nums">
                  {formatFCFA(optionProduct.price)} · Pour Personne {currentPerson}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-black text-[#142019]">Personnaliser (optionnel)</p>
                {optionProduct.options?.map((opt) => {
                  const active = chosenOptions.some((o) => o.name === opt.name);
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => toggleOption(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EBF5F2] border-[#007A5E] text-[#00614B] font-bold'
                          : 'bg-white border-[#E4E9E6] text-[#142019] hover:border-[#007A5E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <i
                          className={`fa-solid ${active ? 'fa-square-check text-[#007A5E]' : 'fa-regular fa-square text-[#9BA8A0]'}`}
                          aria-hidden="true"
                        />
                        {opt.name}
                      </span>
                      <span className="text-xs font-bold tabular-nums">
                        {opt.price > 0 ? `+ ${formatFCFA(opt.price)}` : 'Inclus'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={confirmAddWithOptions}
                className="w-full py-3.5 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Ajouter ·{' '}
                {formatFCFA(
                  optionProduct.price + chosenOptions.reduce((sum, o) => sum + o.price, 0)
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Receipt Modal (screenshot 3) */}
      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          onClose={handleReceiptDone}
          onAction={handleReceiptDone}
          title="Commande envoyée en cuisine"
          actionLabel="Nouvelle commande à cette table"
        />
      )}
    </div>
  );
}
