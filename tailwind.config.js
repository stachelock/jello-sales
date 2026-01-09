import { fontFamily as _fontFamily } from "tailwindcss/defaultTheme";
import formsPlugin from '@tailwindcss/forms';
import typographyPlugin from '@tailwindcss/typography';
import aspectRatioPlugin from '@tailwindcss/aspect-ratio';

export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    fontFamily: {
      sans: ["Inter", ..._fontFamily.sans],
    },
    extend: {
      ringColor: {
        DEFAULT: '#3e4b9a',
      },
      ringOpacity: {
        DEFAULT: '1',
      },
      outline: {
        DEFAULT: ['2px solid #3e4b9a', '2px'],
      },
      ringOffsetColor: {
        DEFAULT: '#ffffff',
      },
      ringWidth: {
        DEFAULT: '2px',
      },
      boxShadow: {
        focus: '0 0 0 2px #3e4b9a',
        'focus-gray': '0 0 0 2px #d1d5db',
      },
      fontSize: {
        "2xs": "0.6rem",
        "3xs": "0.5rem",
      },
      colors: {
        "jello-900": "#0f1326",
        "jello-800": "#1f264d",
        "jello-700": "#2e3873",
        "jello-600": "#3e4b9a",
        "jello-500": "#4d5ec0",
        "jello-400": "#717ecd",
        "jello-300": "#949ed9",
        "jello-200": "#b8bfe6",
        "jello-100": "#dbdff2",
        "jello-50": "#edeff9",
        // Sales-specific accent colors
        "sales-success": "#10b981",
        "sales-warning": "#f59e0b",
        "sales-fire": "#ef4444",
        "sales-gold": "#fbbf24",
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(0%)', opacity: '1' },
          '100%': { transform: 'translateY(-100%)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0%)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideOutLeft: {
          '0%': { transform: 'translateX(0)', opacity: '1' },
          '100%': { transform: 'translateX(-100%)', opacity: '0' },
        },
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        bounce: {
          '0%, 100%': { transform: 'translateY(-5%)', animationTimingFunction: 'cubic-bezier(0.8, 0, 1, 1)' },
          '50%': { transform: 'translateY(0)', animationTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)' },
        },
        firePulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.1)', opacity: '0.8' },
        },
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out forwards',
        'slide-down': 'slideDown 0.3s ease-out forwards',
        'slide-in-right': 'slideInRight 0.3s ease-out forwards',
        'slide-out-left': 'slideOutLeft 0.3s ease-out forwards',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fire-pulse': 'firePulse 1s ease-in-out infinite',
      },
    },
  },
  variants: {
    extend: {},
  },
  plugins: [
    formsPlugin,
    typographyPlugin,
    aspectRatioPlugin,
    function ({ addBase, addUtilities }) {
      addBase({
        'input:focus, select:focus, textarea:focus': {
          'outline': 'none',
          'box-shadow': '0 0 0 2px #3e4b9a',
          'border-color': '#3e4b9a',
        },
        'button:focus, [type="button"]:focus, [type="reset"]:focus, [type="submit"]:focus': {
          'outline': 'none',
          'box-shadow': 'none',
        },
      });

      addUtilities({
        '.focus-jello': {
          '&:focus': {
            'outline': 'none',
            'box-shadow': '0 0 0 2px #3e4b9a',
          }
        },
        '.focus-none': {
          '&:focus': {
            'outline': 'none',
            'box-shadow': 'none',
          }
        }
      });
    }
  ],
}

