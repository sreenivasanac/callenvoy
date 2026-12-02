// Tailwind runs as a PostCSS plugin; Expo's Metro picks this file up for src/global.css.
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
