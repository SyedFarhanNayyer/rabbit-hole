import type { Metadata } from "next";
import { IndustryPage } from "@/components/industry/IndustryPage";

export const metadata: Metadata = { title: "Real Estate | Rabbit Hole" };

export default function Page() {
  return <IndustryPage slug="real-estate" />;
}
