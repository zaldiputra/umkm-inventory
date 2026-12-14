/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#001F34',
          hover: '#12354E',
          light: '#E7F2FF',
        },
        surface: {
          DEFAULT: '#FAF9FB',
          card: '#FFFFFF',
          muted: '#F4F3F5',
          border: '#C2C7CD',
        },
        ink: {
          DEFAULT: '#1A1C1E',
          muted: '#42474D',
        },
      },
      fontFamily: {
        headline: ['"Mulish"', 'sans-serif'],
        body: ['"Hanken Grotesk"', 'sans-serif'],
        mono: ['"Source Code Pro"', 'monospace'],
      },
    },
  },
  plugins: [],
};
