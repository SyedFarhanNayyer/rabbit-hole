export type DealAccess = "nda" | "data-room";

export type Deal = {
  slug: string;
  name: string;
  category: string;
  location: string;
  access: DealAccess;
};

// Placeholder deals from the design; every industry shows this list for now.
const placeholderDeals: Deal[] = [
  { slug: "westside", name: "Westside", category: "Industrial", location: "California", access: "nda" },
  { slug: "cameron-house", name: "Cameron House", category: "Industrial", location: "California", access: "data-room" },
  { slug: "dead-wood", name: "Dead Wood", category: "Industrial", location: "California", access: "data-room" },
  { slug: "hotel-sardines", name: "Hotel Sardines", category: "Industrial", location: "California", access: "data-room" },
];

export function getDeals(industrySlug: string): Deal[] {
  void industrySlug;
  return placeholderDeals;
}

export const accessCopy: Record<
  DealAccess,
  { tag: string; title: string; body: string; submit: string; done: string }
> = {
  nda: {
    tag: "NDA",
    title: "Sign the NDA",
    body: "Add your name and email and we'll send the NDA for this deal to your inbox.",
    submit: "Send me the NDA",
    done: "NDA requested",
  },
  "data-room": {
    tag: "Data room",
    title: "Request data room access",
    body: "Add your name and email and we'll send you access to this deal's data room.",
    submit: "Request access",
    done: "Access requested",
  },
};
