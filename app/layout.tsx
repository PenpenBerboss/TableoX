import type { Metadata } from 'next';
import { Lato } from 'next/font/google';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './globals.css';

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700', '900'],
  variable: '--font-lato',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MboaEATS — Plateforme de commande & gestion pour restaurants',
  description:
    'Système complet de gestion restaurant sans commission : commande sur tablette et QR, écran cuisine (KDS), suivi serveur en temps réel, gestion de tables et tableau de bord.',
  openGraph: {
    title: 'MboaEATS — Commande & Gestion Restaurant',
    description:
      'La plateforme camerounaise de gestion de restaurant tout-en-un : salle, cuisine, tablettes clients et pilotage analytique.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={lato.variable}>
      <body className="font-sans bg-[#F7F8F7] text-[#142019] antialiased selection:bg-[#007A5E]/15 selection:text-[#007A5E]" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
