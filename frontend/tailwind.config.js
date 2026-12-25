/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
        poppins: ['Poppins', 'sans-serif'],
        garamond: ['"EB Garamond"', 'serif'],
      },
      colors: {
        background: 'var(--bg-main)',
        surface: {
          0: 'var(--surface-0)',
          1: 'var(--surface-1)',
          2: 'var(--surface-2)',
          floating: 'var(--surface-floating)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        white: 'rgb(var(--color-white-rgb) / <alpha-value>)',
        slate: {
          900: 'rgb(var(--color-slate-900-rgb) / <alpha-value>)',
          800: 'rgb(var(--color-slate-800-rgb) / <alpha-value>)',
          200: 'rgb(var(--color-slate-200-rgb) / <alpha-value>)',
          400: 'rgb(var(--color-slate-400-rgb) / <alpha-value>)',
          500: 'rgb(var(--color-slate-500-rgb) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--color-primary-rgb) / <alpha-value>)',
          glow: 'rgb(var(--color-primary-glow-rgb) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: '#8b5cf6',
          glow: '#a78bfa',
        },
        accent: {
          DEFAULT: '#06b6d4',
          glow: '#22d3ee',
        }
      },
      borderColor: {
        subtle: 'var(--border-subtle)',
        strong: 'var(--border-strong)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-out',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'marquee': 'marquee 25s linear infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
