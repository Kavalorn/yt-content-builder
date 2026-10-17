import React from "react";

/**
 * Line-art stand-ins for the photos in the film. No photo of the real
 * InceptionV1 grid is on disk, and the source says nothing about which part
 * of a cat face or car front carries the V — so every subject is drawn as a
 * neutral outline on a 100×100 box and the V is laid over it separately
 * (`VMark`), never traced along an ear or a grille.
 */
export type GlyphKind =
  | "cat"
  | "car"
  | "dog"
  | "dogSide"
  | "carSide"
  | "flame"
  | "fireboat"
  | "fox"
  | "train"
  | "pool"
  | "flower"
  | "ball"
  | "boat"
  | "plane";

type GlyphProps = {
  color: string;
  sw?: number;
  /** Cat whiskers / car chrome / boat jets — the detail a scene may single out. */
  detail?: string;
  detailOpacity?: number;
};

const line = (color: string, sw: number) => ({
  fill: "none",
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

const Cat: React.FC<GlyphProps> = ({ color, sw = 3, detail, detailOpacity = 1 }) => (
  <g {...line(color, sw)}>
    <path d="M20 44 L22 14 L40 30 Q50 27 60 30 L78 14 L80 44 Q84 72 50 84 Q16 72 20 44 Z" />
    <ellipse cx={38} cy={50} rx={5} ry={3.6} />
    <ellipse cx={62} cy={50} rx={5} ry={3.6} />
    <path d="M46 60 L54 60 L50 65 Z" />
    <path d="M50 65 Q50 71 44 72 M50 65 Q50 71 56 72" />
    <g stroke={detail ?? color} opacity={detailOpacity}>
      <path d="M40 64 L8 58 M40 67 L8 68 M40 70 L10 78" />
      <path d="M60 64 L92 58 M60 67 L92 68 M60 70 L90 78" />
    </g>
  </g>
);

const Car: React.FC<GlyphProps> = ({ color, sw = 3, detail, detailOpacity = 1 }) => (
  <g {...line(color, sw)}>
    <path d="M12 66 L12 50 Q14 42 24 40 L32 22 Q34 18 40 18 L60 18 Q66 18 68 22 L76 40 Q86 42 88 50 L88 66 Z" />
    <path d="M34 38 L39 25 L61 25 L66 38 Z" />
    <ellipse cx={25} cy={52} rx={6} ry={4.5} />
    <ellipse cx={75} cy={52} rx={6} ry={4.5} />
    <rect x={18} y={66} width={12} height={10} rx={2} />
    <rect x={70} y={66} width={12} height={10} rx={2} />
    <g stroke={detail ?? color} opacity={detailOpacity}>
      <rect x={38} y={47} width={24} height={12} rx={2} />
      <path d="M38 51 L62 51 M38 55 L62 55" />
      <path d="M14 62 L86 62" />
    </g>
  </g>
);

const Dog: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M30 28 Q50 16 70 28 Q78 52 66 72 Q50 84 34 72 Q22 52 30 28 Z" />
    <path d="M31 28 Q14 32 16 62 Q24 64 28 52" />
    <path d="M69 28 Q86 32 84 62 Q76 64 72 52" />
    <circle cx={41} cy={46} r={3} />
    <circle cx={59} cy={46} r={3} />
    <ellipse cx={50} cy={60} rx={6} ry={4.5} />
    <path d="M50 65 Q50 72 43 72 M50 65 Q50 72 57 72" />
  </g>
);

const DogSide: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M24 44 L66 44 Q70 30 80 30 Q92 32 91 42 Q88 48 80 48 L72 56 L28 56 Q20 54 24 44 Z" />
    <path d="M80 32 Q74 40 77 47" />
    <path d="M30 56 L28 76 M40 56 L40 76 M62 56 L62 76 M70 54 L72 76" />
    <path d="M24 46 Q14 42 12 30" />
    <circle cx={84} cy={38} r={1.6} />
  </g>
);

const CarSide: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M8 64 L8 52 Q10 46 20 44 L33 31 Q37 28 43 28 L64 28 Q71 28 75 34 L83 44 Q93 46 93 55 L93 64 Z" />
    <path d="M37 34 L29 44 L53 44 L53 34 Z" />
    <path d="M57 34 L57 44 L79 44 L72 34 Z" />
    <circle cx={27} cy={64} r={8} />
    <circle cx={75} cy={64} r={8} />
  </g>
);

