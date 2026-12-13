import type { Config } from 'tailwindcss'
import forms from '@tailwindcss/forms'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lavender: '#A78BFA',
        rose: '#F472B6',
        peach: '#FDBA74',
        mint: '#5EEAD4',
        sky: '#7DD3FC',
        butter: '#FDE68A',
        plum: '#2A1B4D',
        midnight: '#0F0A2A',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 12px 40px rgba(167,139,250,.22)',
        pink: '0 12px 36px rgba(244,114,182,.18)',
      },
      borderRadius: { '4xl': '28px' },
      backgroundImage: {
        'aurora': 'radial-gradient(at 10% 12%, rgba(244,114,182,.20) 0px, transparent 38%), radial-gradient(at 88% 12%, rgba(167,139,250,.22) 0px, transparent 34%), radial-gradient(at 76% 88%, rgba(253,186,116,.19) 0px, transparent 35%)',
        'gradient-lavender': 'linear-gradient(135deg,#A78BFA 0%,#F472B6 100%)',
        'gradient-peach': 'linear-gradient(135deg,#F472B6 0%,#FDBA74 100%)',
        'gradient-mint': 'linear-gradient(135deg,#5EEAD4 0%,#7DD3FC 100%)',
        'gradient-butter': 'linear-gradient(135deg,#FDBA74 0%,#FDE68A 100%)',
      },
    },
  },
  plugins: [forms],
} satisfies Config
