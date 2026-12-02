import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        abyss: '#040b16',
        midnight: '#071426',
        deep: '#0c2342',
        tunnel: '#22e4ff',
        lagoon: '#14d8b4',
        amber: { glow: '#ffb84d' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(34,228,255,.35)',
        'glow-amber': '0 0 24px rgba(255,184,77,.35)',
      },
      keyframes: {
        'rail-pulse': { '0%, 100%': { opacity: '.45' }, '50%': { opacity: '1' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(12px) scale(.98)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        'rail-pulse': 'rail-pulse 1.8s ease-in-out infinite',
        'toast-in': 'toast-in .3s ease-out both',
      },
    },
  },
  plugins: [],
};
export default config;
