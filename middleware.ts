import createMiddleware from 'next-intl/middleware';
import { locales, defaultLocale } from './src/i18n-config';

export default createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always', // fugamate.com/tr, fugamate.com/en — SEO için doğru desen
});

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'],
};
