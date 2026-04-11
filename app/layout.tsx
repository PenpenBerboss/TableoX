import type {Metadata} from 'next';
import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'FastFood POS & KDS',
  description: 'FastFood Management System',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="fr">
      <body className={`${inter.className} bg-gray-50 text-gray-900`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
