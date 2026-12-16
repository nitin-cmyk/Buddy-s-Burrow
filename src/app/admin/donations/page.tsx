"use client";

import { useEffect, useMemo, useState } from "react";
import YearlyBarChart from "../components/YearlyBarChart";
import PaymentStatusDonut from "../components/PaymentDonutChart";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
import {
    DonationRow,
    STATUS_LABEL,
    donationDate,
    donationYears,
    fetchDonations,
    formatMoney,
    monthlyBreakdown,
    statusCounts,
    transactionId,
    typeLabel,
} from "../lib/donations";

const FILTERS = ["All donations", "Last week", "Last 30 Days", "Monthly AutoPay's", "Failed / Abandoned"] as const;
type Filter = (typeof FILTERS)[number];

const DAY = 24 * 60 * 60 * 1000;

function applyFilter(rows: DonationRow[], filter: Filter) {
    const now = Date.now();
    switch (filter) {
        case "Last week":
            return rows.filter((d) => now - donationDate(d).getTime() <= 7 * DAY);
        case "Last 30 Days":
            return rows.filter((d) => now - donationDate(d).getTime() <= 30 * DAY);
        case "Monthly AutoPay's":
            return rows.filter((d) => d.frequency === "MONTHLY");
        case "Failed / Abandoned":
            return rows.filter((d) => d.status === "failed" || d.status === "expired");
        default:
            return rows;
    }
}

const STATUS_STYLE: Record<DonationRow["status"], string> = {
    succeeded: "bg-[#90B73B] text-white",
    failed: "border border-red-500 text-red-500",
    pending: "border border-[#C89100] text-[#C89100]",
    expired: "border border-gray-400 text-gray-500",
};

