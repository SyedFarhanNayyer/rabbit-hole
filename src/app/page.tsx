import { FootprintTrail } from "@/components/home/FootprintTrail";
import { HoleNav } from "@/components/home/HoleNav";
import { IndustryLink } from "@/components/home/IndustryLink";
import { Intro } from "@/components/home/Intro";
import { leftTrail, rightTrail } from "@/components/home/trails";
import { industries } from "@/lib/industries";

export default function Home() {
  return (
    <main className="home">
      <FootprintTrail trail={leftTrail} className="home__trail--left" />
      <FootprintTrail
        trail={rightTrail}
        className="home__trail--right"
        startAfter={leftTrail.paws.length}
      />
      <h1 className="home__title">Chase the Rabbit</h1>
      <div className="home__body">
        <div className="stage">
          <HoleNav>
            {industries.map((industry) => (
              <IndustryLink key={industry.slug} industry={industry} />
            ))}
          </HoleNav>
        </div>
      </div>
      <Intro />
    </main>
  );
}
