"use client";

import { ChevronDown } from "lucide-react";

type Option<T extends string> = { value: T; label: string; title?: string };

/** Small borderless dropdown used in the top-right of dashboard cards. */
export default function PeriodSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="relative shrink-0">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label="Period"
        title={options.find((o) => o.value === value)?.title}
        className="appearance-none bg-transparent text-[14px] text-[#455F0F] font-medium pl-2 pr-7 py-1 rounded-md cursor-pointer hover:bg-[#F7FAF0] focus:outline-none focus:ring-2 focus:ring-[#90B73B]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} title={o.title}>{o.label}</option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[#455F0F]" />
    </div>
  );
}
