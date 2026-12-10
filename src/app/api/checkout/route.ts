
import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const amount = Number(body.amount);
        const frequency = body.frequency;

        // Validate the donation amount
        if (
            !Number.isFinite(amount) ||
            amount < 1 ||
            amount > 10000
        ) {
            return NextResponse.json(
                { error: "Donation amount must be between $1 and $10,000." },
                { status: 400 }
            );
        }

        // Validate the donation frequency
        if (!["ONE_TIME", "MONTHLY"].includes(frequency)) {
            return NextResponse.json(
                { error: "Invalid donation frequency." },
                { status: 400 }
            );
        }

        const amountInCents = Math.round(amount * 100);

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

        if (!baseUrl) {
            throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
        }

        const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

        if (!stripeSecretKey) {
            console.error("STRIPE_SECRET_KEY is not configured.");
            return NextResponse.json(
                { error: "Donation checkout is temporarily unavailable." },
                { status: 503 }
            );
        }

        const stripe = new Stripe(stripeSecretKey);

        const isMonthly = frequency === "MONTHLY";

        const session = await stripe.checkout.sessions.create({
            mode: isMonthly ? "subscription" : "payment",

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
                        unit_amount: amountInCents,
                        ...(isMonthly
                            ? {
                                recurring: {
                                    interval: "month" as const,
                                },
                            }
                            : {}),
                    },
                    quantity: 1,
                },
            ],

            success_url: `${baseUrl}/donateus/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${baseUrl}/donateus?canceled=1`,

            metadata: {
                donationFrequency: frequency,
                donationAmount: amount.toFixed(2),
            },

            ...(isMonthly
                ? {
                    subscription_data: {
                        metadata: {
                            donationFrequency: frequency,
                        },
                    },
                }
                : {}),
        });

        if (!session.url) {
            throw new Error("Stripe Checkout URL was not returned.");
        }

        return NextResponse.json({ url: session.url });
    } catch (error) {
        console.error("Stripe Checkout error:", error);

        return NextResponse.json(
            { error: "Unable to start checkout. Please try again." },
            { status: 500 }
        );
    }
}
