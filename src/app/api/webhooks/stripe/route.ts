import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Stripe calls this after checkout and on every monthly renewal.
// Every handler is safe to run more than once (Stripe retries deliveries).

type Admin = ReturnType<typeof getSupabaseAdmin>;

const idOf = (v: string | { id: string } | null | undefined) =>
    typeof v === "string" ? v : v?.id ?? null;

const toIso = (unixSeconds: number | null | undefined) =>
    unixSeconds ? new Date(unixSeconds * 1000).toISOString() : new Date().toISOString();

// ---------- Checkout sessions ----------

async function findDonationForSession(db: Admin, session: Stripe.Checkout.Session) {
    const donationId = session.metadata?.donation_id ?? session.client_reference_id;

    const query = db.from("donations").select("id, donor_id, status");
    const { data, error } = donationId
        ? await query.eq("id", donationId).maybeSingle()
        : await query.eq("stripe_checkout_session_id", session.id).maybeSingle();

    if (error) throw error;
    return data;
}

async function handleSessionPaid(db: Admin, session: Stripe.Checkout.Session) {
    const donation = await findDonationForSession(db, session);
    if (!donation) {
        console.warn("Webhook: no donation for checkout session", session.id);
        return;
    }

    const isPaid = session.payment_status === "paid" || session.payment_status === "no_payment_required";

    // If Stripe charged the donor in their local currency (Adaptive Pricing),
    // record the original amount the donor chose (USD), not the converted one.
    const conv = session.currency_conversion;
    const amountTotal = conv ? conv.amount_total : session.amount_total;
    const currency = conv ? conv.source_currency : session.currency;

    const { error } = await db
        .from("donations")
        .update({
            stripe_checkout_session_id: session.id,
            stripe_payment_intent_id: idOf(session.payment_intent),
            stripe_subscription_id: idOf(session.subscription),
            ...(amountTotal != null ? { amount: amountTotal / 100 } : {}),
            ...(currency ? { currency } : {}),
            // Bank-debit style payments finish later (async_payment_* events)
            ...(isPaid ? { status: "succeeded", paid_at: new Date().toISOString() } : {}),
        })
        .eq("id", donation.id);

    if (error) throw error;

    const customerId = idOf(session.customer);
    if (customerId) {
        const { error: donorError } = await db
            .from("donors")
            .update({ stripe_customer_id: customerId })
            .eq("id", donation.donor_id);
        if (donorError) throw donorError;
    }
}

async function setSessionStatus(db: Admin, session: Stripe.Checkout.Session, status: "failed" | "expired") {
    const donation = await findDonationForSession(db, session);
    if (!donation) return;

    // Never downgrade a donation that has already been paid
    const { error } = await db
        .from("donations")
        .update({ status })
        .eq("id", donation.id)
        .neq("status", "succeeded");

    if (error) throw error;
}

// ---------- Monthly renewals ----------

async function handleRenewal(db: Admin, invoice: Stripe.Invoice, status: "succeeded" | "failed") {
    // The first monthly payment is recorded from checkout.session.completed
    if (invoice.billing_reason === "subscription_create") return;

    const details = invoice.parent?.subscription_details;
    const subscriptionId = idOf(details?.subscription);
    if (!subscriptionId) return; // not a donation subscription invoice

    // The original monthly donation this renewal belongs to
    let { data: parent, error } = await db
        .from("donations")
        .select("id, donor_id, amount, currency")
        .eq("stripe_subscription_id", subscriptionId)
        .is("parent_donation_id", null)
        .maybeSingle();
    if (error) throw error;

    if (!parent && details?.metadata?.donation_id) {
        ({ data: parent, error } = await db
            .from("donations")
            .select("id, donor_id, amount, currency")
            .eq("id", details.metadata.donation_id)
            .maybeSingle());
        if (error) throw error;
    }

    if (!parent) {
        console.warn("Webhook: no donation for subscription", subscriptionId);
        return;
    }

    // A later success for the same invoice (payment retried) wins; a late
    // failure never overwrites a success.
    const { data: existing, error: existingError } = await db
        .from("donations")
        .select("id, status")
        .eq("stripe_invoice_id", invoice.id)
        .maybeSingle();
    if (existingError) throw existingError;
    if (existing?.status === "succeeded") return;

    // Invoices charged in the donor's local currency are recorded at the
    // subscription's original amount, so all records stay in one currency.
    const sameCurrency = invoice.currency === parent.currency;
    const invoiceAmount = (status === "succeeded" ? invoice.amount_paid : invoice.amount_due) / 100;

    const row = {
        donor_id: parent.donor_id,
        parent_donation_id: parent.id,
        amount: sameCurrency ? invoiceAmount : Number(parent.amount),
        currency: sameCurrency ? invoice.currency : parent.currency,
        frequency: "MONTHLY",
        status,
        stripe_subscription_id: subscriptionId,
        stripe_invoice_id: invoice.id,
        paid_at: status === "succeeded" ? toIso(invoice.status_transitions?.paid_at) : null,
    };

    const { error: saveError } = existing
        ? await db.from("donations").update(row).eq("id", existing.id)
        : await db.from("donations").insert(row);

    if (saveError) throw saveError;
}

async function handleSubscriptionCanceled(db: Admin, subscription: Stripe.Subscription) {
    const { error } = await db
        .from("donations")
        .update({ subscription_canceled_at: new Date().toISOString() })
        .eq("stripe_subscription_id", subscription.id)
        .is("parent_donation_id", null);

    if (error) throw error;
}

// ---------- Route ----------

export async function POST(req: Request) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!secretKey || !webhookSecret) {
        console.error("Stripe webhook misconfigured: STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET missing.");
        return NextResponse.json({ error: "Not configured" }, { status: 500 });
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) {
        return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    const stripe = new Stripe(secretKey);
    const payload = await req.text(); // raw body is required for signature checks

    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err) {
        console.warn("Stripe webhook signature check failed:", (err as Error).message);
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const db = getSupabaseAdmin();

    try {
        switch (event.type) {
            case "checkout.session.completed":
            case "checkout.session.async_payment_succeeded": {
                const session = event.data.object as Stripe.Checkout.Session;
                if (event.type === "checkout.session.async_payment_succeeded") {
                    // async success always means paid
                    await handleSessionPaid(db, { ...session, payment_status: "paid" });
                } else {
                    await handleSessionPaid(db, session);
                }
                break;
            }
            case "checkout.session.async_payment_failed":
                await setSessionStatus(db, event.data.object as Stripe.Checkout.Session, "failed");
                break;
            case "checkout.session.expired":
                await setSessionStatus(db, event.data.object as Stripe.Checkout.Session, "expired");
                break;
            case "invoice.paid":
                await handleRenewal(db, event.data.object as Stripe.Invoice, "succeeded");
                break;
            case "invoice.payment_failed":
                await handleRenewal(db, event.data.object as Stripe.Invoice, "failed");
                break;
            case "customer.subscription.deleted":
                await handleSubscriptionCanceled(db, event.data.object as Stripe.Subscription);
                break;
            default:
                // Not an event we use
                break;
        }
    } catch (err) {
        // 500 makes Stripe retry the delivery later
        console.error(`Stripe webhook ${event.type} (${event.id}) failed:`, err);
        return NextResponse.json({ error: "Handler failed" }, { status: 500 });
    }

    return NextResponse.json({ received: true });
}
