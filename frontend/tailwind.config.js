/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1D1D1F',
        secondary: '#6E6E73',
        accent: '#B8A17A',
        surface: '#F5F5F7',
        border: '#D2D2D7',
        dark: '#111111',
        // Editorial palette
        ink: '#0A0A0B',
        cream: '#F8F6F2',
        gold: '#B8A17A',
        // Dark mode colors
        'dark-bg': '#000000',
        'dark-surface': '#1D1D1F',
        'dark-border': '#2D2D2D',
        'dark-text': '#F5F5F7',
        'dark-muted': '#8E8E93',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Helvetica Neue"', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      letterSpacing: {
        luxe: '0.35em',
      },
      boxShadow: {
        luxe: '0 24px 64px -16px rgba(0,0,0,0.12)',
        'luxe-lg': '0 40px 100px -20px rgba(0,0,0,0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.5s ease-out forwards',
        'slide-down': 'slideDown 0.3s ease-out forwards',
        'kenburns': 'kenburns 18s ease-in-out infinite alternate',
        'marquee': 'marquee 32s linear infinite',
        'shimmer': 'shimmer 2.2s linear infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        kenburns: {
          '0%': { transform: 'scale(1) translate(0, 0)' },
          '100%': { transform: 'scale(1.12) translate(-1.5%, -1.5%)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
    },
  },
  plugins: [],
}
