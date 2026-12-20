import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'StockPilot — inventory and stock for small business',
  description:
    'StockPilot keeps products, variants, stock per location, movements with a reason, low-stock alerts, suppliers and purchase orders in one workspace, so a small business always knows what it has and what to reorder.',
  applicationName: 'StockPilot',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Alexandria:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
