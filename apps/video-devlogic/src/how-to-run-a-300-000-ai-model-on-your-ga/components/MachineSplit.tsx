import React from "react";
import { ChipRow } from "../../shared/Chip";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Sub } from "../../shared/Type";
import { C } from "../../shared/theme";

/**
 * One machine and the split FreeToken solves for it: the tags that identify
 * the box, then the same `RouteSplit` with different lane thicknesses.
 *
 * Act 4 makes this claim three times in forty seconds. The argument only
 * lands if the three pictures are identical apart from the numbers, so the
 * layout is written once here rather than three times in the scene file.
 */
export const MachineSplit: React.FC<{
  tags: string[];
  /** 0…1 share of the missing experts shipped to the card. */
  gpu: number;
  /** 0…1 share computed on the processor. The two should sum to 1. */
  cpu: number;
  /** Frame the machine's tags land. */
  delay: number;
  /** Frame the lanes are drawn. */
  splitAt: number;
  /** One short line about why this box splits the way it does. */
  note?: string;
  noteAt?: number;
}> = ({ tags, gpu, cpu, delay, splitAt, note, noteAt = 0 }) => (
  <>
    <ChipRow delay={delay} stagger={6} size={27} items={tags} />

    <div style={{ height: 34 }} />

    <RouteSplit
      delay={splitAt}
      width={1480}
      height={430}
      nodeWidth={400}
      source={{ label: "missing experts", sub: "per token" }}
      branches={[
        {
          label: "over the bus",
          sub: "computed on the GPU",
          share: gpu,
          accent: C.neon,
        },
        {
          label: "straight from memory",
          sub: "computed on the CPU",
          share: cpu,
          accent: C.qwen,
        },
      ]}
    />

    {note ? (
      <>
        <div style={{ height: 26 }} />
        <Reveal delay={noteAt} y={16}>
          <Sub delay={0} size={34} color={C.gray}>
            {note}
          </Sub>
        </Reveal>
      </>
    ) : null}
  </>
);
