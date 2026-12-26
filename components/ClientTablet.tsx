'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import dynamic from 'next/dynamic';
import { useStore, Product, ProductOption, OrderType, Order } from '@/store/useStore';
import {
  computeTotals,
  formatMoney,
  getCategoryIcon,
  getCategoryLabel,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import BrandLogo from '@/components/BrandLogo';
import InstitutionLogo from '@/components/InstitutionLogo';
import DishImage from '@/components/DishImage';
import ReceiptModal from '@/components/ReceiptModal';
import ReservationModal from '@/components/ReservationModal';
import PaymentModal from '@/components/PaymentModal';
import DeliveryTrackerModal from '@/components/DeliveryTrackerModal';
import Menu3DShowcase from '@/components/Menu3DShowcase';

const Table3DViewer = dynamic(() => import('@/components/Table3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] sm:h-[360px] rounded-2xl bg-[#FBF1E8] flex flex-col items-center justify-center text-[#CA6E20]">
      <i className="fa-solid fa-cube text-3xl mb-2 opacity-60" aria-hidden="true" />
      <p className="text-xs font-bold">Chargement de la table 3D…</p>
    </div>
  ),
});

const RestaurantFloor3D = dynamic(() => import('@/components/RestaurantFloor3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] sm:h-[460px] rounded-2xl bg-white border border-[#ECE8E3] flex flex-col items-center justify-center text-[#CA6E20]">
      <i className="fa-solid fa-layer-group text-2xl mb-2 opacity-70" aria-hidden="true" />
      <p className="text-xs font-bold text-[#6B5B50]">Chargement du plan 3D…</p>
    </div>
  ),
});

