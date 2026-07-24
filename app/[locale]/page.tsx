import { useTranslations } from 'next-intl';
import FugametreGauge from '@/components/FugametreGauge';

export default function Home() {
  const t = useTranslations('hero');
  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <span className="inline-block rounded-full border border-rose/40 bg-white/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-rose">
        {t('eyebrow')}
      </span>
      <h1 className="mt-5 max-w-3xl font-display text-5xl font-bold leading-tight text-ink md:text-6xl">
        {t('title')}
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-ink2/80">{t('lead')}</p>
      <div className="mt-8 flex items-center gap-6">
        <a
          href="#"
          className="rounded-full bg-gold px-7 py-3 font-bold text-[#3d2e00] shadow-lg shadow-gold/30"
        >
          {t('cta')} →
        </a>
        <FugametreGauge score={92} size={110} />
      </div>
      <ul className="mt-8 flex flex-wrap gap-5 text-sm text-ink2/70">
        <li>✓ {t('trust1')}</li>
        <li>✓ {t('trust2')}</li>
        <li>✓ {t('trust3')}</li>
      </ul>
    </main>
  );
}
