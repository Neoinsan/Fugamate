import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#3A3340',
        ink2: '#5C4E5C',
        paper: '#FBF7F0',
        rose: '#A84860',       // sakura gülü (ana aksan)
        rosesoft: '#F6ECEA',
        gold: '#C99A2E',
        akane: '#C94A57',
        leaf: '#6F975F',
        line: '#EAE0D5',
      },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        body: ['var(--font-body)', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
