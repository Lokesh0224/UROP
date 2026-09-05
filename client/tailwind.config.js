/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        civic: {
          base: '#F5F5F0',       // Background / Base
          card: '#E6D8C3',       // Secondary / Cards
          accent: '#C2A68C',     // Accent / Borders
          primary: '#5D866C',    // Primary / Interactive (Sage green)
          primaryHover: '#4A6E57',
          dark: '#2C3E35',
          text: '#2B2B28',
          subtext: '#6B6B65',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(93, 134, 108, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
        card: '0 8px 24px -4px rgba(194, 166, 140, 0.25)',
      }
    },
  },
  plugins: [],
}
