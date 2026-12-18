import { getIndustry } from "@/lib/industries";
import { getDeals } from "@/lib/deals";
import { BackHome } from "./BackHome";
import { DealList } from "./DealList";

export function IndustryPage({ slug }: { slug: string }) {
  const industry = getIndustry(slug);
  const deals = getDeals(slug);

  return (
    <main className="industry" data-cursor-theme="dark">
      <header className="industry__header">
        <BackHome fromSlug={slug} />
        <p className="industry__mark">Chase the Rabbit</p>
      </header>
      <h1 className="sr-only">{industry.title} deals</h1>
      <DealList deals={deals} />
    </main>
  );
}
