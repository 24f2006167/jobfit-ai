/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        carbon: {
          950: 'rgb(var(--c-canvas) / <alpha-value>)',
          900: 'rgb(var(--c-card) / <alpha-value>)',
          850: 'rgb(var(--c-elevated) / <alpha-value>)',
          800: 'rgb(var(--c-border-subtle) / <alpha-value>)',
          700: 'rgb(var(--c-border) / <alpha-value>)',
        },
        teal: {
          300: 'rgb(var(--c-accent-light) / <alpha-value>)',
          400: 'rgb(var(--c-accent) / <alpha-value>)',
          500: 'rgb(var(--c-accent) / <alpha-value>)',
          600: 'rgb(var(--c-accent-solid) / <alpha-value>)',
          700: 'rgb(var(--c-accent-solid) / <alpha-value>)',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(0, 0, 0, 0.14), 0 8px 24px -12px rgba(0, 0, 0, 0.25)',
      },
    },
  },
  plugins: [],
};
