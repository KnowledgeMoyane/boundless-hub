/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0A0F1D',
          dark: '#0F172A',
          blue: '#2563EB',
          hover: '#1D4ED8',
        },
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
