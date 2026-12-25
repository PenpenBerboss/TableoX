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
  title: 'Tabléo — Plateforme universelle de commande & gestion',
  description:
    'Solution tout-en-un pour restaurants, cafés, hôtels, lounges et cantines : tables 3D interactives, commande privée sur tablette, cuisine KDS, serveurs, facturation TVA et QR codes.',
  openGraph: {
    title: 'Tabléo — Commande & Gestion Universelle',
    description:
      'Simplifiez l’accueil, la prise de commande, la facturation et le service en salle pour tout type d’établissement.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={lato.variable}>
      <body
        className="font-sans bg-[#FAF9FD] text-[#1F1830] antialiased selection:bg-[#7C5CBF]/20 selection:text-[#5B3E9E]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
