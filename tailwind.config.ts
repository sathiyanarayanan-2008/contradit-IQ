import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#080B16',
        surface: '#111827',
        surfaceElevated: '#172033',
        primary: '#6366F1',
        accent: '#22D3EE',
        conflict: '#F87171',
        review: '#FBBF24',
        consistent: '#34D399',
        ink: '#F8FAFC',
      },
      boxShadow: {
        glow: '0 0 30px -8px rgba(99, 102, 241, 0.45)',
        cyanGlow: '0 0 28px -8px rgba(34, 211, 238, 0.4)',
        glass: '0 12px 40px -12px rgba(0, 0, 0, 0.65)',
      },
      backgroundImage: {
        'forensic-grid':
          'linear-gradient(to right, rgba(99, 102, 241, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(99, 102, 241, 0.07) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
