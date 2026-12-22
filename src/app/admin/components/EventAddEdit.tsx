"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ChevronDown, Trash2, ArrowUp } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { EVENT_CATEGORIES } from "@/lib/eventCategories";
import GoBack from "./GoBack";
import { todayLocal } from "../lib/dates";
import { useUnsavedChanges } from "../lib/useUnsavedChanges";
import { toast, confirmDialog } from "./feedback";

const categories = EVENT_CATEGORIES;

// Today's date as YYYY-MM-DD in the admin's own timezone.
// (toISOString() is UTC, which is "yesterday" in the US during the evening.)


export default function EventEditor() {

    const router = useRouter();
    const params = useParams();

    const [open, setOpen] = useState(false);

    const eventId = params.eventId as string;
    const mode = !eventId || eventId === "new" ? "create" : "edit";

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);


    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    const [date, setDate] = useState("");
    // Date the event had when loaded, so editing a past event is still allowed
    const [originalDate, setOriginalDate] = useState("");

    const [link, setLink] = useState("");

    // Warn before leaving with unsaved edits
    const [loaded, setLoaded] = useState(false);
    const { markSaved } = useUnsavedChanges(
        JSON.stringify([category, location, startTime, endTime, date, link]),
        mode === "create" || loaded,
    );


    const handleSave = async () => {

        if (loading) return;

        if (!category) return toast.error("Category is required");
        if (!location.trim()) return toast.error("Location is required");
        if (!startTime) return toast.error("Start time is required");
        if (!endTime) return toast.error("End time is required");

        if (startTime >= endTime) {
            return toast.error("End time must be after start time");
        }

        if (!date) return toast.error("Date is required");
        if (!link.trim()) return toast.error("Link is required");

        // Prevent past dates for new events, or when the date is being changed.
        // Both values are YYYY-MM-DD, so plain string comparison is correct.
        const dateChanged = mode === "create" || date !== originalDate;

        if (dateChanged && date < todayLocal()) {
            return toast.error("Event date cannot be in the past");
        }

        try {
            setLoading(true);

            if (mode === "create") {

                const { error } = await supabase
                    .from("events")
                    .insert({
                        category,
                        location: location.trim(),
                        start_time: startTime,
                        end_time: endTime,
                        event_date: date,
                        link: link.trim()
                    });

                if (error) throw error;

                toast.success("Event created successfully");

            } else {

                if (!eventId) throw new Error("Missing event ID");

                const { error } = await supabase
                    .from("events")
                    .update({
                        category,
                        location: location.trim(),
                        start_time: startTime,
                        end_time: endTime,
                        event_date: date,
                        link: link.trim()
                    })
                    .eq("id", eventId);

                if (error) throw error;

                toast.success("Event updated successfully");
            }

            markSaved();
            router.push("/admin/events");

        } catch (err: any) {
            console.error(err);
            toast.error(err?.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        if (mode !== "edit" || !eventId) return;

        const fetchEvent = async () => {
            try {
                setFetching(true);

                const { data, error } = await supabase
                    .from("events")
                    .select("*")
                    .eq("id", eventId)
                    .single();

                if (error) throw error;

                setCategory(data.category || "");
                setLocation(data.location || "");
                setStartTime(data.start_time || "");
                setEndTime(data.end_time || "");

                setDate(data.event_date || "");
                setOriginalDate(data.event_date || "");
                setLink(data.link || "");
                setLoaded(true);

            } catch (err) {
                console.error(err);
                toast.error("Failed to load event");
            } finally {
                setFetching(false);
            }
        };

        fetchEvent();
    }, [mode, eventId]);

    if (fetching) {
        return (
            <div className="flex items-center justify-center h-[60vh] text-[#455F0F] text-lg font-medium">
                Loading event…
            </div>
        );
    }



    return (
        <div className="px-3 sm:px-6 lg:px-10 py-5 sm:py-6 max-w-[900px] mx-auto">

            {/* GO BACK */}
            <GoBack href="/admin/events" className="mb-5 sm:mb-6" />

            {/* TITLE */}
            <h1 className="text-[22px] sm:text-[25px] font-medium text-[#455F0F] mb-6 sm:mb-8">
                {mode === "create" ? "Create Event" : "Edit Event"}
            </h1>

            {/* CATEGORY */}
            <h2 className="text-[16px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Select Event Type :
            </h2>

            <div className="relative mb-5 sm:mb-6">
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    className="w-full border border-[#CFE2A7] rounded-[12px] px-4 py-3 flex items-center justify-between bg-white"
                >
                    <div className="flex items-center gap-3">
                        {category ? (
                            <>
                                <img
                                    src={categories.find(c => c.value === category)?.icon}
                                    alt=""
                                    className="w-5 h-5"
                                />
                                <span className="text-[#33470B] text-[14px]">
                                    {categories.find(c => c.value === category)?.label}
                                </span>
                            </>
                        ) : (
                            <span className="text-[#7B7B7B] text-[14px]">
                                Select the event category
                            </span>
                        )}
                    </div>

                    <ChevronDown className={`text-[#455F0F] transition ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                    <div className="absolute z-20 mt-2 w-full bg-white border border-[#E5E5E5] rounded-[12px] shadow-[1px_1px_2px_0px_#0000001A,-1px_-1px_2px_0px_#0000001A] overflow-hidden divide-y divide-[#E5E5E5] max-h-[260px] overflow-y-auto">
                        {categories.map(item => (
                            <button
                                key={item.value}
                                onClick={() => {
                                    setCategory(item.value);
                                    setOpen(false);
                                }}
                                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-[#EEF5E6] transition text-left"
                            >
                                <img src={item.icon} alt="" className="w-5 h-5" />
                                <span className="text-[#33470B] text-[14px]">
                                    {item.label}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* LOCATION */}
            <h2 className="text-[16px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Location :
            </h2>

            <div className="border border-[#CFE2A7] rounded-[12px] px-4 py-3 mb-5 sm:mb-6">
                <input
                    value={location}
                    maxLength={56}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter the event location"
                    className="w-full outline-none text-[14px] bg-transparent placeholder:text-[#7B7B7B]"
                />

                <div className="mt-2">
                    <div className="h-[1px] bg-[#D9D9D9] w-full mb-1"></div>
                    <div className="flex justify-end">
                        <p className="text-[10px] text-[#7B7B7B]">
                            max 56 characters
                        </p>
                    </div>
                </div>
            </div>

            {/* TIME */}
            <h2 className="text-[16px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Time :
            </h2>

            <div className="flex items-center gap-3 mb-5 sm:mb-6">

                <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="flex-1 border border-[#CFE2A7] rounded-[12px] px-4 py-3 outline-none text-[14px]"
                />

                <span className="text-[#7B7B7B] text-[14px]">to</span>

                <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="flex-1 border border-[#CFE2A7] rounded-[12px] px-4 py-3 outline-none text-[14px]"
                />

            </div>


            {/* DATE */}
            <h2 className="text-[16px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Date :
            </h2>

            <input
                type="date"
                min={originalDate && originalDate < todayLocal() ? originalDate : todayLocal()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-[#CFE2A7] rounded-[12px] px-4 py-3 mb-5 sm:mb-6 outline-none text-[14px]"
            />

            {/* LINK */}
            <h2 className="text-[16px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Luma Link : Required
            </h2>

            <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="Paste event link"
                className="w-full border border-[#CFE2A7] rounded-[12px] px-4 py-3 mb-8 sm:mb-10 outline-none text-[14px]"
            />

            {/* ACTIONS */}
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-8">

                {mode === "edit" && (
                    <button
                        onClick={async () => {

                            if (!(await confirmDialog({
                                title: "Delete this event?",
                                message: "It will be removed from the website. This can't be undone.",
                                confirmLabel: "Delete event",
                            }))) return;

                            if (!eventId) return toast.error("Missing event ID");

                            const { error } = await supabase
                                .from("events")
                                .delete()
                                .eq("id", eventId);

                            if (error) {
                                toast.error(error.message);
                                return;
                            }

                            toast.success("Event deleted");
                            router.push("/admin/events");
                        }}

                        className="w-full sm:w-auto border border-red-500 text-red-500 px-8 py-3 rounded-lg flex items-center justify-center gap-2">
                        Delete Event
                        <Trash2 size={16} />
                    </button>
                )}

                <button
                    onClick={handleSave}
                    disabled={loading}
                    className="w-full sm:w-auto bg-[#455F0F] text-white px-10 py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    {loading ? "Saving..." : "Save & Post"}
                    <ArrowUp size={16} />
                </button>


            </div>

        </div>
    );
}
