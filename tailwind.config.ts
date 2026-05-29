import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        skyglass: "#f4f8fb",
        ink: "#102033",
        tide: "#0062e3",
        mint: "#12b886",
        coral: "#ff6b6b"
      },
      boxShadow: {
        panel: "0 18px 50px rgba(16, 32, 51, 0.14)"
      }
    }
  },
  plugins: []
};

export default config;
