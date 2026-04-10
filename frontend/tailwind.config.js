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
          sidebar: '#1a1d23',
          main: '#23272e',
          hover: '#2a2e35',
          accent: '#5865f2',
          text: '#e4e6ea',
          subtext: '#8e9297',
          border: '#32363d',
          input: '#383c44',
        }
      }
    },
  },
  plugins: [],
}
