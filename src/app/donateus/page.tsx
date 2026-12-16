"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;

type DonorField = "fullName" | "email" | "phone" | "message";

export default function DonateUsPage() {
    const [frequency, setFrequency] = useState<"ONE_TIME" | "MONTHLY">("ONE_TIME");
    const [amount, setAmount] = useState<number | null>(40);
    const [customAmount, setCustomAmount] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    // Donor details
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<DonorField, string>>>({});

    // Prefill for logged-in users (they can still edit)
    useEffect(() => {
        const prefill = async () => {
            const { data } = await supabase.auth.getUser();
            const user = data.user;
            if (!user) return;

            setEmail(prev => prev || user.email || "");

            const { data: profile } = await supabase
                .from("profiles")
                .select("name")
                .eq("id", user.id)
                .maybeSingle();

            const name = profile?.name || (user.user_metadata?.name as string | undefined) || "";
            setFullName(prev => prev || name);
        };
        prefill();
    }, []);

    const validateDonor = () => {
        const errs: Partial<Record<DonorField, string>> = {};
        const name = fullName.trim();

        if (name.length < 2) errs.fullName = "Please enter your full name.";
        else if (name.length > 100) errs.fullName = "Name must be 100 characters or fewer.";

        if (!EMAIL_RE.test(email.trim())) errs.email = "Please enter a valid email address.";

        if (phone.trim() && !PHONE_RE.test(phone.trim())) errs.phone = "Please enter a valid phone number, or leave it empty.";

        if (message.trim().length > 500) errs.message = "Message must be 500 characters or fewer.";

        setFieldErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const clearFieldError = (field: DonorField) =>
        setFieldErrors(prev => ({ ...prev, [field]: undefined }));

    const handleDonate = async () => {
        setError("");

        const donationAmount =
            customAmount.trim() !== ""
                ? Number(customAmount)
                : amount;

        if (
            donationAmount === null ||
            !Number.isFinite(donationAmount) ||
            donationAmount < 1 ||
            donationAmount > 10000
        ) {
            setError("Please enter a donation amount between $1 and $10,000.");
            return;
        }

        if (!validateDonor()) {
            setError("Please check your details above.");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch("/api/checkout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    amount: donationAmount,
                    frequency,
                    fullName: fullName.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                    message: message.trim(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to start payment. Please try again."
                );
            }

            if (!data.url) {
                throw new Error("Stripe Checkout URL was not returned.");
            }

            window.location.href = data.url;
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
            setIsLoading(false);
        }
    };


    return (
        <main className="min-h-screen overflow-x-hidden bg-[#FCFFF7]">

            {/* HERO SECTION */}
            <section className="w-full h-[90vh] sm:h-[85vh] lg:h-screen p-[12px]">
                <div className="relative w-full h-full rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] overflow-hidden">

                    <Image
                        src="/donateus-bg.png"
                        alt="Buddy’s Burrow animals"
                        width={1920}
                        height={1080}
                        priority
                        className="w-full h-full object-cover object-[80%_50%]"
                    />

                    {/* Glass text */}
                    <div className="absolute bottom-[20px] sm:bottom-[28px] lg:bottom-[80px] left-[16px] sm:left-[24px] lg:left-[92px] z-10 max-w-[300px] sm:max-w-[420px] lg:max-w-[520px]">
                        <div className="bg-black/20 backdrop-blur-[10px]  shadow-xl rounded-[10px] sm:rounded-[12px] px-[16px] sm:px-[20px] lg:px-[24px] py-[14px] sm:py-[16px] lg:py-[20px]">
                            <h2 className="text-white text-[22px] sm:text-[28px] lg:text-[52px] font-medium font-poppins leading-snug lg:leading-[62px]">
                                Together, We Grow a Greener Future
                            </h2>
                        </div>
                    </div>
                </div>
            </section>
            {/* ================= DONATION SECTION ================= */}
            <section className="w-full py-[40px] sm:py-[60px] lg:py-[80px]">
                <div className="max-w-[1280px] mx-auto px-[20px] sm:px-[32px] lg:px-[48px]">

                    {/* Heading */}
                    <h2 className="text-center font-poppins font-medium text-[#33470B] text-[32px] sm:text-[48px] lg:text-[64px] mb-[40px]">
                        Donate to Buddy’s Burrow
                    </h2>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-[32px] lg:gap-[48px] items-stretch">

                        {/* LEFT INFO CARD */}
                        <div className="rounded-[24px] p-[24px] sm:p-[32px] lg:p-[40px] text-[#33470B] font-medium text-[16px] sm:text-[24px] leading-[1.8]">
                            <p>
                                Your contribution directly supports environmental education,
                                community programs, and hands-on learning experiences that help
                                young minds grow into responsible caretakers of our planet.
                            </p>
                            <p className="mt-5 text-sm sm:text-base font-normal leading-relaxed">
                                Buddy&apos;s Burrow is recognized as tax-exempt under Section
                                501(c)(3) of the Internal Revenue Code.
                            </p>
                        </div>

                        {/* RIGHT DONATION CONTROLS */}
                        <div className="flex flex-col gap-[24px]">

                            {/* Frequency */}
                            <div className="flex gap-[32px] text-[14px] sm:text-[16px]">
                                <label className="flex items-center gap-2 cursor-pointer text-[20px] text-[#33470B]" onClick={() => setFrequency("ONE_TIME")}>
                                    <span className={`w-4 h-4 rounded-full border-2 border-[#2F5F12] flex items-center justify-center`}>
                                        {frequency === "ONE_TIME" && <span className="w-2 h-2 rounded-full bg-[#2F5F12]" />}
                                    </span>
                                    ONE TIME
                                </label>

                                <label className="flex items-center gap-2 cursor-pointer text-[20px] text-[#33470B]" onClick={() => setFrequency("MONTHLY")}>
                                    <span className={`w-4 h-4 rounded-full border-2 border-[#2F5F12] flex items-center justify-center`}>
                                        {frequency === "MONTHLY" && <span className="w-2 h-2 rounded-full bg-[#2F5F12]" />}
                                    </span>
                                    MONTHLY
                                </label>
                            </div>


                            {/* Amount Buttons */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-[40px]">
                                {[10, 20, 40, 60].map((amt) => (
                                    <button
                                        key={amt}
                                        onClick={() => {
                                            setAmount(amt);
                                            setCustomAmount("");
                                            setError("");
                                        }}
                                        className={`border border-[#90B73B] rounded-[8px] py-[20px] text-[20px] font-medium ${amount === amt ? "bg-[#0B5F14] text-white" : "text-[#33470B]"
                                            }`}
                                    >
                                        ${amt}
                                    </button>
                                ))}
                            </div>


                            {/* Other Amount */}
                            <div className="flex items-center border border-[#90B73B] rounded-[12px] overflow-hidden">
                                <span className="px-[16px] text-[#33470B] text-[18px]">$</span>
                                <input
                                    type="number"
                                    inputMode="numeric"
                                    value={customAmount}
                                    placeholder="Other amount"
                                    onChange={(e) => {
                                        const val = e.target.value;

                                        if (val === "" || Number(val) >= 0) {
                                            setCustomAmount(val);
                                            setAmount(null);
                                        }
                                    }}
                                    onBlur={() => {
                                        if (customAmount !== "") {
                                            setAmount(Number(customAmount));
                                        }
                                    }}
                                    className="flex-1 bg-transparent px-[16px] py-[20px] text-[#33470B] font-medium placeholder:text-[#33470B] outline-none"
                                />

                            </div>


                            {/* Donor details */}
                            <div className="flex flex-col gap-[16px] mt-[8px]">
                                <h3 className="text-[20px] font-medium text-[#33470B]">Your details</h3>

                                <div>
                                    <label htmlFor="donor-name" className="block text-[16px] text-[#33470B] font-medium mb-[6px]">
                                        Full name <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="donor-name"
                                        type="text"
                                        autoComplete="name"
                                        value={fullName}
                                        onChange={(e) => { setFullName(e.target.value); clearFieldError("fullName"); }}
                                        aria-invalid={!!fieldErrors.fullName}
                                        className={`w-full border ${fieldErrors.fullName ? "border-red-500" : "border-[#90B73B]"} rounded-[12px] bg-transparent px-[16px] py-[16px] text-[#33470B] outline-none focus:border-[#005715]`}
                                        placeholder="Enter your full name"
                                    />
                                    {fieldErrors.fullName && <p className="text-red-600 text-sm mt-1">{fieldErrors.fullName}</p>}
                                </div>

                                <div>
                                    <label htmlFor="donor-email" className="block text-[16px] text-[#33470B] font-medium mb-[6px]">
                                        Email address <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="donor-email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); }}
                                        aria-invalid={!!fieldErrors.email}
                                        className={`w-full border ${fieldErrors.email ? "border-red-500" : "border-[#90B73B]"} rounded-[12px] bg-transparent px-[16px] py-[16px] text-[#33470B] outline-none focus:border-[#005715]`}
                                        placeholder="Enter your email (for your receipt)"
                                    />
                                    {fieldErrors.email && <p className="text-red-600 text-sm mt-1">{fieldErrors.email}</p>}
                                </div>

                                <div>
                                    <label htmlFor="donor-phone" className="block text-[16px] text-[#33470B] font-medium mb-[6px]">
                                        Phone number <span className="text-[#7B7B7B] font-normal">(optional)</span>
                                    </label>
                                    <input
                                        id="donor-phone"
                                        type="tel"
                                        autoComplete="tel"
                                        value={phone}
                                        onChange={(e) => { setPhone(e.target.value); clearFieldError("phone"); }}
                                        aria-invalid={!!fieldErrors.phone}
                                        className={`w-full border ${fieldErrors.phone ? "border-red-500" : "border-[#90B73B]"} rounded-[12px] bg-transparent px-[16px] py-[16px] text-[#33470B] outline-none focus:border-[#005715]`}
                                        placeholder="Enter your phone number"
                                    />
                                    {fieldErrors.phone && <p className="text-red-600 text-sm mt-1">{fieldErrors.phone}</p>}
                                </div>

                                <div>
                                    <label htmlFor="donor-message" className="block text-[16px] text-[#33470B] font-medium mb-[6px]">
                                        Message <span className="text-[#7B7B7B] font-normal">(optional)</span>
                                    </label>
                                    <textarea
                                        id="donor-message"
                                        rows={3}
                                        maxLength={500}
                                        value={message}
                                        onChange={(e) => { setMessage(e.target.value); clearFieldError("message"); }}
                                        aria-invalid={!!fieldErrors.message}
                                        className={`w-full border ${fieldErrors.message ? "border-red-500" : "border-[#90B73B]"} rounded-[12px] bg-transparent px-[16px] py-[16px] text-[#33470B] outline-none focus:border-[#005715] resize-none`}
                                        placeholder="Leave a note with your donation"
                                    />
                                    {fieldErrors.message && <p className="text-red-600 text-sm mt-1">{fieldErrors.message}</p>}
                                </div>
                            </div>


                            {/* CTA */}
                            <button
                                type="button"
                                onClick={handleDonate}
                                disabled={isLoading}
                                className="mt-[16px] bg-[#005715] hover:bg-[#0E6F18] transition text-white rounded-[8px] py-[20px] text-[20px] font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isLoading ? "Redirecting to Payment..." : "Continue to Payment Mode"}
                            </button>

                            {error && (
                                <p role="alert" className="text-red-600 text-sm mt-2">
                                    {error}
                                </p>
                            )}

                        </div>
                    </div>
                </div>
            </section>

            <section className="w-full mb-15">
                <div className="max-w-[1280px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] pt-15">
                    <div className="border border-[#CFE2A7] rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] mx-[0] sm:mx-[24px] lg:mx-[50px] p-[12px] sm:p-[24px] lg:p-[32px]">

                        {/* INNER BORDER */}
                        <div className="border border-[#CFE2A7] rounded-[16px] p-5 sm:p-8 flex flex-col">
                            <div className="max-w-[1184px] mx-auto flex flex-col gap-[24px] sm:gap-[40px] text-center">
                                <h2 className="font-poppins font-medium text-[30px] sm:text-[56px] lg:text-[64px] leading-tight text-[#00360C]">
                                    Why Your Support Matters
                                </h2>
                                <p className="font-poppins font-normal text-[16px] leading-[24px] text-left text-[#00360C] max-w-[900px] mx-auto">
                                    Every contribution to Buddy’s Burrow helps turn environmental learning into meaningful action. Your support enables us to create engaging courses, organize awareness programs, and provide hands-on activities that help young learners understand their role in protecting the planet.
                                    By donating, you’re not just supporting an organization - you’re helping inspire responsibility, care, and conscious action in the next generation. Together, these small acts of support grow into long term impact for a healthier and more sustainable future.
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </section>
        </main>
    );
}
