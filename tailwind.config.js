/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#040d04',
        primary: '#10b981',
        'primary-light': '#34d399',
        'primary-dark': '#059669',
        secondary: '#34d399',
        'secondary-light': '#6ee7b7',
        'secondary-dark': '#059669',
        accent: {
          DEFAULT: '#3ddc84',
          light: '#7cfc00',
        },
        surface: {
          DEFAULT: '#0a1a0a',
          light: '#122612',
          highlight: '#1a331a',
        },
        forest: {
          dark: '#020902',
          DEFAULT: '#041004',
          light: '#0a1f0a',
        }
      },
      fontFamily: {
        heading: ['Syne', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.5s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      }
    },
  },
  plugins: [],
}
