import Image from "next/image";
import NewsList from "./NewsList";
import { supabase } from "@/lib/supabaseClient";

// Re-fetch the list at most once a minute so new posts show up without a redeploy
export const revalidate = 60;

export default async function NewsAndRecapsPage() {

    // const WeCombineBorder = () => (
    //     <svg
    //         viewBox="0 0 620 560"
    //         className="absolute inset-0 w-full h-full pointer-events-none"
    //         fill="none"
    //         xmlns="http://www.w3.org/2000/svg"
    //         preserveAspectRatio="none"
    //     >
    //         {/* INSIDE STROKE MASK */}
    //         <mask id="we-combine-mask" fill="white">
    //             <path d="M608 0C614.627 0 620 5.37258 620 12V488C620 492.418 616.418 496 612 496H428C421.373 496 416 501.373 416 508V552C416 556.418 412.418 560 408 560H12C5.37258 560 0 554.627 0 548V84C0 79.5817 3.58172 76 8 76H68C72.4183 76 76 72.4183 76 68V8C76 3.58172 79.5817 0 84 0H608Z" />
    //         </mask>

    //         {/* BORDER (STROKE ONLY) */}
    //         <path
    //             d="M608 0C614.627 0 620 5.37258 620 12V488C620 492.418 616.418 496 612 496H428C421.373 496 416 501.373 416 508V552C416 556.418 412.418 560 408 560H12C5.37258 560 0 554.627 0 548V84C0 79.5817 3.58172 76 8 76H68C72.4183 76 76 72.4183 76 68V8C76 3.58172 79.5817 0 84 0H608Z"
    //             fill="none"
    //             stroke="#90B73B"
    //             strokeWidth="2"
    //             mask="url(#we-combine-mask)"
    //             vectorEffect="non-scaling-stroke"
    //         />
    //     </svg>
    // );


    const { data: newsRecaps, error } = await supabase
        .from("news_recaps")
        // Drafts stay hidden; `created_at` here is the publish date (aliased)
        // so the list sorts and shows dates by when each post went live
        .select("id, title, thumbnail_url, created_at:published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });

    if (error) {
        console.error(error);
    }


    return (
        <main className="w-full bg-[#FCFFF7]">

            {/* HERO SECTION */}
            <section className="w-full h-[90vh] sm:h-[85vh] lg:h-screen p-[12px]">
                <div className="relative w-full h-full rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] overflow-hidden">

                    <Image
                        src="/newsrecaps-bg.png"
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
                                Global Climate News & Event Recaps
                            </h2>
                        </div>
                    </div>

                </div>
            </section>

            <section className="w-full">
                <div className="max-w-[1166px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] py-[20px] sm:py-[40px] lg:py-[60px] text-center">

                    <h3 className="text-[28px] sm:text-[40px] lg:text-[52px] font-poppins text-[#002E0B] font-medium">
                        Climate News and Community Impact
                    </h3>

                    <p className="mt-[20px] text-left text-[16px] sm:text-[18px] lg:text-[25px] font-poppins font-medium text-[#00360C]">
                        This section brings together important climate and environmental updates from around the world, along with highlights from Buddy’s Burrow community initiatives. By combining global climate news with real-world actions and event recaps, it helps learners understand how environmental challenges connect to everyday choices and community efforts that create positive change.
                    </p>

                </div>
            </section>

            {/* ================= NEWS & EVENT LIST ================= */}
            <section className="w-full bg-[#005715] py-[40px] sm:py-[40px] lg:py-[50px] px-[16px] sm:px-[24px] lg:px-[32px]">
                <div className="max-w-[1280px] mx-auto">

                    <NewsList items={newsRecaps ?? []} />
                </div>
            </section>

            <section className="w-full pb-15">
                <div className="max-w-[1280px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] pt-15">
                    <div className="border border-[#CFE2A7] rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] mx-[0] sm:mx-[24px] lg:mx-[50px] p-[12px] sm:p-[24px] lg:p-[32px]">

                        {/* INNER BORDER */}
                        <div className="border border-[#CFE2A7] rounded-[16px] p-5 sm:p-8 flex flex-col">
                            <div className="max-w-[1184px] mx-auto flex flex-col gap-[24px] sm:gap-[40px] text-center">
                                <h2 className="font-poppins font-medium text-[30px] sm:text-[56px] lg:text-[64px] leading-tight text-[#00360C]">
                                    Why These Stories Matter
                                </h2>
                                <p className="font-poppins font-normal text-[16px] leading-[24px] text-left text-[#00360C] max-w-[900px] mx-auto">
                                    The stories we share highlight real environmental challenges and the efforts being made to create positive change. By showcasing climate news and community events, we help students understand how global issues connect to everyday actions. These updates encourage awareness, responsibility, and thoughtful action — inspiring young minds to learn, care, and contribute toward a healthier planet.
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </section>


        </main>
    );
}
