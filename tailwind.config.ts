import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-plus-jakarta)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      colors: {
        canvas: "#FAFAF8",
        brand: {
          50: "#EEF7F2",
          100: "#D5ECE0",
          200: "#AEDAC4",
          600: "#0F5132",
          700: "#0B3D26",
          800: "#082D1C",
          950: "#041A10",
        },
        whatsapp: {
          600: "#126334",
          700: "#0D4E28",
        },
      },
    },
  },
  plugins: [],
};

export default config;
