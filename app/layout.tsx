import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-inter',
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
    <html lang="fr" className={inter.variable}>
      <body
        className="font-sans bg-white text-[#231A14] antialiased selection:bg-[#CA6E20]/20 selection:text-[#964D12]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
