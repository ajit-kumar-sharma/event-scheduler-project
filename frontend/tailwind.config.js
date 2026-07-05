/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          DEFAULT: '#0f172a', // Slate 900
          card: '#1e293b',   // Slate 800
          border: '#334155', // Slate 700
          input: '#1e293b',
          hover: '#334155',
        }
      }
    },
  },
  plugins: [],
}