export default function ClientTablet() {
  const {
    products,
    orders,
    tables,
    categories: storeCategories,
    cart,
    tableId,
    orderType,
    receiptOrder,
    billingSettings,
    tenants,
    activeTenantId,
    clientSessionOrderIds,
    activeReservation,
    checkinError,
    setTableId,
    setOrderType,
    addToCart,
    decreaseQuantity,
    removeFromCart,
    clearCart,
    submitOrder,
    checkinReservation,
    clearCheckinError,
    closeReceipt,
    setUserRole,
  } = useStore();

  const currency = billingSettings.currency || 'FCFA';
  const activeTenant = tenants.find((t) => t.id === activeTenantId);
  const effectiveLogoUrl = billingSettings.logoUrl || activeTenant?.logoUrl;

  const [step, setStep] = useState<'table' | 'people' | 'order'>('table');
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [manualTable, setManualTable] = useState<string>('');
  const [reservationCodeInput, setReservationCodeInput] = useState<string>('');
  const [reservationModalOpen, setReservationModalOpen] = useState<boolean>(false);
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(null);
  const [deliveryModalOrder, setDeliveryModalOrder] = useState<Order | null>(null);
  const [tableLockWarning, setTableLockWarning] = useState<string>('');
  const [tablePickerView, setTablePickerView] = useState<'grid' | 'floor3d'>('grid');
  const [deliveryQuarter, setDeliveryQuarter] = useState<string>('Akwa');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [deliveryNote, setDeliveryNote] = useState<string>('');
  const [numPeople, setNumPeople] = useState<number>(4);
  const [currentPerson, setCurrentPerson] = useState<number>(1);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'mobile' | 'cash' | 'card'>('mobile');

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [menuViewMode, setMenuViewMode] = useState<'3d' | 'grid'>('3d');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartViewMode, setCartViewMode] = useState<'guest' | 'course'>('guest');
  const [mobileCartOpen, setMobileCartOpen] = useState<boolean>(false);
  const [myOrdersModalOpen, setMyOrdersModalOpen] = useState<boolean>(false);

  const [optionProduct, setOptionProduct] = useState<Product | null>(null);
  const [chosenOptions, setChosenOptions] = useState<ProductOption[]>([]);
  const [draggingProduct, setDraggingProduct] = useState<Product | null>(null);
  const [isCartDropActive, setIsCartDropActive] = useState<boolean>(false);
  const [dropAddedName, setDropAddedName] = useState<string | null>(null);

  const handleCartDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsCartDropActive(false);
    const id = e.dataTransfer.getData('application/tableox-product') || e.dataTransfer.getData('text/plain');
    const found = products.find((p) => p.id === id) || draggingProduct;
    setDraggingProduct(null);
    if (!found || found.stock <= 0) return;
    addToCart(found, [], currentPerson);
    setDropAddedName(found.name);
    window.setTimeout(() => setDropAddedName((prev) => (prev === found.name ? null : prev)), 2200);
  };

  useEffect(() => {
    let lastCode = '';
    const applyIfCheckedIn = (res: typeof activeReservation) => {
      if (res && res.status === 'checked_in' && res.code !== lastCode) {
        lastCode = res.code;
        setTableId(res.tableId);
        setNumPeople(res.guestCount);
        setCustomerName(res.customerName);
        setCustomerPhone(res.customerPhone);
        setStep('people');
      }
    };
    const unsubscribe = useStore.subscribe((state) => {
      applyIfCheckedIn(state.activeReservation);
    });
    return () => unsubscribe();
  }, [setTableId]);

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
    const dynamicCats =
      storeCategories && storeCategories.length > 0
        ? storeCategories
        : [
            { id: 'grillades', label: 'Grillades', icon: getCategoryIcon('grillades'), ticketType: 'KOT' as const },
            { id: 'burger', label: 'Burgers', icon: getCategoryIcon('burger'), ticketType: 'KOT' as const },
            { id: 'wrap', label: 'Wraps & Tacos', icon: getCategoryIcon('wrap'), ticketType: 'KOT' as const },
            { id: 'side', label: 'Accompagnements', icon: getCategoryIcon('side'), ticketType: 'KOT' as const },
            { id: 'drink', label: 'Boissons', icon: getCategoryIcon('drink'), ticketType: 'BOT' as const },
            { id: 'dessert', label: 'Desserts', icon: getCategoryIcon('dessert'), ticketType: 'KOT' as const },
          ];
    return [
      { key: 'all', label: getCategoryLabel('all'), icon: getCategoryIcon('all'), count: products.length },
      ...dynamicCats.map((c) => ({
        key: c.id,
        label: c.label,
        icon: c.icon,
        count: products.filter((p) => p.category === c.id).length,
      })),
    ];
  }, [products, storeCategories]);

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
        currency,
      }),
    [rawSubtotal, billingSettings, currency]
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

  const isOwnConfirmedTable = (tableCode: string) =>
    Boolean(
      activeReservation &&
        activeReservation.status === 'checked_in' &&
        activeReservation.tableId.toUpperCase() === tableCode.trim().toUpperCase()
    );

  const handleChooseTable = (id: string, seats?: number) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    const match = tables.find((t) => t.id.toUpperCase() === clean);
    if (match && !isOwnConfirmedTable(match.id)) {
      if (match.status === 'reserved') {
        setTableLockWarning(
          `La table ${match.id} est réservée. Confirmez votre code de réservation ci-dessus ou attendez qu’un serveur la libère.`
        );
        return;
      }
      if (match.status === 'occupied' || match.status === 'billing') {
        setTableLockWarning(
          `La table ${match.id} est actuellement occupée. Veuillez choisir une table libre ou attendre qu’un serveur la libère.`
        );
        return;
      }
    }
    setTableLockWarning('');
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
    const created = submitOrder({
      paymentMethod,
      paymentProvider:
        paymentMethod === 'mobile' ? 'orange_money' : paymentMethod === 'card' ? 'card' : 'cash',
      guestCount: numPeople,
      customerName: customerName || (orderType === 'delivery' ? 'Client livraison' : `Table ${tableId}`),
      customerPhone,
      reservationCode: activeReservation?.code,
      remarks,
      zone: orderType === 'delivery' ? deliveryQuarter : selectedTableObj?.zone,
      deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
      deliveryQuarter: orderType === 'delivery' ? deliveryQuarter : undefined,
      deliveryNote: orderType === 'delivery' ? deliveryNote : undefined,
    });
    setRemarks('');
    setMobileCartOpen(false);
    if (created && orderType === 'delivery') {
      closeReceipt();
      setDeliveryModalOrder(created);
    }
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
      <div className="min-h-screen bg-[#FBF9F6] flex flex-col">
        <div className="brand-accent-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#EDE6DE] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="px-3 py-2 rounded-xl border border-[#EDE6DE] text-sm font-bold text-[#231A14] hover:border-[#CA6E20] hover:text-[#CA6E20] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span className="hidden sm:inline">Retour</span>
            </button>
            <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-[#EDE6DE]">
              <InstitutionLogo
                logoUrl={effectiveLogoUrl}
                name={billingSettings.institutionName}
                type={activeTenant?.type}
                sizeClass="w-8 h-8"
                roundedClass="rounded-lg"
              />
              <span className="text-xs font-black text-[#231A14] truncate max-w-[160px]">
                {billingSettings.institutionName}
              </span>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#6B5B50] whitespace-nowrap">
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
            <h1 className="text-2xl sm:text-4xl font-black text-[#231A14] tracking-tight">
              Bienvenue chez {billingSettings.institutionName}
            </h1>
            <p className="text-[#6B5B50] mt-2 text-sm sm:text-base">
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
                    setNumPeople(1);
                    setCurrentPerson(1);
                    setStep('people');
                  }
                }}
                className={`py-3.5 px-3 rounded-xl font-bold text-sm border transition-all flex flex-col sm:flex-row items-center justify-center gap-2 cursor-pointer ${
                  orderType === svc.id
                    ? 'bg-[#CA6E20] text-white border-[#CA6E20] shadow-sm'
                    : 'bg-white text-[#6B5B50] border-[#EDE6DE] hover:border-[#CA6E20]'
                }`}
              >
                <i className={svc.icon} aria-hidden="true" />
                <span className="whitespace-nowrap">{svc.label}</span>
              </button>
            ))}
          </div>

          {/* Réservation & Accès rapide par identifiant TB-XXXX */}
          <div className="bg-white border border-[#F0D5BC] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start sm:items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#FBF1E8] text-[#CA6E20] inline-flex items-center justify-center shrink-0">
                <i className="fa-solid fa-key" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#231A14]">Vous avez réservé une table ?</h2>
                <p className="text-xs text-[#6B5B50]">
                  Entrez votre code personnel (ex : <span className="font-mono font-bold text-[#CA6E20]">TB-4821</span>) pour ouvrir instantanément votre table.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reservationCodeInput.trim()) checkinReservation(reservationCodeInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={reservationCodeInput}
                  onChange={(e) => {
                    setReservationCodeInput(e.target.value.toUpperCase());
                    if (checkinError) clearCheckinError();
                  }}
                  placeholder="Code TB-XXXX"
                  className="w-full sm:w-36 px-3 py-2 rounded-xl border border-[#F0D5BC] font-mono text-sm uppercase outline-none focus:border-[#CA6E20]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1E4E5F] hover:bg-[#153A47] text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  Ouvrir
                </button>
              </form>
              <button
                type="button"
                onClick={() => setReservationModalOpen(true)}
                className="px-4 py-2 rounded-xl border border-[#CA6E20] text-[#CA6E20] hover:bg-[#FBF1E8] text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <i className="fa-regular fa-calendar-check" aria-hidden="true" />
                Réserver
              </button>
            </div>
          </div>
          {checkinError && (
            <p className="text-xs font-bold text-[#D1435B] text-center -mt-4">
              <i className="fa-solid fa-circle-exclamation mr-1.5" aria-hidden="true" />
              {checkinError}
            </p>
          )}

          <div className="bg-white border border-[#EDE6DE] rounded-2xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {zones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setSelectedZone(z)}
                    className={`px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      selectedZone === z
                        ? 'bg-[#231A14] text-white'
                        : 'bg-[#FBF3EC] text-[#6B5B50] hover:bg-[#F2E0CE]'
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
                  className="flex-1 md:w-44 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Continuer
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#6B5B50]">
                <span className="inline-flex items-center gap-1.5">
                  <i className="fa-solid fa-square text-[#1E4E5F]" aria-hidden="true" /> Libre
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="fa-solid fa-square text-[#D99B26]" aria-hidden="true" /> Réservée (bloquée)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="fa-solid fa-square text-[#A8A099]" aria-hidden="true" /> Occupée (bloquée)
                </span>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[#EDE6DE] bg-[#FBF9F6]">
                <button
                  type="button"
                  onClick={() => setTablePickerView('grid')}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    tablePickerView === 'grid' ? 'bg-white text-[#CA6E20] shadow-xs' : 'text-[#6B5B50] hover:text-[#231A14]'
                  }`}
                >
                  <i className="fa-solid fa-border-all text-[11px]" aria-hidden="true" />
                  <span>Grille</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTablePickerView('floor3d')}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    tablePickerView === 'floor3d' ? 'bg-[#CA6E20] text-white' : 'text-[#6B5B50] hover:text-[#231A14]'
                  }`}
                >
                  <i className="fa-solid fa-layer-group text-[11px]" aria-hidden="true" />
                  <span>Plan 3D</span>
                </button>
              </div>
            </div>

            {tableLockWarning && (
              <div className="px-4 py-2.5 rounded-xl bg-[#FCEEF1] border border-[#F2C3CD] text-xs font-bold text-[#B63249] flex items-center gap-2">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <span>{tableLockWarning}</span>
              </div>
            )}

            {tablePickerView === 'floor3d' ? (
              <RestaurantFloor3D
                tables={tables}
                selectedTableId={tableId}
                unlockedTableId={activeReservation?.status === 'checked_in' ? activeReservation.tableId : null}
                disableOccupied
                heightClass="h-[360px] md:h-[460px] lg:h-[500px]"
                onSelectTable={(id, seats) => handleChooseTable(id, seats)}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 md:gap-4">
                {filteredTables.map((t) => {
                  const ownConfirmed = isOwnConfirmedTable(t.id);
                  const isReservedLocked = !ownConfirmed && t.status === 'reserved';
                  const isOccupiedLocked = !ownConfirmed && (t.status === 'occupied' || t.status === 'billing');
                  const isLocked = isReservedLocked || isOccupiedLocked;

                  const style = ownConfirmed
                    ? 'bg-[#E8F1F4] border-[#1E4E5F] text-[#153A47] ring-2 ring-[#1E4E5F]/25 hover:bg-[#1E4E5F] hover:text-white cursor-pointer hover:-translate-y-0.5'
                    : t.status === 'vacant'
                      ? 'bg-[#E8F1F4] border-[#8EC0CE] text-[#153A47] hover:bg-[#1E4E5F] hover:text-white cursor-pointer hover:-translate-y-0.5'
                      : isReservedLocked
                        ? 'bg-[#FBF6EB] border-[#E6D5B3] text-[#8E7A56] opacity-65 grayscale-[35%] cursor-not-allowed'
                        : isOccupiedLocked
                          ? 'bg-[#ECE9E6] border-[#D4CFC9] text-[#8E867F] opacity-60 grayscale cursor-not-allowed'
                          : 'bg-[#F6F1EC] border-[#E5DBD1] text-[#5F5046] hover:border-[#CA6E20] cursor-pointer hover:-translate-y-0.5';

                  const label = ownConfirmed
                    ? 'Votre table'
                    : t.status === 'vacant'
                      ? 'Libre'
                      : isReservedLocked
                        ? 'Réservée'
                        : isOccupiedLocked
                          ? 'Occupée'
                          : 'Groupe';

                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={isLocked}
                      aria-disabled={isLocked}
                      title={
                        isReservedLocked
                          ? `Table ${t.id} réservée · Entrez votre code de réservation ou attendez qu’un serveur la libère`
                          : isOccupiedLocked
                            ? `Table ${t.id} occupée · Indisponible jusqu’à libération par le serveur`
                            : `Choisir la table ${t.id}`
                      }
                      onClick={() => handleChooseTable(t.id, t.seats)}
                      className={`rounded-2xl border p-4 min-h-[116px] text-center transition-all duration-150 flex flex-col items-center justify-center gap-1.5 ${style}`}
                    >
                      <span className="text-[10px] font-black uppercase tracking-wider opacity-90 inline-flex items-center gap-1">
                        {isLocked && <i className="fa-solid fa-lock text-[9px]" aria-hidden="true" />}
                        {ownConfirmed && <i className="fa-solid fa-circle-check text-[9px]" aria-hidden="true" />}
                        {label}
                      </span>
                      <i
                        className={`fa-solid ${isOccupiedLocked ? 'fa-ban' : isReservedLocked ? 'fa-lock' : 'fa-chair'} text-lg my-0.5`}
                        aria-hidden="true"
                      />
                      <span className="text-lg font-black tabular-nums">{t.id}</span>
                      <span className="text-[11px] font-bold opacity-80">
                        {isReservedLocked
                          ? 'Code requis'
                          : isOccupiedLocked
                            ? 'Indisponible'
                            : ownConfirmed
                              ? 'Confirmée'
                              : `${t.seats} places`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.main>

        {reservationModalOpen && (
          <ReservationModal
            onClose={() => setReservationModalOpen(false)}
            onUseNow={(res) => {
              setReservationModalOpen(false);
              checkinReservation(res.code);
            }}
          />
        )}
      </div>
    );
  }

  // ========== STEP 2: NUMBER OF SEATS + LIVE INTERACTIVE 3D TABLE ==========
  if (step === 'people') {
    return (
      <div className="min-h-screen bg-[#FBF9F6] flex flex-col">
        <div className="brand-accent-bar h-1 w-full" aria-hidden="true" />
        <header className="bg-white border-b border-[#EDE6DE] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="px-3 py-2 rounded-xl border border-[#EDE6DE] text-sm font-bold text-[#231A14] hover:border-[#CA6E20] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              Retour
            </button>
            <button
              type="button"
              onClick={() => setUserRole('landing')}
              className="text-sm font-bold text-[#6B5B50] hover:text-[#231A14] whitespace-nowrap cursor-pointer px-2"
            >
              Accueil
            </button>
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#CA6E20] whitespace-nowrap">
            {orderType === 'delivery'
              ? 'Livraison · Étape 2 / 3'
              : orderType === 'takeaway'
                ? 'À emporter · Étape 2 / 3'
                : `Table ${tableId} · Étape 2 / 3`}
          </span>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-center"
        >
          {/* Left Panel: 3D Table ONLY for dine_in; clean 2D FontAwesome overview for delivery/takeaway */}
          {orderType === 'dine_in' ? (
            <div className="md:col-span-6 lg:col-span-7 space-y-3">
              <Table3DViewer
                seats={numPeople}
                tableLabel={`Table ${tableId}`}
                heightClass="h-[280px] sm:h-[340px] md:h-[380px] lg:h-[420px]"
              />
              <p className="text-xs text-[#6B5B50] text-center">
                <i className="fa-solid fa-hand-pointer mr-1.5 text-[#CA6E20]" aria-hidden="true" />
                Faites pivoter votre table 3D pour prévisualiser la disposition des {numPeople} {numPeople > 1 ? 'places' : 'place'}.
              </p>
            </div>
          ) : (
            <div className="md:col-span-6 bg-white border border-[#EDE6DE] rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-4">
                <InstitutionLogo
                  logoUrl={effectiveLogoUrl}
                  name={billingSettings.institutionName}
                  type={activeTenant?.type}
                  sizeClass="w-14 h-14"
                  roundedClass="rounded-2xl"
                />
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#CA6E20]">
                    <i className={`fa-solid ${orderType === 'delivery' ? 'fa-motorcycle' : 'fa-bag-shopping'}`} aria-hidden="true" />
                    {orderType === 'delivery' ? 'Livraison à domicile' : 'Retrait au comptoir'}
                  </span>
                  <h2 className="text-xl font-black text-[#231A14] mt-0.5">
                    {billingSettings.institutionName}
                  </h2>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: 'fa-solid fa-utensils',
                    title: 'Préparation dédiée',
                    desc: 'Vos plats sont préparés minute dès validation de la commande.',
                  },
                  {
                    icon: orderType === 'delivery' ? 'fa-solid fa-motorcycle' : 'fa-solid fa-bag-shopping',
                    title: orderType === 'delivery' ? `Expédition · ${deliveryQuarter}` : 'Mise à disposition rapide',
                    desc:
                      orderType === 'delivery'
                        ? deliveryAddress.trim() || 'Indiquez votre repère et quartier pour le livreur.'
                        : 'Retrait express dès que votre commande passe en prête.',
                  },
                  {
                    icon: 'fa-brands fa-whatsapp',
                    title: 'Confirmation SMS & WhatsApp',
                    desc: 'Recevez votre reçu et suivez chaque étape en direct sur votre téléphone.',
                  },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#FBF9F6] border border-[#EDE6DE]"
                  >
                    <span className="w-9 h-9 rounded-lg bg-[#FBF1E8] text-[#CA6E20] inline-flex items-center justify-center shrink-0">
                      <i className={`${row.icon} text-sm`} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#231A14]">{row.title}</p>
                      <p className="text-xs text-[#6B5B50] mt-0.5 leading-relaxed">{row.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right Panel: Guest Count (dine_in only) & Customer Info */}
          <div className={`${orderType === 'dine_in' ? 'md:col-span-6 lg:col-span-5' : 'md:col-span-6'} bg-white border border-[#EDE6DE] rounded-2xl p-5 sm:p-6 lg:p-7 space-y-5`}>
            <div>
              <h2 className="text-2xl font-black text-[#231A14] tracking-tight">
                {orderType === 'delivery'
                  ? 'Coordonnées de livraison'
                  : orderType === 'takeaway'
                    ? 'Informations de retrait'
                    : 'Combien êtes-vous ?'}
              </h2>
              <p className="text-sm text-[#6B5B50] mt-1.5">
                {orderType === 'delivery'
                  ? 'Renseignez votre nom, téléphone et adresse pour acheminer votre commande.'
                  : orderType === 'takeaway'
                    ? 'Indiquez vos coordonnées pour être prévenu dès que la commande est prête.'
                    : 'La table 3D s’adapte automatiquement au nombre de personnes choisi.'}
              </p>
            </div>

            {orderType === 'dine_in' && (
              <div className="grid grid-cols-4 gap-2.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setNumPeople(n)}
                    className={`min-h-[54px] py-3.5 rounded-xl border text-xl font-black tabular-nums transition-all cursor-pointer ${
                      numPeople === n
                        ? 'bg-[#CA6E20] text-white border-[#CA6E20] shadow-sm'
                        : 'bg-[#FBF9F6] text-[#231A14] border-[#EDE6DE] hover:border-[#CA6E20] hover:bg-white'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#6B5B50] mb-1">
                  {orderType === 'delivery' ? 'Votre nom complet *' : 'Votre nom ou groupe (optionnel)'}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={orderType === 'delivery' ? 'Ex : Brice Ndongo' : 'Ex : Table Invités'}
                  className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#6B5B50] mb-1">
                  {orderType === 'delivery' ? 'Téléphone / WhatsApp livraison *' : 'Téléphone pour le reçu (optionnel)'}
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ex : +237 6XX XX XX XX"
                  className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                />
              </div>
              {orderType === 'delivery' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#6B5B50] mb-1">Quartier</label>
                      <select
                        value={deliveryQuarter}
                        onChange={(e) => setDeliveryQuarter(e.target.value)}
                        className="w-full px-3 py-3 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm bg-white outline-none focus:border-[#CA6E20]"
                      >
                        <option value="Akwa">Akwa</option>
                        <option value="Bonapriso">Bonapriso</option>
                        <option value="Bonamoussadi">Bonamoussadi</option>
                        <option value="Bali">Bali</option>
                        <option value="Bastos">Bastos</option>
                        <option value="Nlongkak">Nlongkak</option>
                        <option value="Biyem-Assi">Biyem-Assi</option>
                        <option value="Autre quartier">Autre quartier</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#6B5B50] mb-1">Repère / adresse</label>
                      <input
                        type="text"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Ex : Face pharmacie, immeuble 2"
                        className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#6B5B50] mb-1">Note au livreur (optionnel)</label>
                    <input
                      type="text"
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder="Ex : Appelez à l’entrée du portail"
                      className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-[#F0D5BC] text-sm outline-none focus:border-[#CA6E20]"
                    />
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleStartOrdering(orderType === 'dine_in' ? numPeople : 1)}
              className="w-full min-h-[52px] py-3.5 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white font-bold text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {orderType === 'dine_in'
                  ? `Passer la commande (${numPeople} pers.)`
                  : 'Choisir mes plats'}
              </span>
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
      <div className="p-4 sm:p-5 border-b border-[#EDE6DE] flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-lg font-black text-[#231A14]">Ma commande</h2>
          <p className="text-xs text-[#6B5B50] font-bold">
            {orderType === 'delivery'
              ? `Livraison · ${deliveryQuarter}`
              : orderType === 'takeaway'
                ? 'À emporter'
                : `Table ${tableId} · ${numPeople} ${numPeople > 1 ? 'convives' : 'convive'}`}{' '}
            · {totalItemsCount} art.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#FBF1E8] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setCartViewMode('guest')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'guest' ? 'bg-white text-[#CA6E20] shadow-xs' : 'text-[#6B5B50]'
            }`}
          >
            Convives
          </button>
          <button
            type="button"
            onClick={() => setCartViewMode('course')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              cartViewMode === 'course' ? 'bg-white text-[#CA6E20] shadow-xs' : 'text-[#6B5B50]'
            }`}
          >
            Services
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-[#6B5B50] p-6">
            <span className="w-14 h-14 rounded-2xl bg-[#FBF1E8] inline-flex items-center justify-center text-2xl text-[#DF8B42] mb-3">
              <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            </span>
            <p className="font-bold text-sm text-[#231A14]">Sélection vide</p>
            <p className="text-xs mt-1">
              Ajoutez des articles pour <span className="font-bold text-[#CA6E20]">Personne {currentPerson}</span>.
            </p>
          </div>
        ) : (
          groupedCart.map(([groupName, group]) => (
            <div key={groupName} className="bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-white border-b border-[#EDE6DE] flex items-center justify-between text-xs font-black">
                <span className="text-[#231A14] inline-flex items-center gap-2">
                  <i
                    className={`fa-solid ${
                      cartViewMode === 'guest' ? 'fa-user text-[#CA6E20]' : 'fa-bell-concierge text-[#1E4E5F]'
                    }`}
                    aria-hidden="true"
                  />
                  {groupName}
                </span>
                <span className="text-[#CA6E20] tabular-nums">{formatMoney(group.total, currency)}</span>
              </div>
              <div className="divide-y divide-[#EDE6DE]">
                {group.items.map(({ item, idx }) => (
                  <div key={`${item.productId}-${idx}`} className="p-3 flex items-start gap-2.5 bg-white">
                    <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#EDE6DE]">
                      <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#231A14] leading-tight truncate">{item.name}</p>
                      <p className="text-xs font-black text-[#1E4E5F] tabular-nums mt-0.5">
                        {formatMoney(item.price * item.quantity, currency)}
                      </p>
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedOptions.map((o) => (
                            <span
                              key={o.name}
                              className="text-[10px] font-bold bg-[#FBF1E8] text-[#A85816] px-1.5 py-0.5 rounded"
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
                        className="w-8 h-8 rounded-lg hover:bg-[#FCEEF1] text-[#A19185] hover:text-[#D1435B] text-xs flex items-center justify-center cursor-pointer"
                        aria-label={`Retirer ${item.name}`}
                      >
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                      </button>
                      <div className="flex items-center gap-1 bg-[#FBF9F6] border border-[#EDE6DE] rounded-xl p-0.5">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(idx)}
                          className="w-8 h-8 rounded-lg hover:bg-[#EDE6DE] text-xs flex items-center justify-center cursor-pointer"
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
                          className="w-8 h-8 rounded-lg bg-[#CA6E20] text-white hover:bg-[#A85816] text-xs flex items-center justify-center cursor-pointer"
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

      <div className="p-4 border-t border-[#EDE6DE] bg-white space-y-3 shrink-0">
        {currentPerson === numPeople && (
          <>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Instruction particulière (ex : allergies, sans piment)..."
              className="w-full px-3 py-2.5 min-h-[42px] rounded-xl border border-[#F0D5BC] text-xs outline-none focus:border-[#CA6E20]"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {availablePayments.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2.5 px-2 min-h-[44px] rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    paymentMethod === m.id
                      ? 'bg-[#FBF1E8] border-[#CA6E20] text-[#964D12]'
                      : 'bg-white border-[#EDE6DE] text-[#6B5B50]'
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
          <div className="flex justify-between text-[#6B5B50]">
            <span>Sous-total</span>
            <span className="font-bold text-[#231A14] tabular-nums">{formatMoney(totals.subtotal, currency)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-[#1E4E5F]">
              <span>Remise ({billingSettings.defaultDiscountRate}%)</span>
              <span className="tabular-nums">- {formatMoney(totals.discount, currency)}</span>
            </div>
          )}
          {billingSettings.vatEnabled && (
            <div className="flex justify-between text-[#6B5B50]">
              <span>
                TVA {billingSettings.vatRate}%{billingSettings.vatIncluded ? ' incl.' : ''}
              </span>
              <span className="tabular-nums">{formatMoney(totals.tax, currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-black pt-1.5 border-t border-[#EDE6DE]">
            <span className="text-[#231A14]">Total</span>
            <span className="text-[#CA6E20] tabular-nums">{formatMoney(totals.total, currency)}</span>
          </div>
        </div>

        <div className="flex gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-3.5 py-3 rounded-xl border border-[#EDE6DE] text-[#6B5B50] hover:text-[#D1435B] hover:border-[#D1435B] transition-colors cursor-pointer"
              aria-label="Vider le panier"
            >
              <i className="fa-regular fa-trash-can" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={currentPerson === numPeople && cart.length === 0}
            onClick={handleNextOrSubmit}
            className="flex-1 py-3.5 px-4 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
    <div className="h-screen flex flex-col bg-[#FBF9F6] overflow-hidden">
      <div className="brand-accent-bar h-1 w-full shrink-0" aria-hidden="true" />

      <header className="bg-white border-b border-[#EDE6DE] px-3 sm:px-5 h-16 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="h-10 min-h-[40px] px-3.5 rounded-xl border border-[#EDE6DE] text-xs sm:text-sm font-bold text-[#231A14] hover:border-[#CA6E20] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
            <span className="hidden sm:inline">Retour</span>
          </button>
          <BrandLogo size="sm" onClick={() => setUserRole('landing')} />
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#EDE6DE] text-xs font-bold text-[#6B5B50] whitespace-nowrap">
            <InstitutionLogo
              logoUrl={effectiveLogoUrl}
              name={billingSettings.institutionName}
              type={activeTenant?.type}
              sizeClass="w-7 h-7"
              roundedClass="rounded-lg"
            />
            <span className="text-[#CA6E20]">
              {orderType === 'delivery'
                ? `Livraison · ${deliveryQuarter}`
                : orderType === 'takeaway'
                  ? 'À emporter'
                  : `Table ${tableId}`}
            </span>
            {orderType === 'dine_in' && (
              <>
                <span>·</span>
                <span>
                  Convive <span className="text-[#231A14] tabular-nums">{currentPerson}/{numPeople}</span>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="relative flex-1 max-w-sm hidden sm:block">
          <i className="fa-solid fa-magnifying-glass text-[#A19185] text-xs absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher dans la carte..."
            className="w-full pl-9 pr-3 py-2.5 min-h-[42px] rounded-xl bg-[#FBF3EC] text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#CA6E20]/20 border border-transparent focus:border-[#CA6E20]"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Bouton privé : uniquement MES commandes de cette session */}
          {mySessionOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setMyOrdersModalOpen(true)}
              className="px-3.5 py-2 min-h-[42px] rounded-xl bg-[#E8F1F4] text-[#153A47] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:bg-[#CCE1E8] transition-colors"
            >
              <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
              <span className="hidden sm:inline">Mes commandes</span>
              <span className="tabular-nums">({mySessionOrders.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="md:hidden px-3.5 py-2 min-h-[42px] rounded-xl bg-[#CA6E20] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            <span className="tabular-nums">{totalItemsCount}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6 space-y-5">
          {/* Guest Stepper - Private to dine-in table only */}
          {orderType === 'dine_in' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {Array.from({ length: numPeople }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPerson(p)}
                  className={`px-4 py-2 min-h-[42px] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    currentPerson === p
                      ? 'bg-[#231A14] text-white shadow-xs'
                      : 'bg-white border border-[#EDE6DE] text-[#6B5B50] hover:border-[#CA6E20]'
                  }`}
                >
                  <i className="fa-solid fa-user text-[10px]" aria-hidden="true" />
                  Personne {p}
                </button>
              ))}
            </div>
          )}

          <div className="sm:hidden relative w-full">
            <i className="fa-solid fa-magnifying-glass text-[#A19185] text-xs absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher dans la carte..."
              className="w-full pl-8 pr-3 py-2.5 min-h-[42px] rounded-xl bg-white border border-[#EDE6DE] text-sm outline-none focus:border-[#CA6E20]"
            />
          </div>

          {/* Categories Strip + Compact 3D / Grille Switch */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 flex-1 min-w-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat.key;
                return (
                  <motion.button
                    key={cat.key}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`relative px-4 py-2 min-h-[42px] rounded-full text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'text-white'
                        : 'bg-white text-[#6B5B50] border border-[#EDE6DE] hover:border-[#CA6E20] hover:text-[#231A14]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="client-menu-cat-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#CA6E20] shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <i
                      className={`${cat.icon} text-[11px] relative z-10 ${active ? 'text-white' : 'text-[#CA6E20]'}`}
                      aria-hidden="true"
                    />
                    <span className="relative z-10 whitespace-nowrap">{cat.label}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-[#EDE6DE] rounded-full self-start sm:self-auto shrink-0">
              {(
                [
                  { id: '3d', label: 'Carte 3D', icon: 'fa-solid fa-cube' },
                  { id: 'grid', label: 'Grille', icon: 'fa-solid fa-table-cells-large' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMenuViewMode(m.id)}
                  className={`relative px-3.5 py-2 min-h-[40px] rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    menuViewMode === m.id ? 'text-white' : 'text-[#6B5B50] hover:text-[#231A14]'
                  }`}
                >
                  {menuViewMode === m.id && (
                    <motion.span
                      layoutId="client-menu-view-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#231A14]"
                      aria-hidden="true"
                    />
                  )}
                  <i className={`${m.icon} text-[10px] relative z-10`} aria-hidden="true" />
                  <span className="relative z-10">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#EDE6DE] rounded-2xl py-16 text-center text-[#6B5B50]">
              <i className="fa-solid fa-magnifying-glass text-3xl mb-3 opacity-30" aria-hidden="true" />
              <p className="font-bold text-sm text-[#231A14]">Aucun article trouvé</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="mt-2 text-xs font-bold text-[#CA6E20] hover:underline cursor-pointer"
              >
                Afficher toute la carte
              </button>
            </div>
          ) : menuViewMode === '3d' ? (
            <div className="pb-8">
              <Menu3DShowcase
                institutionName={billingSettings.institutionName}
                logoUrl={effectiveLogoUrl}
                tenantType={activeTenant?.type}
                tagline={billingSettings.tagline}
                products={filteredProducts}
                currency={currency}
                onSelectProduct={handleProductClick}
                onDragStateChange={setDraggingProduct}
              />
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20 md:pb-6"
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
                    className={`group text-left bg-white border border-[#EDE6DE] rounded-2xl overflow-hidden transition-all duration-150 flex flex-col ${
                      outOfStock
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:border-[#CA6E20] hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FBF3EC]">
                      <DishImage
                        src={product.image}
                        alt={product.name}
                        category={product.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {product.badge && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-[#CA6E20] text-white text-[10px] font-black">
                          {product.badge}
                        </span>
                      )}
                      {outOfStock && (
                        <span className="absolute inset-0 bg-[#231A14]/50 text-white text-xs font-black flex items-center justify-center">
                          Indisponible
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <h3 className="text-sm font-black text-[#231A14] leading-snug line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-[#6B5B50] mt-1 line-clamp-2 flex-1">
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#FBF1E8]">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-black text-[#CA6E20] tabular-nums">
                            {formatMoney(product.price, currency)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-[#A19185] line-through tabular-nums">
                              {formatMoney(product.originalPrice, currency)}
                            </span>
                          )}
                        </div>
                        <span className="w-8 h-8 rounded-lg bg-[#FBF1E8] text-[#CA6E20] group-hover:bg-[#CA6E20] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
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

        <aside
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (!isCartDropActive) setIsCartDropActive(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsCartDropActive(false);
            }
          }}
          onDrop={handleCartDrop}
          className={`hidden md:flex md:w-[305px] lg:w-[350px] xl:w-[385px] border-l flex-col shrink-0 transition-all duration-200 relative ${
            isCartDropActive
              ? 'bg-[#FBF1E8] border-[#CA6E20] ring-2 ring-inset ring-[#CA6E20]'
              : draggingProduct
                ? 'bg-[#FFF9F2] border-[#DF8B42]'
                : 'bg-white border-[#EDE6DE]'
          }`}
        >
          {(draggingProduct || isCartDropActive) && (
            <div className="mx-4 mt-3 px-3 py-2 rounded-xl border border-dashed border-[#CA6E20] bg-white text-center text-xs font-bold text-[#964D12] pointer-events-none shrink-0">
              <i className="fa-solid fa-arrow-down mr-1.5" aria-hidden="true" />
              {isCartDropActive ? 'Relâchez pour ajouter à Ma commande' : `Déposez « ${draggingProduct?.name} » ici`}
            </div>
          )}
          {dropAddedName && (
            <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-[#1E4E5F] text-white text-xs font-bold text-center shrink-0">
              <i className="fa-solid fa-check mr-1.5" aria-hidden="true" />
              {dropAddedName} ajouté à la commande
            </div>
          )}
          {CartPanelContent}
        </aside>
      </div>

      {/* Compact Sticky Bottom Cart Bar for phones (< md) */}
      {cart.length > 0 && !mobileCartOpen && (
        <div className="md:hidden fixed bottom-3 inset-x-3 z-40">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-[#CA6E20] text-white shadow-xl flex items-center justify-between gap-3 font-bold text-sm cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-white/20 text-xs font-black inline-flex items-center justify-center tabular-nums">
                {totalItemsCount}
              </span>
              <span>Voir ma commande</span>
            </span>
            <span className="font-black tabular-nums">{formatMoney(totals.total, currency)}</span>
          </button>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      <AnimatePresence>
        {mobileCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileCartOpen(false)}
            className="md:hidden fixed inset-0 z-50 bg-[#231A14]/45 flex justify-end"
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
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
                  className="w-10 h-10 rounded-lg hover:bg-[#FBF1E8] flex items-center justify-center text-[#231A14] cursor-pointer"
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
          onClick={() => setMyOrdersModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#231A14]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#F0D5BC] max-h-[88vh] flex flex-col my-auto"
          >
            <div className="px-5 py-4 border-b border-[#EDE6DE] flex items-center justify-between">
              <h3 className="text-base font-black text-[#231A14]">Suivi de vos commandes</h3>
              <button
                type="button"
                onClick={() => setMyOrdersModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#FBF1E8] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {mySessionOrders.map((ord) => {
                const st = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                const pMeta = PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.unpaid;
                return (
                  <div key={ord.id} className="border border-[#EDE6DE] rounded-xl p-4 space-y-2.5 bg-[#FBF9F6]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-[#231A14] tabular-nums">#{ord.id}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${pMeta.className}`}>
                          {pMeta.label}
                        </span>
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${st.className}`}>
                          {st.label}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-[#6B5B50]">
                      {ord.items.reduce((s, i) => s + i.quantity, 0)} articles ·{' '}
                      <span className="font-black text-[#CA6E20] tabular-nums">{formatMoney(ord.total, currency)}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ord.orderType === 'delivery' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMyOrdersModalOpen(false);
                            setDeliveryModalOrder(ord);
                          }}
                          className="flex-1 py-2 rounded-lg bg-[#CA6E20] hover:bg-[#A85816] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <i className="fa-solid fa-motorcycle" aria-hidden="true" />
                          Suivi livraison
                        </button>
                      )}
                      {ord.paymentStatus === 'unpaid' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMyOrdersModalOpen(false);
                            setPaymentModalOrder(ord);
                          }}
                          className="flex-1 py-2 rounded-lg bg-[#1E4E5F] hover:bg-[#153A47] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <i className="fa-solid fa-qrcode" aria-hidden="true" />
                          Payer (OM / MoMo / Carte)
                        </button>
                      )}
                    </div>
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
          onClick={() => setOptionProduct(null)}
          className="fixed inset-0 z-50 bg-[#231A14]/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-[#F0D5BC] max-h-[88vh] flex flex-col my-auto"
          >
            {/* Fixed top image header */}
            <div className="relative h-40 sm:h-44 bg-[#FBF3EC] shrink-0">
              <DishImage
                src={optionProduct.image}
                alt={optionProduct.name}
                category={optionProduct.category}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setOptionProduct(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#231A14] flex items-center justify-center shadow-md cursor-pointer"
                aria-label="Fermer"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <h3 className="text-xl font-black text-[#231A14]">{optionProduct.name}</h3>
                <p className="text-xs text-[#6B5B50] mt-1">{optionProduct.description}</p>
                <p className="text-base font-black text-[#CA6E20] mt-2 tabular-nums">
                  {formatMoney(optionProduct.price, currency)} · Personne {currentPerson}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-black text-[#231A14]">Personnaliser (optionnel)</p>
                {optionProduct.options?.map((opt) => {
                  const active = chosenOptions.some((o) => o.name === opt.name);
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => toggleOption(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FBF1E8] border-[#CA6E20] text-[#964D12] font-bold'
                          : 'bg-white border-[#EDE6DE] text-[#231A14] hover:border-[#CA6E20]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <i
                          className={`fa-solid ${active ? 'fa-square-check text-[#CA6E20]' : 'fa-regular fa-square text-[#A19185]'}`}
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
            </div>

            {/* Sticky footer button always visible */}
            <div className="p-4 sm:p-5 border-t border-[#EDE6DE] bg-white shrink-0">
              <button
                type="button"
                onClick={confirmAddWithOptions}
                className="w-full py-3.5 rounded-xl bg-[#CA6E20] hover:bg-[#A85816] text-white font-bold text-sm transition-colors cursor-pointer"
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
          onPayNow={() => {
            const ord = receiptOrder;
            closeReceipt();
            setPaymentModalOrder(ord);
          }}
          title="Commande transmise avec succès"
          actionLabel="Nouvelle commande"
          printedBy={orderType === 'delivery' ? 'Client · Livraison' : `Client · Table ${tableId}`}
        />
      )}

      {paymentModalOrder && (
        <PaymentModal
          order={
            orders.find((o) => o.id === paymentModalOrder.id) || paymentModalOrder
          }
          onClose={() => setPaymentModalOrder(null)}
        />
      )}

      {deliveryModalOrder && (
        <DeliveryTrackerModal
          order={
            orders.find((o) => o.id === deliveryModalOrder.id) || deliveryModalOrder
          }
          institutionName={billingSettings.institutionName}
          logoUrl={effectiveLogoUrl}
          currency={currency}
          onClose={() => setDeliveryModalOrder(null)}
          onPayNow={() => {
            const ord = orders.find((o) => o.id === deliveryModalOrder.id) || deliveryModalOrder;
            setDeliveryModalOrder(null);
            setPaymentModalOrder(ord);
          }}
        />
      )}
    </div>
  );
}
