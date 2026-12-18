import Link from "next/link";
import { getIndustry } from "@/lib/industries";

export function IndustryPage({ slug }: { slug: string }) {
  const industry = getIndustry(slug);

  return (
    <main className="industry">
      <Link href="/" className="industry__back">
        Back to home
      </Link>
      <h1 className="industry__title">{industry.title}</h1>
    </main>
  );
}
