import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      keyframes: {
        'channel-wave': { '0%': { backgroundPosition: '0 0' }, '100%': { backgroundPosition: '160px 12px' } },
        'vessel-bob': { '0%, 100%': { transform: 'translate(-50%, 0)' }, '50%': { transform: 'translate(-50%, -5px)' } },
        'particle-drift': { '0%': { transform: 'translate3d(-5px, 20px, 0)', opacity: '0' }, '18%': { opacity: '.8' }, '100%': { transform: 'translate3d(42px, -150px, 0)', opacity: '0' } },
      },
      animation: {
        'channel-wave': 'channel-wave 12s linear infinite',
        'vessel-bob': 'vessel-bob 2.8s ease-in-out infinite',
        'particle-drift': 'particle-drift 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
