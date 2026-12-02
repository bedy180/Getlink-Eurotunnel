import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'LeShuttle · Channel Crossing', description: 'An offline-ready companion for your 35-minute LeShuttle journey through the Channel Tunnel.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
