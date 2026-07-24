import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { Cormorant_Garamond, Figtree } from 'next/font/google';
import './globals.css';

const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'Fugamate — An güzeldir. Paylaşınca tamamlanır.',
  description: 'Anın farkına varanların buluşma yeri. Kişilik ve yaşam tarzı temelli eşleşme.',
  appleWebApp: { capable: true, title: 'Fugamate', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#FBF7F0', viewportFit: 'cover' };

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <body className={`${display.variable} ${body.variable} bg-paper text-ink font-body`}>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
