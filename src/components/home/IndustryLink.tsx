import Link from "next/link";
import type { CSSProperties } from "react";
import type { Industry } from "@/lib/industries";

// Artwork units: the disc has r = 100, so the label sizes and arc radius
// keep the same proportions as the design at any rendered size.
const SIZE = 300;
const CENTER = SIZE / 2;
const DISC_R = 100;
const LABEL_R = 133;

// The arc runs a little past half a circle (LIFT degrees above the centre line
// on each side) so long labels keep their dots; its midpoint stays at the bottom.
const LIFT = (25 * Math.PI) / 180;
const ARC_DX = LABEL_R * Math.cos(LIFT);
const ARC_Y = (CENTER - LABEL_R * Math.sin(LIFT)).toFixed(2);
const arc = `M ${(CENTER - ARC_DX).toFixed(2)} ${ARC_Y} A ${LABEL_R} ${LABEL_R} 0 1 0 ${(CENTER + ARC_DX).toFixed(2)} ${ARC_Y}`;

export function IndustryLink({ industry }: { industry: Industry }) {
  const arcId = `arc-${industry.slug}`;
  const style = {
    "--x": `${industry.position.x}%`,
    "--y": `${industry.position.y}%`,
    "--mx": `${industry.mobile.x}%`,
    "--my": `${industry.mobile.y}%`,
  } as CSSProperties;

  return (
    <Link href={`/${industry.slug}`} className="hole" style={style} data-leap={industry.leap}>
      <span className="sr-only">{industry.title}</span>
      <svg
        className="hole__art"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <path id={arcId} d={arc} />
        </defs>
        <circle className="hole__ring" cx={CENTER} cy={CENTER} r={DISC_R + 9} />
        {/* Entrance motion runs on these wrappers; hover runs on the shapes inside. */}
        <g className="hole__pop">
          <circle
            className="hole__disc"
            cx={CENTER}
            cy={CENTER}
            r={DISC_R}
            data-cursor-theme="dark"
            data-cursor-shape="circle"
          />
        </g>
        <g className="hole__swing">
          <text className="hole__label">
            <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
              {`·\u00A0\u00A0${industry.title.toUpperCase()}\u00A0\u00A0·`}
            </textPath>
          </text>
        </g>
      </svg>
    </Link>
  );
}
