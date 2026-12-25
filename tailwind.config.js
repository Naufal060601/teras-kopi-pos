/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          950: '#10241A',
          900: '#183526',
          800: '#1F4431',
          700: '#2A5B42',
          100: '#E5EFE9',
          50: '#F2F6F3',
        },
        accent: {
          600: '#D9820B',
          500: '#F09D18',
          400: '#F6B645',
          100: '#FEF3DF',
        },
        surface: {
          canvas: '#F2F4F2',
          card: '#FFFFFF',
          border: '#E2E7E3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(16, 36, 26, 0.06), 0 1px 2px rgba(16, 36, 26, 0.04)',
        modal: '0 20px 50px rgba(16, 36, 26, 0.25)',
      },
    },
  },
  plugins: [],
};
