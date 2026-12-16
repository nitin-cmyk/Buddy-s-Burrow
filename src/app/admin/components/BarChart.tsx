"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { formatMoney } from "../lib/donations";

type Props = { data: { name: string; value: number }[] };

export default function DonationsChart({ data }: Props) {
  return (
    <div className="flex flex-col items-center w-full max-w-[450px]">
      <div className="w-full h-[220px] sm:h-[250px]">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis width={52} tick={{ fontSize: 12 }} tickFormatter={(v: number) => formatMoney(v)} />
            <Tooltip formatter={(v) => formatMoney(Number(v))} />
            <Bar dataKey="value" name="Donations" fill="#3f6212" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm text-gray-600 text-center">Donations received, last 6 months</p>
    </div>
  );
}
