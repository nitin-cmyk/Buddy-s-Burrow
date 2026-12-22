"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import PeriodSelect from "./PeriodSelect";
import { formatMoney } from "../lib/donations";

type Props = {
  data: { month: string; monthly: number; oneTime: number }[];
  years: number[];
  year: number;
  onYearChange: (year: number) => void;
};

const LIGHT = "#CFE1A3"; // monthly autopay
const DARK = "#455F0F"; // one-time

/** Axis labels in the design's style: 0$, 5K$, 12.5K$ */
const axisMoney = (v: number) =>
  v >= 1000 ? `${Number((v / 1000).toFixed(1))}K$` : `${Number(v.toFixed(0))}$`;

type Row = { month: string; monthly: number; oneTime: number; total: number };

/**
 * One bar per month: the light bar is the month's total, and the dark one-time
 * part is drawn inside it from the bottom, both with rounded corners.
 */
function MonthBar(props: { x?: number; y?: number; width?: number; height?: number; payload?: Row }) {
  const { x = 0, y = 0, width = 0, height = 0, payload } = props;
  if (!payload || payload.total <= 0 || height <= 0) return null;
  const darkHeight = (height * payload.oneTime) / payload.total;
  const r = Math.min(6, width / 2);
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={Math.min(r, height / 2)} fill={LIGHT} />
      {darkHeight > 0 && (
        <rect x={x} y={y + height - darkHeight} width={width} height={darkHeight} rx={Math.min(r, darkHeight / 2)} fill={DARK} />
      )}
    </g>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-[13px] shadow-sm">
      <p className="font-medium text-[#455F0F] mb-1">{row.month}</p>
      <p className="text-gray-600">Monthly: <span className="text-black">{formatMoney(row.monthly)}</span></p>
      <p className="text-gray-600">One-time: <span className="text-black">{formatMoney(row.oneTime)}</span></p>
    </div>
  );
}

export default function YearlyContribution({ data, years, year, onYearChange }: Props) {
  const rows: Row[] = data.map((d) => ({ ...d, total: d.monthly + d.oneTime }));
  const totalMonthly = data.reduce((sum, d) => sum + d.monthly, 0);
  const totalOneTime = data.reduce((sum, d) => sum + d.oneTime, 0);
  const empty = totalMonthly + totalOneTime === 0;

  return (
    <div className="bg-white rounded-[16px] p-4 sm:p-6 shadow-[0_0_12px_0_rgba(0,0,0,0.04)] w-full">

      {/* Header: centred title, year on the right */}
      <div className="relative flex items-center justify-between sm:justify-center gap-3 mb-4 sm:mb-6 min-h-[32px]">
        <h2 className="text-[20px] sm:text-[24px] font-medium text-[#455F0F]">
          Yearly Contribution
        </h2>
        <div className="sm:absolute sm:right-0">
          <PeriodSelect
            value={String(year)}
            options={years.map((y) => ({ value: String(y), label: String(y) }))}
            onChange={(y) => onYearChange(Number(y))}
          />
        </div>
      </div>

      {/* Chart: each month's light bar is the total, the dark bar inside it the one-time part */}
      <div className="overflow-x-auto overflow-y-hidden">
        <div className="relative h-[260px] sm:h-[300px] min-w-[540px]">
          <ResponsiveContainer>
            <BarChart data={rows} barCategoryGap="22%" margin={{ top: 10, right: 0, left: 0, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="#EEEEEE" />

              <XAxis
                dataKey="month"
                tick={{ fill: "#9CA3AF", fontSize: 14 }}
                axisLine={false}
                tickLine={false}
                tickMargin={12}
                interval={0}
              />

              <YAxis
                width={52}
                tick={{ fill: "#9CA3AF", fontSize: 13 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={axisMoney}
              />

              <Tooltip content={<ChartTooltip />} cursor={{ fill: "#FAFDF3" }} />

              <Bar dataKey="total" shape={<MonthBar />} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>

          {empty && (
            <p className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm pointer-events-none">
              No donations received in {year}
            </p>
          )}
        </div>
      </div>

      {/* Footer legend */}
      <div className="flex flex-col md:flex-row justify-center gap-3 md:gap-16 mt-4 sm:mt-6 text-[15px]">
        <div className="flex items-center gap-3">
          <span className="w-4 h-4 shrink-0 rounded-full" style={{ backgroundColor: LIGHT }} />
          <span className="text-[#7B7B7B] flex-1 md:flex-none">Total Monthly Payment Contributions</span>
          <span className="text-black md:ml-8">{formatMoney(totalMonthly)}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-4 h-4 shrink-0 rounded-full" style={{ backgroundColor: DARK }} />
          <span className="text-[#7B7B7B] flex-1 md:flex-none">Total One Time Contributions</span>
          <span className="text-black md:ml-8">{formatMoney(totalOneTime)}</span>
        </div>
      </div>
    </div>
  );
}
