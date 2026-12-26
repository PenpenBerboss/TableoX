'use client';

import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { Product, ProductOption, TenantType } from '@/store/useStore';
import { formatMoney } from '@/lib/format';
import DishImage from '@/components/DishImage';
import InstitutionLogo from '@/components/InstitutionLogo';

interface Menu3DShowcaseProps {
  institutionName: string;
  logoUrl?: string;
  tenantType?: TenantType;
  tagline?: string;
  products: Product[];
  currency: string;
  onSelectProduct: (product: Product) => void;
  onDragStateChange?: (product: Product | null) => void;
}

const SPRING_FLUTTER = { type: 'spring' as const, stiffness: 320, damping: 28, mass: 0.85 };
const EASE_SILK: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Tactile 3D ceramic porcelain plate with lightweight GPU-friendly spring tilt,
 * clean radial contact shadow (no expensive CSS blur filters), and orbiting option chips.
 */
function FloatingPlate3D({
  product,
  currency,
  sizeClass = 'w-36 h-36 sm:w-44 sm:h-44 xl:w-48 xl:h-48',
  onClick,
  onDragStateChange,
  tiltIntensity = 12,
  priority = false,
}: {
  product: Product;
  currency: string;
  sizeClass?: string;
  onClick: () => void;
  onDragStateChange?: (product: Product | null) => void;
  tiltIntensity?: number;
  priority?: boolean;
}) {
  const plateRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const smoothX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const smoothY = useSpring(rawY, { stiffness: 260, damping: 24 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [tiltIntensity, -tiltIntensity]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-tiltIntensity, tiltIntensity]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    const el = plateRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const outOfStock = product.stock <= 0;
  const optionOrbs: ProductOption[] = (product.options || []).slice(0, 4);

  const getOrbCoords = (idx: number, total: number): { left: string; top: string; isBottom: boolean } => {
    const presets: Record<number, number[]> = {
      1: [-45],
      2: [-45, 135],
      3: [-90, 30, 150],
      4: [-45, 45, 135, 225],
    };
    const angles = presets[total] || Array.from({ length: total }, (_, i) => -90 + (360 / total) * i);
    const deg = angles[idx] ?? (-90 + idx * 90);
    const rad = (deg * Math.PI) / 180;
    const radiusPct = 56;
    const x = 50 + Math.cos(rad) * radiusPct;
    const y = 50 + Math.sin(rad) * radiusPct;
    return { left: `${x.toFixed(2)}%`, top: `${y.toFixed(2)}%`, isBottom: Math.sin(rad) > 0.25 };
  };

  const getOptionIcon = (name: string): string => {
    const n = name.toLowerCase();
    if (n.includes('piment') || n.includes('épic') || n.includes('epic') || n.includes('chili')) return 'fa-solid fa-pepper-hot';
    if (n.includes('sauce') || n.includes('poivre') || n.includes('mayo')) return 'fa-solid fa-droplet';
    if (n.includes('fromage') || n.includes('cheese')) return 'fa-solid fa-cheese';
    if (n.includes('plantain') || n.includes('frite') || n.includes('garniture') || n.includes('extra')) return 'fa-solid fa-plus';
    if (n.includes('citron') || n.includes('menthe') || n.includes('gingembre')) return 'fa-solid fa-lemon';
    return 'fa-solid fa-utensils';
  };

  return (
    <div
      style={prefersReducedMotion ? undefined : { perspective: 900 }}
      draggable={!outOfStock}
      onDragStart={(e) => {
        if (outOfStock) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('application/tableox-product', product.id);
        e.dataTransfer.setData('text/plain', product.id);
        e.dataTransfer.effectAllowed = 'copy';
        onDragStateChange?.(product);
      }}
      onDragEnd={() => onDragStateChange?.(null)}
      className={`shrink-0 relative flex items-center justify-center ${
        optionOrbs.length > 0 ? 'p-6 sm:p-7' : 'p-2'
      }`}
    >
      <div className={`relative ${sizeClass} flex items-center justify-center`}>
        {/* Soft radial contact gradient (no CSS blur filter overhead) */}
        <div
          aria-hidden="true"
          className={`absolute ${sizeClass} rounded-full pointer-events-none translate-y-3.5 scale-95 opacity-35`}
          style={{
            background:
              'radial-gradient(circle, rgba(20, 22, 43, 0.34) 0%, rgba(71, 74, 240, 0.1) 52%, transparent 74%)',
          }}
        />

        <motion.button
          ref={plateRef}
          type="button"
          disabled={outOfStock}
          onClick={onClick}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformStyle: 'preserve-3d',
                }
          }
          initial={priority || prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          whileHover={outOfStock || prefersReducedMotion ? undefined : { scale: 1.04, y: -4 }}
          whileTap={outOfStock ? undefined : { scale: 0.96 }}
          transition={SPRING_FLUTTER}
          aria-label={`Choisir ${product.name}`}
          className={`group relative ${sizeClass} rounded-full p-2.5 sm:p-3 bg-gradient-to-br from-[#FFFFFF] via-[#F6F7FC] to-[#DFE3F0] border border-white/90 shadow-[0_18px_32px_-12px_rgba(20, 22, 43,0.22),0_4px_10px_-2px_rgba(20, 22, 43,0.08),inset_0_2px_6px_rgba(255,255,255,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#474AF0] ${
            outOfStock ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {optionOrbs.length > 0 && (
            <span
              aria-hidden="true"
              className="absolute -inset-3 rounded-full border border-dashed border-[#A8ACFA]/85 pointer-events-none"
            />
          )}

          {/* Inner porcelain recess rim */}
          <div
            style={prefersReducedMotion ? undefined : { transform: 'translateZ(14px)' }}
            className="relative w-full h-full rounded-full overflow-hidden ring-1 ring-black/5 bg-[#F1F3FF] shadow-[inset_0_4px_12px_rgba(20, 22, 43,0.14)]"
          >
            <DishImage
              src={product.image}
              alt={product.name}
              category={product.category}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none opacity-65 group-hover:opacity-90 transition-opacity duration-300"
              style={{
                background: 'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.24), transparent 58%)',
              }}
            />
          </div>

          {outOfStock && (
            <span
              style={prefersReducedMotion ? undefined : { transform: 'translateZ(24px)' }}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-[#14162B]/45 text-white text-xs font-black tracking-wide"
            >
              Épuisé
            </span>
          )}
        </motion.button>

        {/* Orbiting option orbs symmetrically placed around circular plate */}
        {optionOrbs.map((opt, idx) => {
          const pos = getOrbCoords(idx, optionOrbs.length);
          const iconClass = getOptionIcon(opt.name);
          return (
            <div
              key={opt.name}
              style={{ left: pos.left, top: pos.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <button
                type="button"
                disabled={outOfStock}
                onClick={(e) => {
                  e.stopPropagation();
                  onClick();
                }}
                title={`${opt.name} (${opt.price > 0 ? `+${formatMoney(opt.price, currency)}` : 'Inclus'})`}
                aria-label={`Option ${opt.name} pour ${product.name}`}
                className="group/orb relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border-2 border-[#CFD2FB] hover:border-[#474AF0] active:scale-95 shadow-[0_8px_16px_-6px_rgba(20, 22, 43,0.2)] flex flex-col items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-110"
              >
                <i className={`${iconClass} text-[11px] sm:text-xs text-[#474AF0]`} aria-hidden="true" />
                <span className="text-[7px] font-black text-[#0F9B8E] leading-none mt-0.5 tabular-nums">
                  {opt.price > 0 ? '+' : '0'}
                </span>
                <span
                  className={`pointer-events-none opacity-0 group-hover/orb:opacity-100 transition-opacity absolute ${
                    pos.isBottom ? '-top-7' : '-bottom-7'
                  } left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#14162B] text-white text-[9px] font-bold whitespace-nowrap shadow-md z-30`}
                >
                  {opt.name}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Floating 3D bottle / drink card without blur filters.
 */
function FloatingDrink3D({
  product,
  onClick,
  onDragStateChange,
  subtitle,
}: {
  product: Product;
  onClick: () => void;
  onDragStateChange?: (product: Product | null) => void;
  subtitle?: string;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [9, -9]), { stiffness: 240, damping: 24 });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-9, 9]), { stiffness: 240, damping: 24 });
  const outOfStock = product.stock <= 0;

  return (
    <div
      style={prefersReducedMotion ? undefined : { perspective: 850 }}
      draggable={!outOfStock}
      onDragStart={(e) => {
        if (outOfStock) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('application/tableox-product', product.id);
        e.dataTransfer.setData('text/plain', product.id);
        e.dataTransfer.effectAllowed = 'copy';
        onDragStateChange?.(product);
      }}
      onDragEnd={() => onDragStateChange?.(null)}
      className="relative flex items-center justify-center shrink-0"
    >
      <div
        aria-hidden="true"
        className="absolute -bottom-3 w-36 h-8 rounded-full opacity-30 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(15, 155, 142, 0.42) 0%, transparent 72%)' }}
      />
      <motion.button
        ref={ref}
        type="button"
        disabled={outOfStock}
        onClick={onClick}
        onPointerMove={(e) => {
          if (prefersReducedMotion || !ref.current || e.pointerType === 'touch') return;
          const r = ref.current.getBoundingClientRect();
          rawX.set((e.clientX - r.left) / r.width - 0.5);
          rawY.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          rawX.set(0);
          rawY.set(0);
        }}
        style={prefersReducedMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        whileHover={outOfStock || prefersReducedMotion ? undefined : { y: -4, scale: 1.03 }}
        whileTap={outOfStock ? undefined : { scale: 0.97 }}
        transition={SPRING_FLUTTER}
        aria-label={`Choisir ${product.name}`}
        className={`group relative w-36 sm:w-44 xl:w-48 aspect-[3/4] rounded-[26px] p-2 bg-gradient-to-br from-white via-[#F6F7FC] to-[#E6E9FB] shadow-[0_22px_40px_-16px_rgba(20, 22, 43,0.2),inset_0_2px_6px_rgba(255,255,255,0.95)] border border-white ${
          outOfStock ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(16px)' }}
          className="relative w-full h-full rounded-[20px] overflow-hidden bg-[#EEF0FF]"
        >
          <DishImage
            src={product.image}
            alt={product.name}
            category={product.category}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#14162B]/72 via-[#14162B]/20 to-transparent"
          />
          <div className="absolute bottom-3 left-3 right-3 text-left">
            {subtitle && (
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5EDAD0] leading-tight mb-0.5 truncate">
                {subtitle}
              </span>
            )}
            <span className="block text-white text-xs font-bold leading-tight line-clamp-2">
              {product.name}
            </span>
          </div>
          {outOfStock && (
            <span className="absolute inset-0 flex items-center justify-center bg-[#14162B]/45 text-white text-xs font-black tracking-wide">
              Épuisé
            </span>
          )}
        </div>
      </motion.button>
    </div>
  );
}

const CELLAR_CATEGORIES = new Set(['vins', 'champagnes', 'spiritueux']);
const DRINK_ONLY_CATEGORIES = new Set(['drink', 'cocktails']);

export default function Menu3DShowcase({
  institutionName,
  logoUrl,
  tenantType,
  tagline,
  products,
  currency,
  onSelectProduct,
  onDragStateChange,
}: Menu3DShowcaseProps) {
  const isCellarTenant = tenantType === 'wine_cellar';

  const dishProducts = products.filter(
    (p) =>
      p.ticketType !== 'BOT' &&
      !CELLAR_CATEGORIES.has(p.category) &&
      !DRINK_ONLY_CATEGORIES.has(p.category)
  );
  const cellarProducts = products.filter((p) => CELLAR_CATEGORIES.has(p.category));
  const barDrinkProducts = products.filter(
    (p) =>
      !CELLAR_CATEGORIES.has(p.category) &&
      (p.ticketType === 'BOT' || DRINK_ONLY_CATEGORIES.has(p.category))
  );

  // When a wine cellar is active or the user filtered exclusively on cellar items, lead with bottle spreads
  const leadWithCellar = isCellarTenant || (dishProducts.length === 0 && cellarProducts.length > 0);
  const onlyBarDrinks =
    dishProducts.length === 0 && cellarProducts.length === 0 && barDrinkProducts.length > 0;
  const featuredDrink = barDrinkProducts[0] || cellarProducts[0] || null;

  const renderBottleSpread = (product: Product, index: number) => {
    const isReversed = index % 2 === 1;
    const outOfStock = product.stock <= 0;
    const hasOptions = Boolean(product.options && product.options.length > 0);
    const metaLine = [product.vintage, product.origin, product.servingTemp, product.format]
      .filter(Boolean)
      .join(' · ');

    return (
      <motion.article
        key={product.id}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.12), ease: EASE_SILK }}
        className={`flex flex-col ${
          isReversed ? 'lg:flex-row-reverse' : 'lg:flex-row'
        } items-center gap-6 lg:gap-10 max-w-4xl mx-auto ${
          isReversed ? 'lg:ml-auto lg:mr-0' : 'lg:mr-auto lg:ml-0'
        }`}
      >
        <FloatingDrink3D
          product={product}
          subtitle={product.vintage || product.origin}
          onClick={() => onSelectProduct(product)}
          onDragStateChange={onDragStateChange}
        />

        <div
          className={`flex-1 min-w-0 text-center ${
            isReversed ? 'lg:text-right' : 'lg:text-left'
          } space-y-2`}
        >
          {product.badge && (
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#0F9B8E]">
              {product.badge}
            </p>
          )}

          <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-[#14162B] tracking-tight leading-snug">
            {product.name}
          </h3>

          {metaLine && (
            <p className="text-xs font-semibold text-[#474AF0]">
              {metaLine}
            </p>
          )}

          {product.description && (
            <p
              className={`text-xs sm:text-sm text-[#5A607F] leading-relaxed max-w-sm mx-auto ${
                isReversed ? 'lg:ml-auto lg:mr-0' : 'lg:mx-0'
              }`}
            >
              {product.description}
            </p>
          )}

          {hasOptions && (
            <div
              className={`pt-1 flex flex-wrap items-center justify-center ${
                isReversed ? 'lg:justify-end' : 'lg:justify-start'
              } gap-1.5`}
            >
              {product.options?.slice(0, 4).map((opt) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="px-2.5 py-1 min-h-[30px] rounded-full bg-[#F6F7FC] border border-[#E2E5F0] hover:border-[#474AF0] text-[10px] font-bold text-[#5A607F] hover:text-[#474AF0] cursor-pointer transition-colors"
                >
                  {opt.name} {opt.price > 0 ? `(+${formatMoney(opt.price, currency)})` : ''}
                </button>
              ))}
            </div>
          )}

          <div
            className={`pt-2.5 flex items-center justify-center ${
              isReversed ? 'lg:justify-end' : 'lg:justify-start'
            } gap-4`}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-black text-[#14162B] tabular-nums">
                {formatMoney(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-xs text-[#949AB5] line-through tabular-nums">
                  {formatMoney(product.originalPrice, currency)}
                </span>
              )}
            </div>

            <motion.button
              type="button"
              disabled={outOfStock}
              whileHover={outOfStock ? undefined : { scale: 1.03 }}
              whileTap={outOfStock ? undefined : { scale: 0.95 }}
              transition={SPRING_FLUTTER}
              onClick={() => onSelectProduct(product)}
              className="px-4 py-2 min-h-[40px] rounded-full bg-[#EEF0FF] hover:bg-[#474AF0] text-[#2B2EC0] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
              <span>{outOfStock ? 'Épuisé' : hasOptions ? 'Service & options' : 'Ajouter'}</span>
            </motion.button>
          </div>
        </div>
      </motion.article>
    );
  };

  const renderPlateSpread = (product: Product, index: number) => {
    const isReversed = index % 2 === 1;
    const outOfStock = product.stock <= 0;
    const hasOptions = Boolean(product.options && product.options.length > 0);
    return (
      <motion.article
        key={product.id}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.12), ease: EASE_SILK }}
        className={`flex flex-col ${
          isReversed ? 'lg:flex-row-reverse' : 'lg:flex-row'
        } items-center gap-5 lg:gap-9 max-w-4xl mx-auto ${
          isReversed ? 'lg:ml-auto lg:mr-0' : 'lg:mr-auto lg:ml-0'
        }`}
      >
        <FloatingPlate3D
          product={product}
          currency={currency}
          sizeClass="w-36 h-36 sm:w-44 sm:h-44 xl:w-48 xl:h-48"
          onClick={() => onSelectProduct(product)}
          onDragStateChange={onDragStateChange}
          priority={index < 2}
        />

        <div
          className={`flex-1 min-w-0 text-center ${
            isReversed ? 'lg:text-right' : 'lg:text-left'
          } space-y-2`}
        >
          {product.badge && (
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#0F9B8E]">
              {product.badge}
            </p>
          )}

          <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-[#14162B] tracking-tight leading-snug">
            {product.name}
          </h3>

          {product.description && (
            <p
              className={`text-xs sm:text-sm text-[#5A607F] leading-relaxed max-w-sm mx-auto ${
                isReversed ? 'lg:ml-auto lg:mr-0' : 'lg:mx-0'
              }`}
            >
              {product.description}
            </p>
          )}

          {hasOptions && (
            <div
              className={`pt-1 flex flex-wrap items-center justify-center ${
                isReversed ? 'lg:justify-end' : 'lg:justify-start'
              } gap-1.5`}
            >
              {product.options?.slice(0, 4).map((opt) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="px-2.5 py-1 min-h-[30px] rounded-full bg-[#F6F7FC] border border-[#E2E5F0] hover:border-[#474AF0] text-[10px] font-bold text-[#5A607F] hover:text-[#474AF0] cursor-pointer transition-colors"
                >
                  {opt.name} {opt.price > 0 ? `(+${formatMoney(opt.price, currency)})` : ''}
                </button>
              ))}
            </div>
          )}

          <div
            className={`pt-2.5 flex items-center justify-center ${
              isReversed ? 'lg:justify-end' : 'lg:justify-start'
            } gap-4`}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-black text-[#14162B] tabular-nums">
                {formatMoney(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-xs text-[#949AB5] line-through tabular-nums">
                  {formatMoney(product.originalPrice, currency)}
                </span>
              )}
            </div>

            <motion.button
              type="button"
              disabled={outOfStock}
              whileHover={outOfStock ? undefined : { scale: 1.03 }}
              whileTap={outOfStock ? undefined : { scale: 0.95 }}
              transition={SPRING_FLUTTER}
              onClick={() => onSelectProduct(product)}
              className="px-4 py-2 min-h-[40px] rounded-full bg-[#EEF0FF] hover:bg-[#474AF0] text-[#2B2EC0] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
              <span>{outOfStock ? 'Épuisé' : hasOptions ? 'Personnaliser' : 'Ajouter'}</span>
            </motion.button>
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <div className="relative bg-white rounded-[28px] border border-[#DBDEFD] shadow-[0_20px_50px_-30px_rgba(20, 22, 43,0.1)] overflow-x-clip pb-12">
      {/* Subtle ambient paper lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 rounded-t-[28px]"
        style={{
          background:
            'radial-gradient(ellipse 60% 80% at 88% 0%, rgba(71, 74, 240,0.08), transparent 68%), radial-gradient(ellipse 45% 60% at 10% 10%, rgba(15, 155, 142,0.05), transparent 65%)',
        }}
      />

      {/* === EDITORIAL MASTHEAD WITH BESPOKE INSTITUTION LOGO === */}
      <div className="relative px-5 sm:px-8 lg:px-11 pt-7 sm:pt-9 pb-7 sm:pb-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_SILK }}
          className="max-w-md z-10"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#474AF0] mb-1.5">
            {isCellarTenant ? 'Cave & Dégustation' : 'La Carte'}
          </p>
          <h2 className="text-[clamp(1.65rem,3.2vw,2.6rem)] font-black text-[#14162B] leading-[1.06] tracking-tight">
            {institutionName || 'Établissement'}
          </h2>
          <p className="text-xs sm:text-sm text-[#5A607F] mt-2 leading-relaxed max-w-sm">
            {tagline ||
              (isCellarTenant
                ? 'Grands crus, champagnes et whiskies rares servis à température idéale en cave ou en salon.'
                : 'Des assiettes préparées minute, présentées avec légèreté pour éveiller chaque envie.')}
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-3 text-[11px] font-bold text-[#7F85A3]">
            <span className="inline-flex items-center gap-1.5">
              <i className="fa-solid fa-hand-pointer text-[#474AF0]" aria-hidden="true" />
              {isCellarTenant
                ? 'Glissez une bouteille sur « Ma commande » ou choisissez votre service (verre, bouteille, carafage)'
                : 'Glissez un article sur « Ma commande » ou touchez les cercles d’options'}
            </span>
          </div>
        </motion.div>

        {/* Custom Institution Logo Emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: EASE_SILK }}
          className="shrink-0 flex items-center justify-center sm:pr-1"
        >
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 lg:w-36 lg:h-36 rounded-[24px] bg-white border border-[#CFD2FB] shadow-[0_16px_36px_-14px_rgba(20, 22, 43,0.12)] p-2 flex items-center justify-center">
            <InstitutionLogo
              logoUrl={logoUrl}
              name={institutionName || 'Établissement'}
              type={tenantType}
              sizeClass="w-full h-full"
              roundedClass="rounded-[18px]"
              className="border-0"
            />
          </div>
        </motion.div>
      </div>

      {/* Whisper thin divider */}
      <div className="mx-5 sm:mx-8 lg:mx-11 h-px bg-gradient-to-r from-[#D5D8FC] via-[#EEF0FF] to-transparent" />

      {/* === PRIMARY SHOWCASE SPREADS === */}
      {leadWithCellar ? (
        <>
          {cellarProducts.length > 0 && (
            <div className="px-5 sm:px-8 lg:px-11 pt-7 sm:pt-9 space-y-10 lg:space-y-14">
              {cellarProducts.map((product, index) => renderBottleSpread(product, index))}
            </div>
          )}

          {dishProducts.length > 0 && (
            <section className="mt-12 sm:mt-14 pt-9 mx-5 sm:mx-8 lg:mx-11 border-t border-[#EAECFF] space-y-10">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0F9B8E]">
                  Gastronomie & Dégustation
                </p>
                <h3 className="text-xl sm:text-2xl font-black text-[#14162B] mt-1 tracking-tight">
                  Accords & Mets
                </h3>
              </div>
              <div className="space-y-10 lg:space-y-14">
                {dishProducts.map((product, index) => renderPlateSpread(product, index))}
              </div>
            </section>
          )}
        </>
      ) : onlyBarDrinks ? (
        <div className="px-5 sm:px-8 lg:px-11 pt-7 sm:pt-9 space-y-10 lg:space-y-14">
          {barDrinkProducts.map((product, index) => renderBottleSpread(product, index))}
        </div>
      ) : (
        <>
          {dishProducts.length > 0 && (
            <div className="px-5 sm:px-8 lg:px-11 pt-7 sm:pt-9 space-y-10 lg:space-y-14">
              {dishProducts.map((product, index) => renderPlateSpread(product, index))}
            </div>
          )}

          {/* === DEDICATED WINE & WHISKY CELLAR SECTION INSIDE RESTAURANTS / BARS === */}
          {cellarProducts.length > 0 && (
            <section className="mt-12 sm:mt-14 pt-9 mx-5 sm:mx-8 lg:mx-11 border-t border-[#EAECFF] space-y-9">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#474AF0]">
                    Cave & Spiritueux
                  </p>
                  <h3 className="text-xl sm:text-2xl font-black text-[#14162B] mt-1 tracking-tight">
                    Vins, Champagnes & Whiskies
                  </h3>
                </div>
                <p className="text-xs text-[#5A607F]">
                  Service au verre ou à la bouteille avec options de carafage
                </p>
              </div>
              <div className="space-y-10 lg:space-y-12">
                {cellarProducts.map((product, index) => renderBottleSpread(product, index))}
              </div>
            </section>
          )}
        </>
      )}

      {/* === EDITORIAL DRINKS & COCKTAILS SPREAD === */}
      {!onlyBarDrinks && barDrinkProducts.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: EASE_SILK }}
          className="mt-12 sm:mt-14 pt-9 mx-5 sm:mx-8 lg:mx-11 border-t border-[#EAECFF] flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10"
        >
          <div className="flex-1 w-full max-w-md space-y-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0F9B8E]">
                Bar & Fraîcheurs
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-[#14162B] mt-1 tracking-tight">
                Boissons & Signatures
              </h3>
            </div>

            <ul className="space-y-2.5">
              {barDrinkProducts.map((drink) => (
                <li key={drink.id}>
                  <button
                    type="button"
                    disabled={drink.stock <= 0}
                    onClick={() => onSelectProduct(drink)}
                    className="group w-full min-h-[44px] flex items-center gap-3 text-left py-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <span className="text-sm font-bold text-[#14162B] group-hover:text-[#474AF0] transition-colors truncate">
                      {drink.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex-1 border-b border-dotted border-[#A8ACFA] min-w-[20px] translate-y-[-2px]"
                    />
                    <span className="text-sm font-black text-[#14162B] tabular-nums whitespace-nowrap">
                      {formatMoney(drink.price, currency)}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#EEF0FF] group-hover:bg-[#0F9B8E] text-[#474AF0] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
                      <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {featuredDrink && (
            <div className="shrink-0">
              <FloatingDrink3D
                product={featuredDrink}
                onClick={() => onSelectProduct(featuredDrink)}
                onDragStateChange={onDragStateChange}
              />
            </div>
          )}
        </motion.section>
      )}
    </div>
  );
}
