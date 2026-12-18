export type Industry = {
  slug: string;
  title: string;
  /** Circle centre as a percentage of the landscape homepage artboard. */
  position: { x: number; y: number };
  /** Circle centre as a percentage of the portrait (phone) artboard. */
  mobile: { x: number; y: number };
};

// Landscape positions come from the 2193 × 1152 design, measured from
// y = 140 (below the heading), giving a 2193 × 1012 artboard.
export const industries: Industry[] = [
  {
    slug: "technology",
    title: "Technology",
    position: { x: 20.202, y: 18.608 },
    mobile: { x: 28, y: 12.2 },
  },
  {
    slug: "consumer-goods",
    title: "Consumer Goods",
    position: { x: 47.24, y: 25.775 },
    mobile: { x: 72, y: 25.6 },
  },
  {
    slug: "financial-services",
    title: "Financial Services",
    position: { x: 75.976, y: 16.967 },
    mobile: { x: 28, y: 42.2 },
  },
  {
    slug: "real-estate",
    title: "Real Estate",
    position: { x: 26.713, y: 65.829 },
    mobile: { x: 72, y: 55.6 },
  },
  {
    slug: "health-and-wellness",
    title: "Health & Wellness",
    position: { x: 56.602, y: 75.279 },
    mobile: { x: 28, y: 72.2 },
  },
  {
    slug: "luxury-and-fashion",
    title: "Luxury & Fashion",
    position: { x: 85.154, y: 65.206 },
    mobile: { x: 72, y: 85.6 },
  },
];

export function getIndustry(slug: string): Industry {
  const industry = industries.find((item) => item.slug === slug);
  if (!industry) throw new Error(`Unknown industry: ${slug}`);
  return industry;
}
