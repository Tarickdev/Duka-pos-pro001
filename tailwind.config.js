/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slateapp: { 950: '#11171e', 900: '#1A212A', 850: '#202934', 800: '#26313d' },
        brand: { 400: '#34d399', 500: '#10B981', 600: '#059669' },
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 18px 60px rgba(0, 0, 0, 0.18)' },
    },
  },
  plugins: [],
}
