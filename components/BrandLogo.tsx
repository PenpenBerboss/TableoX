'use client';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export default function BrandLogo({ onClick, size = 'md', inverted = false }: BrandLogoProps) {
  const iconBox = size === 'sm' ? 'w-8 h-8 text-sm rounded-lg' : size === 'lg' ? 'w-11 h-11 text-lg rounded-xl' : 'w-9 h-9 text-base rounded-lg';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span className={`${iconBox} bg-[#007A5E] text-white inline-flex items-center justify-center relative overflow-hidden`}>
        <i className="fa-solid fa-utensils relative z-10" aria-hidden="true" />
        <span className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-[#007A5E] via-[#CE1126] to-[#FCD116]" aria-hidden="true" />
      </span>
      <span className={`${textSize} font-black tracking-tight ${inverted ? 'text-white' : 'text-[#142019]'}`}>
        Mboa<span className={inverted ? 'text-[#FCD116]' : 'text-[#CE1126]'}>EATS</span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007A5E] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="MboaEATS — Accueil"
      >
        {content}
      </button>
    );
  }

  return content;
}
