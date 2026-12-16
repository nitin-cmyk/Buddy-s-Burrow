"use client";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { formatMoney } from "../lib/donations";

const COLORS = ["#90B73B", "#455F0F"];

type Props = { monthly: number; oneTime: number };

export default function DonutChart({ monthly, oneTime }: Props) {
  const data = [
    { name: "Monthly", value: monthly },
    { name: "One-time", value: oneTime },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      {monthly + oneTime > 0 ? (
        <PieChart width={255} height={250}>
          <Pie
            data={data}
            innerRadius={60}
            outerRadius={100}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => formatMoney(Number(v))} />
        </PieChart>
      ) : (
        <div className="w-[180px] h-[180px] sm:w-[200px] sm:h-[200px] m-[25px] rounded-full border-[36px] sm:border-[40px] border-gray-100 flex items-center justify-center text-gray-400 text-xs text-center">
          No donations yet
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-gray-600">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
            {d.name}
            <span className="font-semibold text-black">{formatMoney(d.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
