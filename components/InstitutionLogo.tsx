'use client';

import { useState } from 'react';
import type { TenantType } from '@/store/useStore';

interface InstitutionLogoProps {
  logoUrl?: string;
  name: string;
  type?: TenantType;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
}

const FALLBACK_ICON: Record<TenantType, string> = {
  restaurant: 'fa-solid fa-utensils',
  hotel_bar: 'fa-solid fa-hotel',
  snack: 'fa-solid fa-burger',
  lounge: 'fa-solid fa-martini-glass-citrus',
  cafe: 'fa-solid fa-mug-hot',
  canteen: 'fa-solid fa-kitchen-set',
  wine_cellar: 'fa-solid fa-wine-glass',
};

export default function InstitutionLogo({
  logoUrl,
  name,
  type = 'restaurant',
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-xl',
  className = '',
}: InstitutionLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasValidLogo = Boolean(logoUrl) && failedUrl !== logoUrl;

  if (hasValidLogo && logoUrl) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} overflow-hidden bg-white border border-[#E2E5F0] shrink-0 flex items-center justify-center ${className}`}
      >
        <img
          src={logoUrl}
          alt={`Logo ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="w-full h-full object-contain p-0.5"
        />
      </div>
    );
  }

  return (
    <span
      className={`${sizeClass} ${roundedClass} bg-[#EEF0FF] border border-[#CFD2FB] text-[#474AF0] inline-flex items-center justify-center shrink-0 ${className}`}
      aria-label={name}
    >
      <i className={`${FALLBACK_ICON[type] || 'fa-solid fa-store'} text-base`} aria-hidden="true" />
    </span>
  );
}
