import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Always look up the latest status (the webhook may land a moment later)
export const dynamic = "force-dynamic";

type DonationSummary = {
    amount: number;
    currency: string;
    frequency: "ONE_TIME" | "MONTHLY";
    status: string;
    donors: { full_name: string } | null;
};

async function getDonation(sessionId: string | undefined): Promise<DonationSummary | null> {
    // Checkout session ids look like cs_test_… / cs_live_…
    if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;

    try {
        const { data } = await getSupabaseAdmin()
            .from("donations")
            .select("amount, currency, frequency, status, donors(full_name)")
            .eq("stripe_checkout_session_id", sessionId)
            .maybeSingle();

        return (data as unknown as DonationSummary) ?? null;
    } catch (err) {
        console.error("Success page lookup failed:", err);
        return null;
    }
}

export default async function DonationSuccessPage({
    searchParams,
}: {
    searchParams: Promise<{ session_id?: string }>;
}) {
    const { session_id } = await searchParams;
    const donation = await getDonation(session_id);

    const firstName = donation?.donors?.full_name?.split(" ")[0];
    const amountText = donation
        ? new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: donation.currency.toUpperCase(),
        }).format(Number(donation.amount))
        : null;

    return (
        <main className="min-h-screen bg-[#FCFFF7] flex items-center justify-center px-6">
            <div className="max-w-lg text-center">
                <h1 className="text-3xl sm:text-4xl font-semibold text-[#33470B]">
                    Thank You{firstName ? `, ${firstName}` : ""}!
                </h1>

                {donation && amountText && (
                    <p className="mt-4 text-lg text-[#33470B]">
                        {donation.status === "succeeded"
                            ? `We've received your ${donation.frequency === "MONTHLY" ? "monthly " : ""}donation of ${amountText}.`
                            : `Your ${donation.frequency === "MONTHLY" ? "monthly " : ""}donation of ${amountText} is being processed.`}
                    </p>
                )}

                <p className="mt-4 text-lg text-[#33470B]">
                    Your support helps Buddy&apos;s Burrow
                    create a greener future.
                </p>

                <a
                    href="/donateus"
                    className="inline-block mt-8 bg-[#005715] hover:bg-[#0E6F18] text-white rounded-lg px-6 py-3"
                >
                    Back to Donations
                </a>
            </div>
        </main>
    );
}
