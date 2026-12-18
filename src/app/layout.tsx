import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { HoleTransition } from "@/components/transitions/HoleTransition";
import { Cursor } from "@/components/ui/Cursor";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rabbit Hole",
  description: "Rabbit Hole",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={sans.variable}>
      <body>
        {children}
        <HoleTransition />
        <Cursor />
      </body>
    </html>
  );
}
