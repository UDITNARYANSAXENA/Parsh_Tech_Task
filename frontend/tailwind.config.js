/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0F766E",
        "primary-dark": "#115E59",
        "primary-light": "#CCFBF1",
        surface: "#FFFFFF",
        canvas: "#F7F9F8",
        ink: "#0F172A",
        muted: "#475569",
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "Inter", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      gridTemplateColumns: {
        auto: "repeat(auto-fill, minmax(220px, 1fr))",
      },
    },
  },
  plugins: [],
};
