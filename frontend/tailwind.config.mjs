import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        verdify: {
          green: {
            50: '#F2F7F4',
            100: '#DFECE4',
            200: '#BFD9CA',
            500: '#2D6A4F',
            700: '#1B4332',
            800: '#143325',
            900: '#0D2219',
          },
          gold: {
            100: '#FBF5E1',
            300: '#E9D18B',
            500: '#D4AF37',
            600: '#B59124',
            700: '#8F7119',
          },
          cream: '#FAF9F6',
          ink: '#1C2420',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [typography],
};
