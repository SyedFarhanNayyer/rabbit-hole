import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: "Intro 2 | Rabbit Hole",
};

/** The homepage with the second entrance: a ball drops in and becomes the Enter gate. */
export default function IntroTwo() {
  return <HomePage entrance="drop" />;
}