const Flame: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M50 90 Q24 82 27 58 Q30 44 40 34 Q40 48 48 50 Q43 30 56 10 Q60 30 71 40 Q80 54 74 68 Q69 86 50 90 Z" />
    <path d="M50 84 Q39 78 41 67 Q45 58 50 55 Q54 64 59 67 Q61 79 50 84 Z" />
  </g>
);

const Fireboat: React.FC<GlyphProps> = ({ color, sw = 3, detail, detailOpacity = 1 }) => (
  <g {...line(color, sw)}>
    <path d="M12 72 L88 72 L79 85 L21 85 Z" />
    <rect x={36} y={58} width={28} height={14} rx={2} />
    <path d="M46 58 L46 52 L54 52 L54 58" />
    <g stroke={detail ?? color} opacity={detailOpacity} strokeDasharray="2 6">
      <path d="M46 52 Q32 26 10 16" />
      <path d="M54 52 Q68 26 90 16" />
      <path d="M45 52 Q34 30 18 26" />
      <path d="M55 52 Q66 30 82 26" />
    </g>
    <path d="M6 92 Q16 88 26 92 Q36 96 46 92 Q56 88 66 92 Q76 96 94 91" />
  </g>
);

const Fox: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M12 16 L36 38 Q50 34 64 38 L88 16 L82 50 Q72 76 50 88 Q28 76 18 50 Z" />
    <path d="M34 54 L43 51 M66 54 L57 51" />
    <circle cx={50} cy={80} r={3.5} />
    <path d="M30 60 Q40 70 50 76 Q60 70 70 60" />
  </g>
);

const Train: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M6 70 L58 70 Q88 70 95 60 Q86 44 58 38 L6 38 Z" />
    <path d="M52 43 Q70 46 80 55 L54 55 Z" />
    <path d="M10 46 L44 46 M10 52 L44 52" strokeDasharray="5 4" />
    <path d="M6 62 L86 63" />
    <path d="M4 80 L96 80" />
  </g>
);

const Pool: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M22 30 L78 30 L94 76 L6 76 Z" />
    <path d="M27 36 L73 36 L86 70 L14 70 Z" opacity={0.55} />
    <path d="M18 76 L16 90 M82 76 L84 90" />
    {[
      [50, 44],
      [46.5, 50],
      [53.5, 50],
      [43, 56],
      [50, 56],
      [57, 56],
    ].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r={3} />
    ))}
  </g>
);

const Flower: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <ellipse
        key={a}
        cx={50}
        cy={24}
        rx={7}
        ry={12}
        transform={`rotate(${a} 50 40)`}
      />
    ))}
    <circle cx={50} cy={40} r={7} />
    <path d="M50 54 Q47 72 50 92" />
    <path d="M49 74 Q36 66 30 72 Q38 80 49 76" />
  </g>
);

const Ball: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <circle cx={50} cy={50} r={30} />
    <path d="M24 36 Q50 50 76 36 M24 64 Q50 50 76 64" />
  </g>
);

const Boat: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M10 62 L90 62 L78 78 L22 78 Z" />
    <path d="M50 62 L50 14 L76 54 L50 54" />
    <path d="M48 20 L28 54 L48 54" />
  </g>
);

const Plane: React.FC<GlyphProps> = ({ color, sw = 3 }) => (
  <g {...line(color, sw)}>
    <path d="M10 52 Q10 46 18 46 L82 46 Q94 48 94 52 Q94 56 82 58 L18 58 Q10 58 10 52 Z" />
    <path d="M44 46 L60 20 L68 20 L60 46 M44 58 L60 84 L68 84 L60 58" />
    <path d="M18 46 L12 34 L20 34 L28 46" />
  </g>
);

const MAP: Record<GlyphKind, React.FC<GlyphProps>> = {
  cat: Cat,
  car: Car,
  dog: Dog,
  dogSide: DogSide,
  carSide: CarSide,
  flame: Flame,
  fireboat: Fireboat,
  fox: Fox,
  train: Train,
  pool: Pool,
  flower: Flower,
  ball: Ball,
  boat: Boat,
  plane: Plane,
};

/** One subject as an SVG `<g>` in a 100×100 box. */
export const GlyphShape: React.FC<GlyphProps & { kind: GlyphKind }> = ({ kind, ...rest }) => {
  const G = MAP[kind];
  return <G {...rest} />;
};

/** A standalone glyph, sized in pixels. */
export const Glyph: React.FC<
  GlyphProps & { kind: GlyphKind; size?: number; style?: React.CSSProperties }
> = ({ kind, size = 120, style, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", ...style }}>
    <GlyphShape kind={kind} {...rest} />
  </svg>
);
