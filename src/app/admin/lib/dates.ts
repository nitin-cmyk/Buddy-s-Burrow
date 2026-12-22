// Date helpers for event dates (YYYY-MM-DD) and times (HH:MM or HH:MM:SS).
// Events store a plain local date, so these never go through UTC.

/** Today as YYYY-MM-DD in local time. */
export const todayLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** "12 Jan 2027" */
export const formatDay = (ymd: string) => {
    const [y, m, d] = ymd.split("-").map(Number);
    if (!y || !m || !d) return ymd;
    return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

/** "10:00 AM" from "10:00" / "10:00:00" */
export const formatTime = (hm: string | null | undefined) => {
    if (!hm) return "";
    const [h, m] = hm.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return hm;
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};
