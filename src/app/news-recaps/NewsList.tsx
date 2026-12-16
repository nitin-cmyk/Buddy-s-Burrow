"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export type NewsItem = {
    id: string;
    title: string;
    thumbnail_url: string | null;
    created_at: string;
};

const RANGES = [
    { key: "all", label: "All time" },
    { key: "30d", label: "Last 30 days" },
    { key: "6m", label: "Last 6 months" },
    { key: "year", label: "This year" },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

const PAGE_SIZE = 6;
const DAY = 24 * 60 * 60 * 1000;

function inRange(date: Date, range: RangeKey) {
    const now = new Date();
    switch (range) {
        case "30d":
            return now.getTime() - date.getTime() <= 30 * DAY;
        case "6m": {
            const from = new Date(now);
            from.setMonth(from.getMonth() - 6);
            return date >= from;
        }
        case "year":
            return date.getFullYear() === now.getFullYear();
        default:
            return true;
    }
}

export default function NewsList({ items }: { items: NewsItem[] }) {
    const [order, setOrder] = useState<"recent" | "oldest">("recent");
    const [range, setRange] = useState<RangeKey>("all");
    const [menuOpen, setMenuOpen] = useState(false);
    const [visible, setVisible] = useState(PAGE_SIZE);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close the filter menu on outside click / Escape
    useEffect(() => {
        if (!menuOpen) return;
        const onClick = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [menuOpen]);

    const list = useMemo(() => {
        const filtered = items.filter((i) => inRange(new Date(i.created_at), range));
        return filtered.sort((a, b) => {
            const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
            return order === "recent" ? -diff : diff;
        });
    }, [items, order, range]);

    const shown = list.slice(0, visible);
    const rangeLabel = RANGES.find((r) => r.key === range)!.label;

    const changeRange = (key: RangeKey) => {
        setRange(key);
        setVisible(PAGE_SIZE);
        setMenuOpen(false);
    };

    const changeOrder = (o: "recent" | "oldest") => {
        setOrder(o);
        setVisible(PAGE_SIZE);
    };

    const sortBtn = (o: "recent" | "oldest", label: string) => (
        <button
            type="button"
            onClick={() => changeOrder(o)}
            aria-pressed={order === o}
            className={`flex items-center gap-2 whitespace-nowrap transition ${order === o ? "opacity-100 font-semibold underline underline-offset-4" : "opacity-70 hover:opacity-100"}`}
        >
            {label}
            <span aria-hidden>⇅</span>
        </button>
    );

    return (
        <>
            {/* Header Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 mb-[32px]">

                {/* LEFT EMPTY SPACE */}
                <div className="hidden sm:block" />

                {/* CENTER TITLE */}
                <div className="flex justify-center">
                    <span className="px-4 sm:px-5 py-2 sm:py-3 rounded-full border font-poppins font-medium border-[#CFE2A7]/20 text-white text-[18px] sm:text-[22px] lg:text-[24px]">
                        News and Event Recaps
                    </span>
                </div>

                {/* RIGHT FILTERS */}
                <div className="flex flex-row flex-wrap justify-center sm:flex-col items-center sm:items-end gap-x-5 gap-y-2 sm:gap-3 text-white text-[13px] sm:text-[14px]">

                    <div className="relative" ref={menuRef}>
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            className={`flex items-center gap-2 whitespace-nowrap transition ${range !== "all" ? "opacity-100 font-semibold" : "opacity-70 hover:opacity-100"}`}
                        >
                            {range === "all" ? "Filter List" : rangeLabel}
                            <span aria-hidden>☰</span>
                        </button>

                        {menuOpen && (
                            <div
                                role="menu"
                                className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-44 bg-white rounded-[8px] shadow-[1px_1px_5px_0px_#00000040] overflow-hidden z-20"
                            >
                                {RANGES.map((r, i) => (
                                    <button
                                        key={r.key}
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={range === r.key}
                                        onClick={() => changeRange(r.key)}
                                        className={`block w-full py-3 text-center text-[13px] text-[#0B4F1E] hover:bg-[#F6FBE9] ${range === r.key ? "bg-[#F6FBE9] font-semibold" : ""} ${i < RANGES.length - 1 ? "border-b border-[#E3E3E3]" : ""}`}
                                    >
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {sortBtn("recent", "Recent First")}
                    {sortBtn("oldest", "Oldest First")}
                </div>

            </div>

            {/* Cards */}
            {shown.length === 0 ? (
                <div className="text-center text-white/90 py-12">
                    <p className="text-[16px] sm:text-[18px]">
                        {items.length === 0 ? "No articles yet — check back soon." : `No articles from ${rangeLabel.toLowerCase()}.`}
                    </p>
                    {range !== "all" && (
                        <button
                            type="button"
                            onClick={() => changeRange("all")}
                            className="mt-4 underline underline-offset-4 text-white"
                        >
                            Show all articles
                        </button>
                    )}
                </div>
            ) : (
                <div className="flex flex-col gap-[40px] sm:gap-[56px] lg:gap-[75px]">
                    {shown.map((item) => (
                        <Link key={item.id} href={`/news-recaps/${item.id}`}>
                            <div className="relative border border-[#CFE2A7]/40 rounded-[20px] p-[16px] sm:p-[24px] lg:p-[32px] cursor-pointer">

                                <div className="relative h-[220px] sm:h-[280px] md:h-[320px] lg:h-[360px] rounded-[16px] overflow-hidden bg-[#0B4F1E]">

                                    {item.thumbnail_url && (
                                        <Image
                                            src={item.thumbnail_url}
                                            alt={item.title}
                                            fill
                                            sizes="(max-width: 1280px) 100vw, 1216px"
                                            className="object-cover"
                                        />
                                    )}

                                    <div className="absolute inset-x-[12px] sm:inset-x-[20px] lg:inset-x-[32px] bottom-[12px] sm:bottom-[20px]">
                                        <div className="bg-black/30 backdrop-blur-md rounded-[12px] px-[16px] sm:px-[24px] py-[14px] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">

                                            <h3 className="text-white font-medium leading-snug text-[18px] sm:text-[24px] lg:text-[32px] 2xl:text-[40px] max-w-full sm:max-w-[75%]">
                                                {item.title}
                                            </h3>

                                            <p className="text-white/80 text-[12px] sm:text-[14px] whitespace-nowrap">
                                                {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                            </p>

                                        </div>
                                    </div>

                                </div>

                                <div className="flex justify-end mt-[16px]">
                                    <div className="shrink-0 bg-white text-[#0B4F1E] text-[12px] font-semibold px-4 py-2 rounded-[8px] flex items-center gap-2">
                                        Read More
                                        <span className="bg-[#0B4F1E] text-white w-6 h-6 flex items-center justify-center rounded">
                                            ↗
                                        </span>
                                    </div>
                                </div>

                            </div>
                        </Link>
                    ))}
                </div>
            )}

            {/* View More — only while there are more to show */}
            {visible < list.length && (
                <div className="flex justify-center mt-[48px]">
                    <button
                        type="button"
                        onClick={() => setVisible((v) => v + PAGE_SIZE)}
                        className="flex items-center gap-3 px-6 py-4 rounded-[12px] border border-white text-white text-[14px] hover:bg-white/10 transition"
                    >
                        View More Articles
                        <span className="text-white/70 text-[12px]">({list.length - visible} more)</span>
                        <span className="bg-white text-[#0B4F1E] w-10 h-10 flex items-center justify-center rounded-[8px]">
                            ↻
                        </span>
                    </button>
                </div>
            )}
        </>
    );
}
