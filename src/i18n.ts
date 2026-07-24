import { getRequestConfig } from 'next-intl/server';
import { locales, defaultLocale, type Locale } from './i18n-config';

export default getRequestConfig(async ({ locale }) => {
  const l = (locales as readonly string[]).includes(locale ?? '') ? (locale as Locale) : defaultLocale;
  return {
    locale: l,
    messages: (await import(`../messages/${l}.json`)).default,
  };
});
