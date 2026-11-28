import type { Metadata } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--sans" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--mono" });

export const metadata: Metadata = { title: "content brain" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
