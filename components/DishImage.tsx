'use client';

import { useState } from 'react';
import { getCategoryIcon } from '@/lib/format';

interface DishImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

export default function DishImage({ src, alt, category = 'burger', className = 'w-full h-full object-cover' }: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EBF5F2] via-[#F7F8F7] to-[#FEF8DC] text-[#007A5E] ${className}`}
        role="img"
        aria-label={alt}
      >
        <i className={`${getCategoryIcon(category)} text-2xl mb-1.5 opacity-80`} aria-hidden="true" />
        <span className="text-[11px] font-bold text-[#142019]/70 px-2 text-center line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
