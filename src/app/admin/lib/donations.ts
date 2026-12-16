// Shared donation data + aggregation for the admin Donations page and Dashboard.
// Admins can read `donations`/`donors` through RLS; everyone else gets nothing.
import { supabase } from "@/lib/supabaseClient";

export type DonationStatus = "pending" | "succeeded" | "failed" | "expired";
export type Frequency = "ONE_TIME" | "MONTHLY";

export type DonationRow = {
    id: string;
    amount: number;
    currency: string;
    frequency: Frequency;
    status: DonationStatus;
    message: string | null;
    created_at: string;
    paid_at: string | null;
    parent_donation_id: string | null;
    subscription_canceled_at: string | null;
    stripe_payment_intent_id: string | null;
    stripe_invoice_id: string | null;
    stripe_subscription_id: string | null;
    stripe_checkout_session_id: string | null;
    donor: { full_name: string; email: string; phone: string | null } | null;
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function fetchDonations(): Promise<DonationRow[]> {
    const { data, error } = await supabase
        .from("donations")
        .select(`
            id, amount, currency, frequency, status, message, created_at, paid_at,
            parent_donation_id, subscription_canceled_at,
            stripe_payment_intent_id, stripe_invoice_id, stripe_subscription_id, stripe_checkout_session_id,
            donor:donors ( full_name, email, phone )
        `)
        .order("created_at", { ascending: false })
        .range(0, 9999);

    if (error) throw error;

    return (data ?? []).map((d) => ({
        ...(d as unknown as DonationRow),
        amount: Number(d.amount),
    }));
}

/** When the money arrived (or the attempt was made, for unpaid rows). */
export const donationDate = (d: DonationRow) => new Date(d.paid_at ?? d.created_at);

export const isPaid = (d: DonationRow) => d.status === "succeeded";

export const formatMoney = (amount: number, currency = "usd") =>
    new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
        maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);

/** Paid totals split by one-time and monthly (renewals count as monthly). */
export function totalsByType(rows: DonationRow[]) {
    let monthly = 0;
    let oneTime = 0;
    for (const d of rows) {
        if (!isPaid(d)) continue;
        if (d.frequency === "MONTHLY") monthly += d.amount;
        else oneTime += d.amount;
    }
    return { monthly, oneTime, total: monthly + oneTime };
}

/** Paid totals per month of one calendar year. */
export function monthlyBreakdown(rows: DonationRow[], year: number) {
    const months = MONTHS.map((month) => ({ month, monthly: 0, oneTime: 0 }));
    for (const d of rows) {
        if (!isPaid(d)) continue;
        const date = donationDate(d);
        if (date.getFullYear() !== year) continue;
        const bucket = months[date.getMonth()];
        if (d.frequency === "MONTHLY") bucket.monthly += d.amount;
        else bucket.oneTime += d.amount;
    }
    return months;
}

/** Paid totals for the last `count` months, oldest first. */
export function lastMonthsTotals(rows: DonationRow[], count = 6) {
    const now = new Date();
    const buckets = Array.from({ length: count }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
        return { key: `${d.getFullYear()}-${d.getMonth()}`, name: MONTHS[d.getMonth()], value: 0 };
    });
    for (const d of rows) {
        if (!isPaid(d)) continue;
        const date = donationDate(d);
        const bucket = buckets.find((b) => b.key === `${date.getFullYear()}-${date.getMonth()}`);
        if (bucket) bucket.value += d.amount;
    }
    return buckets.map(({ name, value }) => ({ name, value }));
}

/** Years that have any donation, newest first; always includes this year. */
export function donationYears(rows: DonationRow[]) {
    const years = new Set<number>([new Date().getFullYear()]);
    for (const d of rows) years.add(donationDate(d).getFullYear());
    return [...years].sort((a, b) => b - a);
}

/** Counts of finished payments (paid or failed) by type. */
export function statusCounts(rows: DonationRow[]) {
    const c = { successMonthly: 0, successOneTime: 0, failedMonthly: 0, failedOneTime: 0 };
    for (const d of rows) {
        const monthly = d.frequency === "MONTHLY";
        if (d.status === "succeeded") {
            if (monthly) c.successMonthly++;
            else c.successOneTime++;
        } else if (d.status === "failed") {
            if (monthly) c.failedMonthly++;
            else c.failedOneTime++;
        }
    }
    return c;
}

/** The Stripe reference an admin would search for in the Stripe Dashboard. */
export const transactionId = (d: DonationRow) =>
    d.stripe_payment_intent_id ?? d.stripe_invoice_id ?? d.stripe_subscription_id ?? d.stripe_checkout_session_id ?? "—";

export function typeLabel(d: DonationRow) {
    if (d.frequency === "ONE_TIME") return "One-time";
    if (d.parent_donation_id) return "Monthly AutoPay";
    return d.subscription_canceled_at ? "Monthly (cancelled)" : "Monthly – first payment";
}

export const STATUS_LABEL: Record<DonationStatus, string> = {
    succeeded: "Success",
    failed: "Failed",
    pending: "Pending",
    expired: "Abandoned",
};
