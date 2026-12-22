"use client";

import { Pencil, Clock, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { findEventCategory } from "@/lib/eventCategories";
import { formatDay, formatTime } from "../lib/dates";

type Props = {
    event: {
        id: string;
        category: string;
        event_date: string;
        start_time: string | null;
        end_time: string | null;
        location: string | null;
    };
    /** Past events are shown muted */
    past?: boolean;
};

/** Event tile in the same style as the course and news cards. */
export default function EventCard({ event, past = false }: Props) {
    const router = useRouter();
    const category = findEventCategory(event.category);
    const time = [formatTime(event.start_time), formatTime(event.end_time)].filter(Boolean).join(" – ");

    return (
        <div className={`bg-white rounded-[12px] p-2 shadow-sm w-full ${past ? "opacity-70 hover:opacity-100 transition" : ""}`}>

            {/* ICON (events have no photo, so the category icon fills the image area) */}
            <div className={`w-full h-[140px] sm:h-[160px] rounded-lg flex items-center justify-center ${past ? "bg-gray-100" : "bg-[#EEF5E6]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small local SVG */}
                <img
                    src={category?.icon || "/cleanupdrive.svg"}
                    alt=""
                    className={`h-[60px] w-[60px] object-contain ${past ? "grayscale" : ""}`}
                />
            </div>

            {/* TITLE */}
            <h3 className="mt-3 text-[#00360C] font-medium text-[15px] line-clamp-1 break-words">
                {category?.label || event.category}
            </h3>

            {/* TIME + LOCATION */}
            <div className="mt-2 space-y-1 text-[13px] text-gray-500">
                {time && (
                    <p className="flex items-center gap-1.5">
                        <Clock size={13} className="shrink-0" aria-hidden />
                        <span>{time}</span>
                    </p>
                )}
                {event.location && (
                    <p className="flex items-center gap-1.5 min-w-0">
                        <MapPin size={13} className="shrink-0" aria-hidden />
                        <span className="truncate" title={event.location}>{event.location}</span>
                    </p>
                )}
            </div>

            {/* FOOTER */}
            <div className="flex flex-wrap items-center justify-between mt-3 gap-2">
                <p className="text-[13px] font-medium text-[#00360C] whitespace-nowrap">
                    {formatDay(event.event_date)}
                </p>

                <div className="flex items-center gap-2">
                    {past && (
                        <span className="px-3 py-1 text-[12px] rounded-full bg-gray-200 text-gray-700 whitespace-nowrap">
                            Past
                        </span>
                    )}
                    <button
                        onClick={() => router.push(`/admin/events/${event.id}`)}
                        className="bg-[#455F0F] text-white px-3 py-1 rounded-full flex items-center gap-1 text-[12px] whitespace-nowrap"
                    >
                        Edit
                        <Pencil size={12} />
                    </button>
                </div>
            </div>
        </div>
    );
}
