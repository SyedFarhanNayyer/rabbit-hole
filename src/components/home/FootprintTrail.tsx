import type { CSSProperties } from "react";
import type { Trail } from "./trails";

type Props = {
  trail: Trail;
  className: string;
  /** Number of steps to wait before the first print lands. */
  startAfter?: number;
};

export function FootprintTrail({ trail, className, startAfter = 0 }: Props) {
  const style = { "--start-after": startAfter } as CSSProperties;

  return (
    <div className={`home__trail ${className}`} style={style} aria-hidden="true">
      <svg viewBox={trail.viewBox} focusable="false">
        {trail.paws.map((paw, i) => (
          <g key={i} className="paw" style={{ "--i": i } as CSSProperties}>
            {paw.map((d, j) => (
              <path key={j} d={d} />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
