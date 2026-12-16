"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatMoney } from "../lib/donations";

type Props = {
  data: { month: string; monthly: number; oneTime: number }[];
  years: number[];
  year: number;
  onYearChange: (year: number) => void;
};

export default function YearlyContribution({ data, years, year, onYearChange }: Props) {
  const totalMonthly = data.reduce((sum, d) => sum + d.monthly, 0);
  const totalOneTime = data.reduce((sum, d) => sum + d.oneTime, 0);
  const empty = totalMonthly + totalOneTime === 0;

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-md w-full">

      {/* Header */}
      <div className="flex justify-between items-center gap-3 mb-4 sm:mb-6">
        <h2 className="text-[#3f6212] text-lg sm:text-xl font-semibold">
          Yearly Contribution
        </h2>

        <select
          value={year}
          onChange={(e) => onYearChange(Number(e.target.value))}
          aria-label="Year"
          className="text-[#3f6212] font-medium bg-transparent cursor-pointer outline-none"
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Chart */}
      <div className="w-full h-[240px] sm:h-[300px] relative">
        <ResponsiveContainer>
          <BarChart data={data} barCategoryGap="20%" margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>

            <XAxis
              dataKey="month"
              tick={{ fill: "#9ca3af", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={4}
            />

            <YAxis
              width={52}
              tick={{ fill: "#9ca3af", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => formatMoney(v)}
            />

            <Tooltip formatter={(v) => formatMoney(Number(v))} />

            {/* Light green (top) */}
            <Bar
              dataKey="monthly"
              name="Monthly"
              stackId="a"
              fill="#cfe7b0"
              radius={[10, 10, 0, 0]}
            />

            {/* Dark green (bottom) */}
            <Bar
              dataKey="oneTime"
              name="One-time"
              stackId="a"
              fill="#3f6212"
              radius={[10, 10, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>

        {empty && (
          <p className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm pointer-events-none">
            No donations received in {year}
          </p>
        )}
      </div>

      {/* Footer Legend */}
      <div className="flex flex-col md:flex-row justify-between gap-3 md:gap-8 mt-4 sm:mt-6 text-sm text-gray-600">

        <div className="flex items-center gap-2 md:flex-1">
          <div className="w-4 h-4 shrink-0 rounded-full bg-[#cfe7b0]" />
          <span className="flex-1">Total Monthly Payment Contributions</span>
          <span className="font-semibold text-black">{formatMoney(totalMonthly)}</span>
        </div>

        <div className="flex items-center gap-2 md:flex-1">
          <div className="w-4 h-4 shrink-0 rounded-full bg-[#3f6212]" />
          <span className="flex-1">Total One Time Contributions</span>
          <span className="font-semibold text-black">{formatMoney(totalOneTime)}</span>
        </div>

      </div>
    </div>
  );
}
