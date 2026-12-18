import type { Metadata } from "next";
import { IndustryPage } from "@/components/industry/IndustryPage";

export const metadata: Metadata = { title: "Consumer Goods | Rabbit Hole" };

export default function Page() {
  return <IndustryPage slug="consumer-goods" />;
}
