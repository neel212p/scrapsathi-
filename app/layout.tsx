import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ScrapSaathi — Identify. Value. Recycle.",
  description:
    "Independent bilingual scrap selling assistant prototype for Recykal Marketing Internship Assignment 4. Indicative sample prices only.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1B4332",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoDevanagari.variable}`}
    >
      <body className="font-sans antialiased bg-[var(--bg-canvas)] text-[var(--text-primary)] min-h-dvh">
        {children}
      </body>
    </html>
  );
}

