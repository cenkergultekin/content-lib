import type { Metadata } from "next";
import { Archivo, Anybody, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Lav from "./Lav";

const sans = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--sans" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--mono" });
const rakam = Anybody({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--rakam" });

export const metadata: Metadata = { title: "content brain", icons: { icon: "/logo.svg" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${sans.variable} ${mono.variable} ${rakam.variable}`}>
      <body>
        <Lav />
        {children}
      </body>
    </html>
  );
}
