/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        forest: {
          900: "#1B3B2B",
          800: "#2B523B",
          100: "#E4EEE7",
        },
        cream: {
          50: "#F8F6F0",
          100: "#EEE9DD",
          200: "#DED7C8",
        },
        savanna: {
          700: "#80562E",
          500: "#B77D3F",
          100: "#F3E7D2",
        },
        alert: {
          orange: "#C47731",
          red: "#BC4035",
          amber: "#B9822E",
        },
      },
    },
  },
  plugins: [],
};
