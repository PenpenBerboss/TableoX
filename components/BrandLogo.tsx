'use client';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export default function BrandLogo({ onClick, size = 'md', inverted = false }: BrandLogoProps) {
  const iconBox =
    size === 'sm'
      ? 'w-8 h-8 text-sm rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 text-lg rounded-xl'
        : 'w-9 h-9 text-base rounded-lg';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`${iconBox} bg-[#7C5CBF] text-white inline-flex items-center justify-center relative overflow-hidden`}
      >
        <i className="fa-solid fa-layer-group relative z-10" aria-hidden="true" />
        <span
          className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#C8B8EE] to-[#0E9F84]"
          aria-hidden="true"
        />
      </span>
      <span
        className={`${textSize} font-black tracking-tight ${
          inverted ? 'text-white' : 'text-[#1F1830]'
        }`}
      >
        Tabl<span className={inverted ? 'text-[#C8B8EE]' : 'text-[#7C5CBF]'}>éo</span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CBF] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="Tabléo — Accueil"
      >
        {content}
      </button>
    );
  }

  return content;
}
