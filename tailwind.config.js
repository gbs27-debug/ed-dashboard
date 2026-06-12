/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1a2233',
        brand: {
          50: '#eef4ff',
          100: '#d9e6ff',
          500: '#3b6fe0',
          600: '#2f59c0',
          700: '#264aa0',
        },
        warn: '#b45309',
        danger: '#b91c1c',
        good: '#15803d',
      },
    },
  },
  plugins: [],
}
