/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Slate & indigo primary dark theme color palette
        darkBg: '#0b0f19',
        darkCard: 'rgba(21, 28, 44, 0.75)',
        darkBorder: 'rgba(255, 255, 255, 0.08)',
        indigoBrand: '#6366f1',
        blueBrand: '#3b82f6',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
