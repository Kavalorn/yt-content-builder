import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type GraphLayer = {
  /** Caption under the column. */
  label?: string;
  sub?: string;
  /** How many units stand in this layer. */
  nodes: number;
  accent?: string;
};

const rnd = (a: number, b: number, seed: number) => {
  const x = Math.sin(a * 91.7 + b * 47.3 + seed * 13.9) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A wiring diagram: columns of units, many edges between them, and one route
 * through the mess that is lit.
 *
 * `FlowChain` and `StageRail` both draw a pipeline — one box per step, one
 * arrow between them — which asserts that the path is the only path. The claim
 * a connectome makes is the opposite: there are thousands of possible routes,
 * the anatomy picks one, and the picture is only honest if the alternatives are
 * on screen unlit while it does. `RouteSplit` and `BranchFork` have a single
 * branch point and no depth. So: layers of anonymous nodes, deterministic
 * fan-out, and a `path` that names the cells it passes through while every
 * other wire stays visible behind it.
 */
export const CircuitGraph: React.FC<{
  layers: GraphLayer[];
  /** Node index per layer that forms the lit route; `null` skips that layer. */
  path?: (number | null)[];
  /** Frame the route lights up. */
  pathAt?: number;
  pathColor?: string;
  /** Names printed beside the lit nodes, one per layer. */
  pathLabels?: (string | null)[];
  /** Frame a signal starts running the route, and how long one trip takes. */
  pulseAt?: number;
  pulseEvery?: number;
  /** Edges each node draws into the next layer. */
  fan?: number;
  width?: number;
  height?: number;
  nodeRadius?: number;
  accent?: string;
  seed?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  layers,
  path,
  pathAt = 0,
  pathColor = C.neon,
  pathLabels,
  pulseAt,
  pulseEvery = 42,
  fan = 2,
  width = 1420,
  height = 520,
  nodeRadius = 11,
  accent = C.teal,
  seed = 5,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const padX = 90;
  const padY = 54;
  const n = layers.length;

  const lx = (i: number) => padX + ((width - padX * 2) * i) / Math.max(1, n - 1);
  const ny = (count: number, j: number) =>
    padY + (height - padY * 2) * ((j + 0.5) / count);

  const lit = interpolate(frame, [pathAt, pathAt + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Every edge in the field, computed once and deterministically.
  const edges: { x1: number; y1: number; x2: number; y2: number; at: number }[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const a = layers[i].nodes;
    const b = layers[i + 1].nodes;
    for (let j = 0; j < a; j += 1) {
      for (let k = 0; k < fan; k += 1) {
        const t = Math.floor(rnd(i * 10 + j, k, seed) * b) % b;
        edges.push({
          x1: lx(i),
          y1: ny(a, j),
          x2: lx(i + 1),
          y2: ny(b, t),
          at: delay + i * stagger,
        });
      }
    }
  }

  // The lit route, as a polyline through the named nodes.
  const route: { x: number; y: number }[] = [];
  if (path) {
    path.forEach((j, i) => {
      if (j === null || i >= n) return;
      route.push({ x: lx(i), y: ny(layers[i].nodes, j) });
    });
  }

  const segLen = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y));
  const total = segLen.reduce((s, v) => s + v, 0);

  let pulse: { x: number; y: number } | null = null;
  if (pulseAt !== undefined && frame >= pulseAt && total > 0) {
    const t = ((frame - pulseAt) % pulseEvery) / pulseEvery;
    let walk = t * total;
    for (let i = 0; i < segLen.length; i += 1) {
      if (walk <= segLen[i]) {
        const f = segLen[i] === 0 ? 0 : walk / segLen[i];
        pulse = {
          x: route[i].x + (route[i + 1].x - route[i].x) * f,
          y: route[i].y + (route[i + 1].y - route[i].y) * f,
        };
        break;
      }
      walk -= segLen[i];
    }
  }

  return (
    <div style={{ position: "relative", width, ...style }}>
      <svg width={width} height={height} style={{ display: "block" }}>
        {edges.map((e, i) => {
          const p = interpolate(frame, [e.at, e.at + 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <line
              key={i}
              x1={e.x1}
              y1={e.y1}
              x2={e.x1 + (e.x2 - e.x1) * p}
              y2={e.y1 + (e.y2 - e.y1) * p}
              stroke={`${accent}44`}
              strokeWidth={1}
            />
          );
        })}

        {route.length > 1 ? (
          <polyline
            points={route.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={pathColor}
            strokeWidth={3}
            strokeLinejoin="round"
            opacity={lit}
            style={{ filter: `drop-shadow(0 0 10px ${pathColor}aa)` }}
          />
        ) : null}

        {layers.map((layer, i) =>
          Array.from({ length: layer.nodes }, (_, j) => {
            const d = delay + i * stagger;
            const p = interpolate(frame, [d, d + 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            const onPath = path?.[i] === j;
            const color = onPath ? pathColor : (layer.accent ?? accent);
            return (
              <g key={`${i}-${j}`} opacity={p}>
                {onPath ? (
                  <circle
                    cx={lx(i)}
                    cy={ny(layer.nodes, j)}
                    r={nodeRadius + 10}
                    fill={pathColor}
                    opacity={0.18 * lit}
                  />
                ) : null}
                <circle
                  cx={lx(i)}
                  cy={ny(layer.nodes, j)}
                  r={nodeRadius}
                  fill={onPath ? color : `${color}22`}
                  fillOpacity={onPath ? 0.25 + 0.75 * lit : 1}
                  stroke={color}
                  strokeWidth={onPath ? 2.5 : 1.5}
                  strokeOpacity={onPath ? 0.4 + 0.6 * lit : 0.75}
                />
              </g>
            );
          }),
        )}

        {pulse ? (
          <circle
            cx={pulse.x}
            cy={pulse.y}
            r={9}
            fill={pathColor}
            style={{ filter: `drop-shadow(0 0 14px ${pathColor})` }}
          />
        ) : null}
      </svg>

      {layers.map((layer, i) => {
        const d = delay + i * stagger;
        const p = interpolate(frame, [d, d + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const name = pathLabels?.[i];
        const j = path?.[i];
        return (
          <React.Fragment key={i}>
            {layer.label ? (
              <div
                style={{
                  position: "absolute",
                  left: lx(i),
                  top: height + 6,
                  width: 260,
                  marginLeft: -130,
                  textAlign: "center",
                  opacity: p,
                }}
              >
                <div style={{ fontFamily: F.bold, fontSize: 24, color: C.white }}>
                  {layer.label}
                </div>
                {layer.sub ? (
                  <div style={{ fontFamily: F.regular, fontSize: 19, color: C.gray }}>
                    {layer.sub}
                  </div>
                ) : null}
              </div>
            ) : null}
            {name && j !== null && j !== undefined ? (
              <div
                style={{
                  position: "absolute",
                  left: lx(i),
                  top: ny(layer.nodes, j) - 48,
                  width: 240,
                  marginLeft: -120,
                  textAlign: "center",
                  opacity: lit,
                  fontFamily: F.mono,
                  fontSize: 23,
                  color: pathColor,
                  textShadow: textGlow(pathColor, 0.8),
                  whiteSpace: "nowrap",
                }}
              >
                {name}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
