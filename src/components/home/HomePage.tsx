import { FootprintTrail } from "@/components/home/FootprintTrail";
import { HoleNav } from "@/components/home/HoleNav";
import { IndustryLink } from "@/components/home/IndustryLink";
import { Intro, type IntroEntrance } from "@/components/home/Intro";
import { leftTrail, rightTrail } from "@/components/home/trails";
import { industries } from "@/lib/industries";

/** The homepage: footprints, the title and the six holes, behind the entrance. */
export function HomePage({ entrance = "gate" }: { entrance?: IntroEntrance }) {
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
      <Intro entrance={entrance} />
      {/* Without scripts the gate cannot open: show the page as it is. */}
      <noscript>
        <style>{".gate{display:none}.paw{animation-play-state:running}"}</style>
      </noscript>
    </main>
  );
}
