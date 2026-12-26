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
  darkColor = '#14162B',
  lightColor = '#FFFFFF',
  className = '',
  alt = 'QR Code',
}: QrCodeImgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'https://tableox.app', {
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
        className={`rounded-xl bg-[#EEF0FF] flex items-center justify-center text-[#474AF0] ${className}`}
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
