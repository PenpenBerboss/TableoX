import type { Metadata } from 'next';
import { Instrument_Sans } from 'next/font/google';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TableoX - Plateforme universelle de commande, réservation & caisse',
  description:
    'Solution tout-en-un pour restaurants, hôtels, lounges et cafés : réservations avec code, plan et tables 3D, commande privée sur tablette, paiement QR / Mobile Money, caisse temps réel, cuisine KDS, serveurs et administration complète.',
  icons: {
    icon: [
      { url: '/images/logos/tableox-icon.jpg', type: 'image/jpeg' },
    ],
    shortcut: '/images/logos/tableox-icon.jpg',
    apple: '/images/logos/tableox-icon.jpg',
  },
  openGraph: {
    title: 'TableoX - Réservation, Commande & Gestion Universelle',
    description:
      'Synchronisez en direct clients, réservations, cuisine, serveurs, caisse et administration sur une seule plateforme fluide.',
    images: [
      {
        url: '/brand/tableox-og.svg',
        width: 1200,
        height: 630,
        alt: 'TableoX - Plateforme de gestion pour restaurants et hôtels',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TableoX - Réservation, Commande & Gestion Universelle',
    description:
      'Plateforme multi-établissements : tablettes clients, cuisine KDS, caisse live et facturation QR.',
    images: ['/brand/tableox-og.svg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={instrumentSans.variable}>
      <body
        className="font-sans bg-white text-[#14162B] antialiased selection:bg-[#474AF0]/20 selection:text-[#2B2EC0]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
