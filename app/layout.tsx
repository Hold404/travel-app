import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Riga Flight Finder",
  description: "Find the cheapest feasible open-jaw and self-transfer itineraries from Riga."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
