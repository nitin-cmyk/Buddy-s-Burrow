"use client";

import { useState } from "react";
import PeriodSelect from "./PeriodSelect";
import DonutRing, { Slice } from "./DonutRing";
import { DonationRow, donationDate, formatMoney, totalsByType } from "../lib/donations";

type Period = "MTD" | "YTD" | "ALL";

const PERIODS: { value: Period; label: string; title: string }[] = [
  { value: "MTD", label: "MTD", title: "Month to date" },
  { value: "YTD", label: "YTD", title: "Year to date" },
  { value: "ALL", label: "All time", title: "All time" },
];

/** Donations whose payment date falls in the chosen period. */
function inPeriod(rows: DonationRow[], period: Period) {
  if (period === "ALL") return rows;
  const now = new Date();
  const start = period === "MTD"
    ? new Date(now.getFullYear(), now.getMonth(), 1)
    : new Date(now.getFullYear(), 0, 1);
  return rows.filter((d) => donationDate(d) >= start);
}

/** "12.22%", "50%", "100%" */
const formatShare = (share: number) => `${Number(share.toFixed(2))}%`;

/** Dashboard card: paid donations split into monthly vs one-time. */
export default function RevenueDistribution({ donations }: { donations: DonationRow[] }) {
  const [period, setPeriod] = useState<Period>("MTD");
  const [active, setActive] = useState<number | null>(null);

  const totals = totalsByType(inPeriod(donations, period));
  const data: Slice[] = [
    { name: "Monthly Payments", value: totals.monthly, color: "#90B73B" },
    { name: "One Time Payments", value: totals.oneTime, color: "#455F0F" },
  ];

  return (
    <div className="bg-white rounded-[16px] border border-[#E5E5E5] p-5 sm:p-6 w-full h-full">

      {/* Title + period */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] font-medium text-[#455F0F]">Revenue Distribution</h2>

        <PeriodSelect
          value={period}
          options={PERIODS}
          onChange={(p) => { setPeriod(p); setActive(null); }}
        />
      </div>

      <div className="flex justify-center my-2">
        <DonutRing
          data={data}
          active={active}
          onActiveChange={setActive}
          formatShare={formatShare}
          emptyText="No donations yet"
        />
      </div>

      {/* Legend + total */}
      <div className="flex flex-col gap-4">
        {data.map((d, i) => (
          <div
            key={d.name}
            className="flex items-center justify-between gap-3"
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
          >
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-[14px] text-[#7B7B7B]">{d.name}</span>
            </div>
            <span className="text-[17px] text-black">{formatMoney(d.value)}</span>
          </div>
        ))}

        <div className="flex items-center justify-between gap-3 border-t border-[#E5E5E5] pt-4">
          <span className="text-[16px] text-[#7B7B7B] pl-7">Total Contributions</span>
          <span className="text-[17px] text-black">{formatMoney(totals.total)}</span>
        </div>
      </div>
    </div>
  );
}
