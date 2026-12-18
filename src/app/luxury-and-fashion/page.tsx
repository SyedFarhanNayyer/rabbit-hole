import type { Metadata } from "next";
import { IndustryPage } from "@/components/industry/IndustryPage";

export const metadata: Metadata = { title: "Luxury & Fashion | Rabbit Hole" };

export default function Page() {
  return <IndustryPage slug="luxury-and-fashion" />;
}
