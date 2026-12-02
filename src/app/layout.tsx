import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Channel Crossing — Your journey, your way', description: 'A calm, offline-ready companion for your 35-minute Channel crossing.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
