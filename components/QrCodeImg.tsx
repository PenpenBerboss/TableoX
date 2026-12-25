'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImgProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  className?: string;
  alt?: string;
}

export default function QrCodeImg({
  value,
  size = 160,
  darkColor = '#1F1830',
  lightColor = '#FFFFFF',
  className = '',
  alt = 'QR Code',
}: QrCodeImgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'https://tableo.app', {
      width: size * 2,
      margin: 1,
      color: {
        dark: darkColor,
        light: lightColor,
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl bg-[#F2EDFC] flex items-center justify-center text-[#7C5CBF] ${className}`}
      >
        <i className="fa-solid fa-qrcode text-2xl opacity-50" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`rounded-xl block ${className}`}
    />
  );
}
