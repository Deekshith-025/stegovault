// FILE: frontend/tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0a0a0f',
          900: '#0f0f1a',
          800: '#16162a',
          700: '#1e1e35',
        },
        cipher: {
          300: '#a5f3fc',
          400: '#6ee7f7',
          500: '#38bdf8',
          600: '#0ea5e9',
        },
        emerald: {
          400: '#34d399',
          500: '#10b981',
        },
        amber: { 400: '#fbbf24' },
        rose:   { 400: '#fb7185', 500: '#f43f5e' },
      },
      fontFamily: {
        mono: ['"Roboto Mono"', 'Menlo', 'monospace'],
        display: ['Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease forwards',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) forwards',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 8px rgba(56,189,248,0.3)' },
          '50%':      { boxShadow: '0 0 24px rgba(56,189,248,0.7)' },
        },
      },
    },
  },
  plugins: [],
}
