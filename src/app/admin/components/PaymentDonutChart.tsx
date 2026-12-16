"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

type Props = {
  successMonthly: number;
  successOneTime: number;
  failedMonthly: number;
  failedOneTime: number;
};

export default function PaymentStatusDonut({ successMonthly, successOneTime, failedMonthly, failedOneTime }: Props) {
  const data = [
    { name: "Successful Monthly", value: successMonthly, color: "#84cc16" },
    { name: "Successful One-Time", value: successOneTime, color: "#3f6212" },
    { name: "Failed Monthly", value: failedMonthly, color: "#ff5a1f" },
    { name: "Failed One-Time", value: failedOneTime, color: "#b91c1c" },
  ];

  const total = data.reduce((acc, item) => acc + item.value, 0);

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col lg:flex-row items-center justify-around gap-6">

      {/* Donut Chart */}
      <div className="relative w-[200px] h-[200px] sm:w-[260px] sm:h-[260px] shrink-0">

        {total > 0 ? (
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                innerRadius="40%"
                outerRadius="75%"
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full rounded-full border-[32px] sm:border-[42px] border-gray-100 flex items-center justify-center text-gray-400 text-sm text-center">
            No payments yet
          </div>
        )}
      </div>

      {/* Legend with share of all payments */}
      <div className="flex flex-col gap-3 sm:gap-4 w-full max-w-[340px]">

        <p className="text-[#3f6212] font-semibold">Payment status</p>

        {data.map((item, index) => (
          <div key={index} className="flex items-center justify-between">

            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-gray-600 text-sm">
                {item.name}
              </span>
            </div>

            <span className="font-semibold text-black">
              {item.value}
              {total > 0 && (
                <span className="ml-2 text-gray-400 font-normal text-sm">
                  ({Math.round((item.value / total) * 100)}%)
                </span>
              )}
            </span>

          </div>
        ))}

      </div>
    </div>
  );
}
