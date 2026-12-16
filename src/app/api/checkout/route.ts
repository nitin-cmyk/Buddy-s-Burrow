import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

// Logged-in donors get linked to their account; guests are fine too.
async function getSignedInUserId(): Promise<string | null> {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll: () => cookieStore.getAll(),
                    setAll: () => { /* read-only here */ },
                },
            }
        );
        const { data } = await supabase.auth.getUser();
        return data.user?.id ?? null;
    } catch {
        return null;
    }
}

export async function POST(request: Request) {
    let body: Record<string, unknown>;
    try {
        body = await request.json();
    } catch {
        return bad("Invalid request.");
    }

    // ---------- Validate ----------
    const amount = Number(body.amount);
    const frequency = body.frequency;
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!Number.isFinite(amount) || amount < 1 || amount > 10000) {
        return bad("Donation amount must be between $1 and $10,000.");
    }
    if (frequency !== "ONE_TIME" && frequency !== "MONTHLY") {
        return bad("Invalid donation frequency.");
    }
    if (fullName.length < 2 || fullName.length > 100) {
        return bad("Please enter your full name.");
    }
    if (!EMAIL_RE.test(email) || email.length > 254) {
        return bad("Please enter a valid email address.");
    }
    if (phone && !PHONE_RE.test(phone)) {
        return bad("Please enter a valid phone number, or leave it empty.");
    }
    if (message.length > 500) {
        return bad("Message must be 500 characters or fewer.");
    }

    // ---------- Config ----------
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

    if (!baseUrl || !stripeSecretKey) {
        console.error("Checkout misconfigured: NEXT_PUBLIC_APP_URL or STRIPE_SECRET_KEY missing.");
        return NextResponse.json(
            { error: "Donation checkout is temporarily unavailable." },
            { status: 503 }
        );
    }

    const stripe = new Stripe(stripeSecretKey);
    const supabase = getSupabaseAdmin();
    const amountRounded = Math.round(amount * 100) / 100;
    const isMonthly = frequency === "MONTHLY";
    let donationId: string | null = null;

    try {
        // ---------- Save donor (latest details win) ----------
        const userId = await getSignedInUserId();

        const { data: donor, error: donorError } = await supabase
            .from("donors")
            .upsert(
                {
                    full_name: fullName,
                    email,
                    phone: phone || null,
                    ...(userId ? { user_id: userId } : {}),
                },
                { onConflict: "email" }
            )
            .select("id")
            .single();

        if (donorError) throw donorError;

        // ---------- Save pending donation ----------
        const { data: donation, error: donationError } = await supabase
            .from("donations")
            .insert({
                donor_id: donor.id,
                amount: amountRounded,
                currency: "usd",
                frequency,
                status: "pending",
                message: message || null,
            })
            .select("id")
            .single();

        if (donationError) throw donationError;
        donationId = donation.id;

        // ---------- Stripe Checkout ----------
        // donation_id travels with the session (and the subscription, for
        // monthly) so the webhook can find this row again.
        const metadata = { donation_id: donation.id, donor_id: donor.id, frequency };

        const session = await stripe.checkout.sessions.create({
            mode: isMonthly ? "subscription" : "payment",
            customer_email: email,
            client_reference_id: donation.id,
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: "Buddy's Burrow Donation",
                            description: isMonthly
                                ? "Monthly donation to Buddy's Burrow"
                                : "Donation to Buddy's Burrow",
                        },
                        unit_amount: Math.round(amountRounded * 100),
                        ...(isMonthly ? { recurring: { interval: "month" as const } } : {}),
                    },
                    quantity: 1,
                },
            ],
            success_url: `${baseUrl}/donateus/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${baseUrl}/donateus?canceled=1`,
            metadata,
            ...(isMonthly
                ? { subscription_data: { metadata } }
                : { payment_intent_data: { metadata } }),
        });

        if (!session.url) throw new Error("Stripe Checkout URL was not returned.");

        const { error: linkError } = await supabase
            .from("donations")
            .update({ stripe_checkout_session_id: session.id })
            .eq("id", donation.id);

        if (linkError) throw linkError;

        return NextResponse.json({ url: session.url });
    } catch (error) {
        console.error("Checkout error:", error);

        // Don't leave a pending donation that can never be paid
        if (donationId) {
            await supabase.from("donations").update({ status: "failed" }).eq("id", donationId);
        }

        return NextResponse.json(
            { error: "Unable to start checkout. Please try again." },
            { status: 500 }
        );
    }
}