export default function DonationsPage() {
    const [rows, setRows] = useState<DonationRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<Filter>("All donations");
    const [year, setYear] = useState(new Date().getFullYear());

    useEffect(() => {
        fetchDonations()
            .then(setRows)
            .catch((err) => {
                console.error("Failed to load donations:", err);
                setError("Couldn't load donations. Please refresh the page.");
            })
            .finally(() => setLoading(false));
    }, []);

    const years = useMemo(() => donationYears(rows), [rows]);
    const yearly = useMemo(() => monthlyBreakdown(rows, year), [rows, year]);
    const counts = useMemo(() => statusCounts(rows), [rows]);
    const visible = useMemo(() => applyFilter(rows, filter), [rows, filter]);

    return (
        <div className="min-h-screen bg-[#f5f7f2] rounded-xl p-3 sm:p-6">

            {/* Page Header */}
            <div className="mb-4 sm:mb-6 px-1 sm:px-0">
                <h1 className="text-[22px] sm:text-2xl font-bold text-[#3f6212]">
                    Donations Dashboard
                </h1>
                <p className="text-gray-500 text-sm">
                    Overview of all contributions and trends
                </p>
            </div>

            {error && (
                <p role="alert" className="mb-6 text-red-600">{error}</p>
            )}

            {/* Charts */}
            <div className="flex flex-col gap-4 sm:gap-6">
                <YearlyBarChart data={yearly} years={years} year={year} onYearChange={setYear} />
                <PaymentStatusDonut {...counts} />
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm mt-6 sm:mt-10">

                <div className="flex justify-between items-center gap-3 mb-4">
                    <h2 className="text-[20px] sm:text-[25px] font-semibold text-[#455F0F]">
                        Donations List
                        {!loading && (
                            <span className="block sm:inline sm:ml-3 text-[13px] sm:text-[14px] font-normal text-gray-500">
                                {visible.length} {visible.length === 1 ? "donation" : "donations"}
                            </span>
                        )}
                    </h2>

                    <FilterDropdown selected={filter} onSelect={setFilter} />

                </div>

                {/* CARD LIST (phones, tablets, small laptops) */}
                <div className="xl:hidden grid sm:grid-cols-2 gap-3">
                    {loading && <p className="sm:col-span-2 py-8 text-center text-gray-500">Loading donations…</p>}

                    {!loading && visible.length === 0 && (
                        <p className="sm:col-span-2 py-8 text-center text-gray-500 border border-[#D9D9D9] rounded-[12px]">
                            {rows.length === 0 ? "No donations yet." : "No donations match this filter."}
                        </p>
                    )}

                    {!loading && visible.map((d) => (
                        <div key={d.id} className="border border-[#D9D9D9] rounded-[12px] p-4 text-[#00360C] text-[14px]">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-medium">{d.donor?.full_name ?? "Unknown donor"}</p>
                                    {d.donor?.email && <p className="text-gray-500 text-[12px] break-all">{d.donor.email}</p>}
                                    {d.donor?.phone && <p className="text-gray-500 text-[12px]">{d.donor.phone}</p>}
                                </div>
                                <p className="font-semibold text-[16px] whitespace-nowrap">{formatMoney(d.amount, d.currency)}</p>
                            </div>

                            {d.message && <p className="text-gray-500 text-[12px] italic mt-2">“{d.message}”</p>}

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-3 text-[12px] text-gray-600">
                                <span className={`px-3 py-1 rounded-[4px] font-medium whitespace-nowrap ${STATUS_STYLE[d.status]}`}>
                                    {STATUS_LABEL[d.status]}
                                </span>
                                <span>{typeLabel(d)}</span>
                                <span>{donationDate(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                            </div>

                            <p className="mt-2 font-mono text-[11px] text-gray-400 break-all">{transactionId(d)}</p>
                        </div>
                    ))}
                </div>

                {/* TABLE (wide screens) */}
                <div className="hidden xl:block overflow-auto border border-[#D9D9D9] rounded-[12px]">

                    <table className="w-full min-w-[680px] border-collapse">

                        {/* HEADER */}
                        <thead className="text-[#00360C] text-[16px]">
                            <tr>
                                <th className="px-4 py-4 border-r border-b border-[#D9D9D9] text-left font-medium">Donor</th>
                                <th className="px-4 py-4 border-r border-b border-[#D9D9D9] text-left font-medium">Transaction ID</th>
                                <th className="px-4 py-4 border-r border-b border-[#D9D9D9] text-left font-medium">Date</th>
                                <th className="px-4 py-4 border-r border-b border-[#D9D9D9] text-left font-medium">Type</th>
                                <th className="px-4 py-4 border-r border-b border-[#D9D9D9] text-left font-medium">Amount ($)</th>
                                <th className="px-4 py-4 border-b border-[#D9D9D9] text-left font-medium">Status</th>
                            </tr>
                        </thead>

                        {/* BODY */}
                        <tbody>
                            {loading && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">Loading donations…</td>
                                </tr>
                            )}

                            {!loading && visible.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                                        {rows.length === 0 ? "No donations yet." : "No donations match this filter."}
                                    </td>
                                </tr>
                            )}

                            {!loading && visible.map((d) => (
                                <tr key={d.id} className="text-[#00360C] text-[14px] align-top">
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9]">
                                        <p className="font-medium">{d.donor?.full_name ?? "Unknown donor"}</p>
                                        {d.donor?.email && <p className="text-gray-500 text-[12px] break-all">{d.donor.email}</p>}
                                        {d.donor?.phone && <p className="text-gray-500 text-[12px]">{d.donor.phone}</p>}
                                        {d.message && <p className="text-gray-500 text-[12px] italic mt-1">“{d.message}”</p>}
                                    </td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9] font-mono text-[12px] break-all">
                                        {transactionId(d)}
                                    </td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9] whitespace-nowrap">
                                        {donationDate(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                    </td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9]">{typeLabel(d)}</td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9] font-medium">
                                        {formatMoney(d.amount, d.currency)}
                                    </td>

                                    <td className="px-6 py-4 border-b border-[#D9D9D9]">
                                        <span className={`px-5 py-1.5 rounded-[4px] text-[12px] font-medium whitespace-nowrap ${STATUS_STYLE[d.status]}`}>
                                            {STATUS_LABEL[d.status]}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function FilterDropdown({ selected, onSelect }: { selected: Filter; onSelect: (f: Filter) => void }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="relative inline-block">

            {/* BUTTON */}
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 text-[#3C5E0E] font-medium whitespace-nowrap text-[14px] sm:text-[16px]"
                aria-haspopup="listbox"
                aria-expanded={open}
            >
                <SlidersHorizontal size={18} />
                {selected === "All donations" ? "Filters" : selected}
                <ChevronDown size={16} />
            </button>

            {/* DROPDOWN */}
            {open && (
                <div role="listbox" className="absolute right-0 mt-3 w-44 max-w-[calc(100vw-2rem)] bg-white rounded-[8px] shadow-[1px_1px_5px_0px_#00000040] overflow-hidden z-50">

                    {FILTERS.map((opt, i) => (
                        <div
                            key={opt}
                            role="option"
                            aria-selected={opt === selected}
                            onClick={() => {
                                onSelect(opt);
                                setOpen(false);
                            }}
                            className={`py-4 text-center cursor-pointer text-[#3C5E0E] text-[12px] hover:bg-[#F6FBE9] ${opt === selected ? "bg-[#F6FBE9] font-semibold" : ""} ${i !== FILTERS.length - 1 ? "border-b border-[#E3E3E3]" : ""
                                }`}
                        >
                            {opt}
                        </div>
                    ))}

                </div>
            )}
        </div>
    );
}
