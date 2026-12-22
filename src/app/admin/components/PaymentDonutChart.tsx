"use client";

import { useState } from "react";
import DonutRing, { Slice } from "./DonutRing";

type Props = {
  successMonthly: number;
  successOneTime: number;
  failedMonthly: number;
  failedOneTime: number;
};

export default function PaymentStatusDonut({ successMonthly, successOneTime, failedMonthly, failedOneTime }: Props) {
  const data: Slice[] = [
    { name: "Successful Monthly Autopays", value: successMonthly, color: "#90B73B" },
    { name: "Successful One-Time Payments", value: successOneTime, color: "#455F0F" },
    { name: "Failed Monthly Autopays", value: failedMonthly, color: "#FF5A1E" },
    { name: "Failed One-Time Payments", value: failedOneTime, color: "#B91C1C" },
  ];

  // Slice (or legend row) under the pointer; its share shows in a bubble
  const [active, setActive] = useState<number | null>(null);

  return (
    <div
      aria-label="Payment status"
      className="bg-white rounded-[16px] p-4 sm:p-8 shadow-[0_0_12px_0_rgba(0,0,0,0.04)] flex flex-col lg:flex-row items-center justify-around gap-6"
    >

      <DonutRing
        data={data}
        active={active}
        onActiveChange={setActive}
        formatShare={(share) => `${Math.round(share)}%`}
        emptyText="No payments yet"
      />

      {/* Legend: number of payments per group */}
      <div className="flex flex-col gap-4 w-full max-w-[500px]">
        {data.map((item, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4"
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-[#7B7B7B] text-[15px] sm:text-[16px]">{item.name}</span>
            </div>
            <span className="text-black text-[20px] sm:text-[22px]">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
