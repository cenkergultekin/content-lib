import type { Metadata } from "next";
import { Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const serif = Newsreader({ subsets: ["latin", "latin-ext"], variable: "--serif", style: ["normal", "italic"] });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--mono" });

export const metadata: Metadata = { title: "content brain" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
