"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Leaf, Globe, DollarSign } from "lucide-react";
import RevenueDistribution from "../components/DonutChart";
import OverallDonations from "../components/BarChart";
import { supabase } from "@/lib/supabaseClient";
import { todayLocal } from "../lib/dates";
import { DonationRow, fetchDonations, formatMoney, totalsByType } from "../lib/donations";

type Counts = { courses: number | null; events: number | null; blogs: number | null };


export default function AdminDashboard() {
    const [counts, setCounts] = useState<Counts>({ courses: null, events: null, blogs: null });
    const [donations, setDonations] = useState<DonationRow[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            const [courses, events, blogs] = await Promise.all([
                supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "published"),
                supabase.from("events").select("id", { count: "exact", head: true }).gte("event_date", todayLocal()),
                supabase.from("news_recaps").select("id", { count: "exact", head: true }).eq("status", "published"),
            ]);

            for (const r of [courses, events, blogs]) {
                if (r.error) console.error("Dashboard count failed:", r.error);
            }

            setCounts({
                courses: courses.count ?? null,
                events: events.count ?? null,
                blogs: blogs.count ?? null,
            });
        };

        load();

        fetchDonations()
            .then(setDonations)
            .catch((err) => {
                console.error("Failed to load donations:", err);
                setError("Couldn't load donation figures.");
                setDonations([]);
            });
    }, []);

    const totals = donations ? totalsByType(donations) : null;
    const show = (n: number | null) => (n === null ? "–" : String(n));

    return (
        <div className="min-h-screen bg-[#FEFFFD]">
            <main>
                <div className="lg:p-4">

                    <h1 className="text-[22px] sm:text-[25px] font-medium text-[#455F0F] mb-4 sm:mb-6">Dashboard</h1>

                    {/* STAT CARDS */}
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">

                        <Stat icon={<BookOpen size={24} />} value={show(counts.courses)} label="Courses" sub="Published courses" href="/admin/courses" />
                        <Stat icon={<Leaf size={24} />} value={show(counts.events)} label="Events" sub="Upcoming events" href="/admin/events" />
                        <Stat icon={<Globe size={24} />} value={show(counts.blogs)} label="Blogs" sub="News & Recaps posted" href="/admin/news&recaps" />
                        <Stat
                            icon={<DollarSign size={24} />}
                            value={totals ? formatMoney(totals.total) : "–"}
                            label=""
                            sub="Total donations received"
                            href="/admin/donations"
                        />

                    </div>

                    <h2 className="text-[20px] sm:text-[22px] font-medium text-[#455F0F] mb-4">Donations Overview</h2>

                    {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}

                    {donations === null ? (
                        <p className="text-gray-500 py-10 text-center">Loading donation figures…</p>
                    ) : (
                        // Revenue Distribution (~40%) beside Overall Donations (~60%), same
                        // height; stacked below 1280px so the bar chart gets the full width
                        <div className="grid grid-cols-1 xl:grid-cols-[2fr_3fr] gap-4 sm:gap-6 items-stretch">
                            <RevenueDistribution donations={donations} />
                            <OverallDonations donations={donations} />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

function Stat({ icon, value, label, sub, href }: { icon: React.ReactNode; value: string; label: string; sub: string; href: string }) {
    return (
        <Link href={href} className="block min-w-0 bg-white rounded-[16px] p-4 sm:p-6 shadow-[1px_1px_2px_0px_#0000001A,-1px_-1px_2px_0px_#0000001A] relative hover:shadow-md transition">

            {/* ICON TOP RIGHT */}
            <div className="absolute top-3 right-3 sm:top-5 sm:right-5 text-[#455F0F] [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-6 sm:[&>svg]:h-6">
                {icon}
            </div>

            {/* VALUE + LABEL */}
            <div className="flex flex-wrap items-end gap-x-3 gap-y-1 mt-4 pr-6 sm:pr-0">
                <span className="text-[30px] sm:text-[42px] font-medium text-[#455F0F] leading-none break-all">
                    {value}
                </span>

                {label && (
                    <span className="text-[15px] sm:text-[18px] text-[#00360C]">
                        {label}
                    </span>
                )}
            </div>

            {/* DIVIDER */}
            <div className="border-t-[0.5px] border-[#D9D9D9] my-3 sm:my-5"></div>

            {/* SUBTEXT */}
            <p className="text-[12px] sm:text-[14px] text-[#00360C]">
                {sub}
            </p>

        </Link>
    );
}
