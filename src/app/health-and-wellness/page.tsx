import type { Metadata } from "next";
import { IndustryPage } from "@/components/industry/IndustryPage";

export const metadata: Metadata = { title: "Health & Wellness | Rabbit Hole" };

export default function Page() {
  return <IndustryPage slug="health-and-wellness" />;
}
