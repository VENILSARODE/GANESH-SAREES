/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        saree: {
          maroon: '#7A1C1C',      // Traditional heavy maroon
          gold: '#D4AF37',        // Rich metallic gold
          goldLight: '#F5E6C4',   // Soft golden tint
          cream: '#FFFDF9',       // Warm ethnic cream background
          charcoal: '#232323',    // Dark elegant text
          emerald: '#0B6623',     // Traditional emerald green accent
          pink: '#D1345B',        // Magenta pink border tone
        }
      },
      fontFamily: {
        playfair: ['"Playfair Display"', 'serif'],
        sans: ['"Inter"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
