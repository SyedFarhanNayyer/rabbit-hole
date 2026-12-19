import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { HoleTransition } from "@/components/transitions/HoleTransition";
import { Cursor } from "@/components/ui/Cursor";

const sans = localFont({
  src: "../fonts/Ashcroft-SemiBold.woff",
  weight: "600",
  variable: "--font-sans",
  display: "swap",
});

const detail = localFont({
  src: "../fonts/SeasonSans-Regular.ttf",
  weight: "400",
  variable: "--font-detail",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rabbit Hole",
  description: "Rabbit Hole",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${detail.variable}`}>
      <body>
        {children}
        <HoleTransition />
        <Cursor />
      </body>
    </html>
  );
}
