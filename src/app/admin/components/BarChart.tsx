"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import PeriodSelect from "./PeriodSelect";
import { DonationRow, formatMoney, lastMonthsTotals } from "../lib/donations";

type Range = "6" | "12";

const RANGES: { value: Range; label: string }[] = [
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
];

/** Axis labels in the design's style: 0$, 5K$, 12.5K$ */
const axisMoney = (v: number) =>
  v >= 1000 ? `${Number((v / 1000).toFixed(1))}K$` : `${Number(v.toFixed(0))}$`;

/** True on screens 640px and wider (re-renders when that changes). */
function useIsWide() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(min-width: 640px)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true, // server render: assume desktop
  );
}

/** Dashboard card: paid donations per month, with a link to the full list. */
export default function OverallDonations({ donations }: { donations: DonationRow[] }) {
  const [range, setRange] = useState<Range>("6");
  const data = lastMonthsTotals(donations, Number(range));
  const isWide = useIsWide();
  const tick = { fontSize: isWide ? 14 : 12, fill: "#7B7B7B" };
  // Each month needs ~40px to stay readable; narrower cards scroll sideways
  const minChartWidth = data.length * 40 + 56;

  return (
    <div className="bg-white rounded-[16px] border border-[#E5E5E5] p-5 sm:p-6 w-full h-full flex flex-col">

      {/* Title + range */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] font-medium text-[#455F0F]">Overall Donations</h2>
        <PeriodSelect value={range} options={RANGES} onChange={setRange} />
      </div>

      <div className="flex-1 min-h-[260px] mt-6 overflow-x-auto overflow-y-hidden">
        <div className="h-full min-h-[260px]" style={{ minWidth: minChartWidth }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 8 }} barCategoryGap="18%">
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={tick}
              tickMargin={12}
              interval={0} // never drop month labels
            />
            <YAxis
              width={56}
              axisLine={false}
              tickLine={false}
              tick={tick}
              tickFormatter={axisMoney}
              tickMargin={12}
            />
            <Tooltip
              cursor={false}
              formatter={(v) => [formatMoney(Number(v)), "Donations"]}
              contentStyle={{ borderRadius: 8, borderColor: "#E5E5E5" }}
            />
            {/* Pale full-height track behind each bar, rounded on all corners */}
            <Bar
              dataKey="value"
              name="Donations"
              fill="#455F0F"
              radius={8}
              background={{ fill: "#FAFDF3", radius: 8 }}
            />
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>

      <Link
        href="/admin/donations"
        className="mt-6 block w-full rounded-[12px] bg-[#FAFDF3] hover:bg-[#F1F8E2] transition py-4 text-center text-[18px] font-medium text-[#455F0F]"
      >
        View more Details
      </Link>
    </div>
  );
}
