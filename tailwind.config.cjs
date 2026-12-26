/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
      // Los mismos colores que las variables de src/index.css.
      colors: {
        gold: 'rgb(240 181 65 / <alpha-value>)',
        ink: 'rgb(241 228 195 / <alpha-value>)',
        dim: 'rgb(169 181 172 / <alpha-value>)',
        jade: 'rgb(124 207 106 / <alpha-value>)',
        ice: 'rgb(127 196 207 / <alpha-value>)',
        crimson: 'rgb(228 81 58 / <alpha-value>)',
      },
      fontFamily: {
        heading: ['var(--letra-titulo)'],
        body: ['var(--letra-texto)'],
      },
    },
  },
};
