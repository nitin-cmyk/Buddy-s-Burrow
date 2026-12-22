"use client";

import { useEffect, useMemo, useState } from "react";
import YearlyBarChart from "../components/YearlyBarChart";
import PaymentStatusDonut from "../components/PaymentDonutChart";
import GoBack from "../components/GoBack";
import { SlidersHorizontal, ChevronDown, Search } from "lucide-react";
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
    succeeded: "bg-[#90B73B] border border-[#90B73B] text-white",
    failed: "border border-[#B91C1C] text-[#B91C1C]",
    pending: "border border-[#C89100] text-[#C89100]",
    expired: "border border-gray-400 text-gray-500",
};

/** Search across donor name, email and the Stripe reference. */
function matchesSearch(d: DonationRow, query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [d.donor?.full_name, d.donor?.email, transactionId(d)]
        .some((v) => v?.toLowerCase().includes(q));
}

/** 01-01-2026 */
const formatDate = (d: DonationRow) => {
    const date = donationDate(d);
    return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
};

const typeName = (d: DonationRow) => (d.frequency === "MONTHLY" ? "Monthly Autopay" : "Single Contribution");

/** "$ 50" */
const amountText = (d: DonationRow) => formatMoney(d.amount, d.currency).replace(/^\$/, "$ ");

function StatusBadge({ status }: { status: DonationRow["status"] }) {
    return (
        <span className={`inline-block min-w-[96px] text-center px-4 py-1.5 rounded-[4px] text-[12px] font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}>
            {STATUS_LABEL[status]}
        </span>
    );
}

export default function DonationsPage() {
    const [rows, setRows] = useState<DonationRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<Filter>("All donations");
    const [year, setYear] = useState(new Date().getFullYear());
    const [query, setQuery] = useState("");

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
    const visible = useMemo(
        () => applyFilter(rows, filter).filter((d) => matchesSearch(d, query)),
        [rows, filter, query],
    );
    const noneText = rows.length === 0 ? "No donations yet." : "No donations match your search or filter.";

    return (
        <div className="min-h-screen">

            {/* Page title for screen readers; the breadcrumb shows it visually */}
            <h1 className="sr-only">Donations overview</h1>

            <GoBack href="/admin/dashboard" className="mb-6 sm:mb-10" />

            {error && (
                <p role="alert" className="mb-6 text-red-600">{error}</p>
            )}

            {/* Charts */}
            <div className="flex flex-col gap-4 sm:gap-6">
                <YearlyBarChart data={yearly} years={years} year={year} onYearChange={setYear} />
                <PaymentStatusDonut {...counts} />
            </div>

            <div className="bg-white rounded-[12px] border border-[#E5E5E5] p-3 sm:p-3 mt-6 sm:mt-10">

                {/* Search + filters */}
                <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
                    <label className="relative flex-1 max-w-[600px]">
                        <span className="sr-only">Search donations</span>
                        <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search"
                            className="w-full border border-[#BDBDBD] rounded-[4px] pl-11 pr-3 py-3 text-[15px] text-[#00360C] placeholder:text-gray-500 focus:outline-none focus:border-[#90B73B]"
                        />
                    </label>

                    <div className="pr-2 sm:pr-4">
                        <FilterDropdown selected={filter} onSelect={setFilter} />
                    </div>
                </div>

                {!loading && (query || filter !== "All donations") && (
                    <p className="text-[13px] text-gray-500 mb-3 px-1">
                        {visible.length} {visible.length === 1 ? "donation" : "donations"} found
                    </p>
                )}

                {/* CARD LIST (phones, tablets, small laptops) */}
                <div className="xl:hidden grid sm:grid-cols-2 gap-3">
                    {loading && <p className="sm:col-span-2 py-8 text-center text-gray-500">Loading donations…</p>}

                    {!loading && visible.length === 0 && (
                        <p className="sm:col-span-2 py-8 text-center text-gray-500 border border-[#D9D9D9] rounded-[12px]">
                            {noneText}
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
                                <StatusBadge status={d.status} />
                                <span>{typeName(d)}{d.subscription_canceled_at ? " (cancelled)" : ""}</span>
                                <span>{formatDate(d)}</span>
                            </div>

                            <p className="mt-2 font-mono text-[11px] text-gray-400 break-all">{transactionId(d)}</p>
                        </div>
                    ))}
                </div>

                {/* TABLE (wide screens) */}
                <div className="hidden xl:block overflow-auto border border-[#D9D9D9] rounded-[12px]">

                    <table className="w-full min-w-[680px] border-collapse">

                        {/* HEADER */}
                        <thead className="text-[#00360C] text-[18px]">
                            <tr>
                                <th className="px-4 py-5 border-r border-b border-[#D9D9D9] text-left font-medium">Donor Name</th>
                                <th className="px-4 py-5 border-r border-b border-[#D9D9D9] text-left font-medium">Transaction ID</th>
                                <th className="px-4 py-5 border-r border-b border-[#D9D9D9] text-left font-medium">Date</th>
                                <th className="px-4 py-5 border-r border-b border-[#D9D9D9] text-left font-medium">Type</th>
                                <th className="px-4 py-5 border-r border-b border-[#D9D9D9] text-left font-medium">Amount ($)</th>
                                <th className="px-4 py-5 border-b border-[#D9D9D9] text-center font-medium">Status</th>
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
                                        {noneText}
                                    </td>
                                </tr>
                            )}

                            {!loading && visible.map((d) => (
                                <tr key={d.id} className="text-[#00360C] text-[14px] align-middle">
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
                                        {formatDate(d)}
                                    </td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9]">
                                        {typeName(d)}
                                        {d.subscription_canceled_at && <p className="text-gray-500 text-[12px]">Cancelled</p>}
                                    </td>
                                    <td className="px-4 py-4 border-r border-b border-[#D9D9D9] font-medium whitespace-nowrap">
                                        {amountText(d)}
                                    </td>

                                    <td className="px-4 py-4 border-b border-[#D9D9D9] text-center">
                                        <StatusBadge status={d.status} />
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
