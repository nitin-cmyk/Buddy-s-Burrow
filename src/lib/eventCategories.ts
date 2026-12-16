// Event types, shared by the admin editor, the admin event list and the
// public events page. `value` is what gets stored in events.category.
// `icon` is light green (admin tiles); `iconDark` is the site's dark green
// (#005715) used on the public event cards.
export const EVENT_CATEGORIES = [
    { value: "Clean-Up Drive", label: "Clean-Up Drive", icon: "/cleanupdrive.svg", iconDark: "/cleanupdrive-dark.svg" },
    { value: "Eco Workshop", label: "Eco Workshop", icon: "/ecoworkshop.svg", iconDark: "/ecoworkshop-dark.svg" },
    { value: "School Campaign", label: "School Campaign", icon: "/schoolcampaign.svg", iconDark: "/schoolcampaign-dark.svg" },
    { value: "Nature walk", label: "Nature walk", icon: "/naturewalk.svg", iconDark: "/naturewalk-dark.svg" },
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

const normalise = (s: string) => s.trim().toLowerCase().replace(/s$/, "");

/** Finds the category for a stored value (tolerates case and a trailing "s"). */
export function findEventCategory(value: string | null | undefined): EventCategory | undefined {
    if (!value) return undefined;
    const key = normalise(value);
    return EVENT_CATEGORIES.find((c) => normalise(c.value) === key);
}
