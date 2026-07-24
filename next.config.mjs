import createNextIntlPlugin from 'next-intl/plugin';
const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Üretimde: Serwist/Workbox service worker entegrasyonu buraya eklenecek (Faz 1 sonu)
};
export default withNextIntl(nextConfig);
