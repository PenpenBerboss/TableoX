'use client';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  variant?: 'full' | 'monogram' | 'dark-badge';
}

export default function BrandLogo({
  onClick,
  size = 'md',
  inverted = false,
  variant = 'full',
}: BrandLogoProps) {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 46 : 38;
  const textSize = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[25px]' : 'text-[20px]';
  const gradId = `tableox-grad-${size}-${variant}-${inverted ? 'inv' : 'std'}`;

  const mark =
    variant === 'dark-badge' ? (
      <img
        src="/images/logos/tableox-icon.jpg"
        alt="TableoX"
        width={iconSize}
        height={iconSize}
        referrerPolicy="no-referrer"
        className="rounded-xl object-cover shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
        style={{ width: iconSize, height: iconSize }}
      />
    ) : (
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#BFC2FC' : '#6164F3'} />
            <stop offset="55%" stopColor={inverted ? '#6B6EF5' : '#474AF0'} />
            <stop offset="100%" stopColor="#0F9B8E" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="42"
          height="42"
          rx="13"
          fill={inverted ? 'rgba(255,255,255,0.12)' : `url(#${gradId})`}
          stroke={inverted ? 'rgba(232, 185, 142,0.4)' : 'none'}
          strokeWidth={inverted ? '1.5' : '0'}
        />
        <path
          d="M15.5 14.5C18.9 11.4 25.1 11.4 28.5 14.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        <path
          d="M12.5 26.5C12.5 21.1 16.75 17 22 17C27.25 17 31.5 21.1 31.5 26.5H12.5Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <circle cx="22" cy="15" r="1.7" fill={inverted ? '#5EDAD0' : '#E6F6F4'} />
        <rect x="9.5" y="28.6" width="25" height="2.8" rx="1.4" fill="#FFFFFF" />
        <path
          d="M18.2 31.4L17 35.5M25.8 31.4L27 35.5"
          stroke={inverted ? '#5EDAD0' : '#D0ECE9'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none group">
      {mark}
      {variant !== 'monogram' && (
        <span className="flex flex-col leading-none">
          <span
            className={`${textSize} font-bold tracking-[-0.03em] ${
              inverted ? 'text-white' : 'text-[#14162B]'
            }`}
          >
            Tableo<span className={inverted ? 'text-[#5EDAD0]' : 'text-[#474AF0]'}>X</span>
          </span>
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#474AF0] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="TableoX - Accueil"
      >
        {content}
      </button>
    );
  }

  return content;
}
