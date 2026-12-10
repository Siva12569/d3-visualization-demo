/** @type {import('tailwindcss').Config} */
export default {
  // D3 code in src/charts assigns Tailwind classes to SVG elements, so .ts files are scanned too.
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
