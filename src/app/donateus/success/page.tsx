export default function DonationSuccessPage() {
    return (
        <main className="min-h-screen bg-[#FCFFF7] flex items-center justify-center px-6">
            <div className="max-w-lg text-center">
                <h1 className="text-3xl sm:text-4xl font-semibold text-[#33470B]">
                    Thank You for Your Donation!
                </h1>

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
