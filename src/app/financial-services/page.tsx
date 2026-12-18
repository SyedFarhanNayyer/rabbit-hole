import type { Metadata } from "next";
import { IndustryPage } from "@/components/industry/IndustryPage";

export const metadata: Metadata = { title: "Financial Services | Rabbit Hole" };

export default function Page() {
  return <IndustryPage slug="financial-services" />;
}
