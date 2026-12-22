"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import ListPage, { CreateCard } from "../components/ListPage";
import EventCard from "../components/EventCard";
import { todayLocal } from "../lib/dates";

type Event = {
  id: string;
  category: string;
  location: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
};

export default function EventsPage() {

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (error) {
        console.error("Fetch events error:", error);
        setError("Couldn't load events. Please refresh the page.");
      } else {
        setEvents(data || []);
      }
      setLoading(false);
    };

    fetchEvents();
  }, []);

  // Upcoming: soonest first. Past: most recent first. Dates are YYYY-MM-DD,
  // so comparing the strings compares the dates.
  const today = todayLocal();
  const upcoming = events.filter((e) => e.event_date >= today);
  const past = events.filter((e) => e.event_date < today).reverse();

  return (
    <ListPage
      title="All Events"
      loading={loading}
      loadingText="Loading events…"
      error={error}
      emptyText={upcoming.length === 0 && (past.length
        ? "No upcoming events. Use “Create New Event” to add the next one."
        : "No events yet. Use “Create New Event” to add the first one.")}
      after={
        past.length > 0 && (
          <section className="mt-10 sm:mt-12">
            <h2 className="text-[18px] sm:text-[20px] font-medium text-[#455F0F] mb-4 sm:mb-6">
              Past events <span className="text-[14px] font-normal text-gray-500">({past.length})</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
              {past.map((event) => (
                <EventCard key={event.id} event={event} past />
              ))}
            </div>
          </section>
        )
      }
    >

      {upcoming.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}

      <CreateCard href="/admin/events/new" label="Create New Event" />

    </ListPage>
  );
}
