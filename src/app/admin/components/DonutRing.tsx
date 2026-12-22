"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

export type Slice = { name: string; value: number; color: string };

type Props = {
  data: Slice[];
  /** Index of the slice whose bubble is shown (hovered slice or legend row) */
  active: number | null;
  onActiveChange: (index: number | null) => void;
  /** Text inside the bubble, e.g. "62%" */
  formatShare: (share: number) => string;
  emptyText: string;
};

/**
 * Admin donut: a 200px ring with a 120px hole inside a 267px box. Slices run
 * clockwise from 12 o'clock. The active slice gets a white bubble with a soft
 * shadow on its outer edge, showing its share of the total.
 */
export default function DonutRing({ data, active, onActiveChange, formatShare, emptyText }: Props) {
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const hovered = active !== null && data[active]?.value > 0 ? data[active] : null;

  // Bubble centre: on the outer edge, at the middle of the slice (% of the box)
  let bubblePos: { left: string; top: string } | null = null;
  if (hovered && active !== null) {
    const before = data.slice(0, active).reduce((acc, d) => acc + d.value, 0);
    const midDeg = 90 - (360 * (before + hovered.value / 2)) / total;
    const rad = (midDeg * Math.PI) / 180;
    const R = 37.5; // outerRadius 75% of the half-width = 37.5% of the box
    bubblePos = { left: `${50 + R * Math.cos(rad)}%`, top: `${50 - R * Math.sin(rad)}%` };
  }

  return (
    <div className="relative w-[267px] h-[267px] max-w-full shrink-0">
      {total > 0 ? (
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              innerRadius="45%"
              outerRadius="75%"
              dataKey="value"
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              onMouseEnter={(_, index) => onActiveChange(index)}
              onMouseLeave={() => onActiveChange(null)}
            >
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.color} className="outline-none cursor-pointer" />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <div className="absolute inset-0 m-auto w-[200px] h-[200px] rounded-full border-[40px] border-gray-100 flex items-center justify-center text-gray-400 text-sm text-center">
          {emptyText}
        </div>
      )}

      {hovered && bubblePos && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2
            w-[30%] aspect-square rounded-full bg-white
            shadow-[0_0_40px_10px_rgba(0,0,0,0.08)]
            flex items-center justify-center"
          style={bubblePos}
        >
          <span className="text-[16px] font-medium text-black">
            {formatShare((hovered.value / total) * 100)}
          </span>
        </div>
      )}
    </div>
  );
}
