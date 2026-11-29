import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./studio.css";
import { StudioFrame } from "./ui";

const sans = Inter({ subsets: ["latin", "latin-ext"], variable: "--ts-sans" });
const disp = Space_Grotesk({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--ts-disp" });

export const metadata: Metadata = { title: "ContentHub", icons: { icon: "/contenthub-favicon.svg" } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className={`studio ${sans.variable} ${disp.variable}`}><StudioFrame>{children}</StudioFrame></div>;
}
