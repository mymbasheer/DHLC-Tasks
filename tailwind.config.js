/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#e7fce3',
          100: '#d9fdd3',
          500: '#00a884',
          600: '#008069',
          700: '#017561',
        }
      }
    },
  },
  plugins: [],
}
