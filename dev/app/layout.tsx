import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Instrument_Serif({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--display" });
const sans = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--sans" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--mono" });

export const metadata: Metadata = { title: "content brain" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
