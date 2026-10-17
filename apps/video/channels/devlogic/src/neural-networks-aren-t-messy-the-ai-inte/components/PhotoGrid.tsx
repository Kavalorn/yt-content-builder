import React from "react";
import type { GlyphKind } from "./Glyphs";
import { Tile } from "./Tile";

/** The 4e:55 grid as the film draws it: cats and cars, interleaved. */
export const GRID_KINDS: GlyphKind[] = [
  "cat", "car", "car", "cat", "car", "cat",
  "car", "cat", "cat", "car", "cat", "car",
  "cat", "car", "cat", "car", "car", "cat",
];

/**
 * The famous grid of top-activating photos. Every timing is a scene-local
 * frame: `lit[kind]` flashes all tiles of one kind (staggered), `vAt` lays a
 * V over each tile in reading order, `neonAt` drains both kinds to neon.
 */
export const PhotoGrid: React.FC<{
  kinds?: GlyphKind[];
  cols?: number;
  size?: number;
  gap?: number;
  delay?: number;
  stagger?: number;
  lit?: Partial<Record<GlyphKind, number>>;
  litStagger?: number;
  vAt?: number;
  vStagger?: number;
  neonAt?: number;
  dimKind?: { kind: GlyphKind; amount: number };
  detail?: string;
  detailOpacity?: number;
  style?: React.CSSProperties;
}> = ({
  kinds = GRID_KINDS,
  cols = 6,
  size = 150,
  gap = 20,
  delay = 0,
  stagger = 2,
  lit = {},
  litStagger = 2,
  vAt,
  vStagger = 2,
  neonAt,
  dimKind,
  detail,
  detailOpacity,
  style,
}) => {
  const seen: Partial<Record<GlyphKind, number>> = {};
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${size}px)`,
        gap,
        ...style,
      }}
    >
      {kinds.map((kind, i) => {
        const nth = seen[kind] ?? 0;
        seen[kind] = nth + 1;
        const l = lit[kind];
        return (
          <Tile
            key={i}
            kind={kind}
            size={size}
            delay={delay + i * stagger}
            litAt={l === undefined ? undefined : l + nth * litStagger}
            vAt={vAt === undefined ? undefined : vAt + i * vStagger}
            neonAt={neonAt === undefined ? undefined : neonAt + i}
            dim={dimKind && dimKind.kind === kind ? dimKind.amount : 0}
            detail={detail}
            detailOpacity={detailOpacity}
          />
        );
      })}
    </div>
  );
};
