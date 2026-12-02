"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

export default function CoursesPage() {

    const [courses, setCourses] = useState<any[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(true);
    const router = useRouter();
    const [courseProgress, setCourseProgress] = useState<
        Record<string, { started: boolean; completed: boolean }>
    >({});

    const fetchCourses = async () => {
        setLoadingCourses(true);

        try {
            const { data: userData } = await supabase.auth.getUser();
            const userId = userData.user?.id;

            const { data: coursesData, error: coursesError } = await supabase
                .from("courses")
                .select("id, title, cover_image_url, display_order")
                .eq("status", "published")
                .order("display_order", { ascending: true, nullsFirst: false })
                .order("created_at", { ascending: false });

            if (coursesError) throw coursesError;

            setCourses(coursesData || []);

            if (!userId || !coursesData?.length) {
                setCourseProgress({});
                return;
            }

            // Get all modules belonging to the published courses
            const { data: modulesData, error: modulesError } = await supabase
                .from("modules")
                .select("id, course_id")
                .in(
                    "course_id",
                    coursesData.map((course) => course.id)
                );

            if (modulesError) throw modulesError;

            // Get this user's module progress
            const { data: progressData, error: progressError } = await supabase
                .from("user_module_progress")
                .select("course_id, module_id, passed")
                .eq("user_id", userId);

            if (progressError) throw progressError;

            const progressMap: Record<
                string,
                { started: boolean; completed: boolean }
            > = {};

            coursesData.forEach((course) => {
                const courseModules =
                    modulesData?.filter(
                        (module) => module.course_id === course.id
                    ) || [];

                const courseProgress =
                    progressData?.filter(
                        (progress) => progress.course_id === course.id
                    ) || [];

                const passedModules = courseProgress.filter(
                    (progress) => progress.passed === true
                );

                const started = courseProgress.length > 0;

                const completed =
                    courseModules.length > 0 &&
                    passedModules.length === courseModules.length;

                progressMap[course.id] = {
                    started,
                    completed,
                };
            });

            setCourseProgress(progressMap);

        } catch (error) {
            console.error("Failed to fetch courses:", error);
        } finally {
            setLoadingCourses(false);
        }
    };


    useEffect(() => {
        fetchCourses();
    }, []);


    function FAQAccordion() {
        const [openIndex, setOpenIndex] = useState<number | null>(0);

        const faqs = [
            {
                q: "What are Buddy’s Burrow courses about?",
                a: "Buddy’s Burrow courses are designed to help young learners understand important environmental topics such as nature, ecosystems, climate change, wildlife, and sustainability. Each course combines clear explanations, real-world examples, and engaging activities so students don’t just learn concepts, but understand how they apply to everyday life.",
            },
            {
                q: "Who are these courses designed for?",
                a: "Our courses are thoughtfully created for students between the ages of 10 and 15. The content, language, and activities are carefully tailored to match their curiosity, learning level, and attention span, making the experience both educational and enjoyable.",
            },
            {
                q: "Are there activities or practical tasks included?",
                a: "Yes. Many courses include optional hands-on activities and reflection tasks that encourage students to apply what they’ve learned. These activities help connect lessons to real-world actions, making learning more meaningful and memorable.",
            },
            {
                q: "Do students receive a certificate?",
                a: "Yes, students receive a certificate after completing the course and associated learning activities, recognizing their effort and understanding.",
            },
        ];


        return (
            <div className="flex flex-col">
                {faqs.map((faq, index) => {
                    const isOpen = openIndex === index;

                    return (
                        <div
                            key={index}
                            className="border-b border-[#CFE2A7] bg-[#005715]"
                        >
                            {/* Question */}
                            <button
                                onClick={() => setOpenIndex(isOpen ? null : index)}
                                className="w-full flex items-center justify-between gap-[12px] text-left p-[16px] sm:p-[24px] lg:p-[30px]"
                            >
                                <span className="text-[15px] sm:text-[18px] lg:text-[25px] font-poppins font-medium text-white">
                                    {faq.q}
                                </span>

                                <Plus
                                    className={`w-[18px] h-[18px] sm:w-[22px] sm:h-[22px] lg:w-[24px] lg:h-[24px] text-white transition-transform duration-300 ${isOpen ? "rotate-45" : "rotate-0"
                                        }`}
                                />
                            </button>

                            {/* Answer */}
                            <div
                                className={`overflow-hidden transition-all duration-300 ease-out ${isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                                    }`}
                            >
                                <p className="px-[16px] sm:px-[24px] lg:px-[30px] pb-[16px] sm:pb-[24px] text-[13px] sm:text-[15px] lg:text-[16px] font-poppins text-white leading-[1.6]">
                                    {faq.a}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <main className="w-full bg-[#FCFFF7]">

            {/* HERO SECTION */}
            <section className="w-full h-[90vh] sm:h-[85vh] lg:h-screen p-[12px]">
                <div className="relative w-full h-full rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] overflow-hidden">

                    <Image
                        src="/courses-hero.png"
                        alt="Buddy’s Burrow books"
                        width={1920}
                        height={1080}
                        priority
                        className="w-full h-full object-cover"
                    />

                    {/* Glass text */}
                    <div className="absolute bottom-[20px] sm:bottom-[28px] lg:bottom-[40px] left-[16px] sm:left-[24px] lg:left-[32px] z-10 max-w-[300px] sm:max-w-[420px] lg:max-w-[520px]">
                        <div className="bg-black/20 backdrop-blur-[10px] shadow-xl rounded-[10px] sm:rounded-[12px] px-[16px] sm:px-[20px] lg:px-[24px] py-[14px] sm:py-[16px] lg:py-[20px]">
                            <h2 className="text-white text-[22px] sm:text-[28px] lg:text-[48px] font-medium font-poppins leading-tight">
                                Where Curiosity Meets Conservation
                            </h2>
                        </div>
                    </div>

                </div>
            </section>


            {/* Introduction */}

            <section className="w-full">
                <div className="max-w-[1200px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] py-[20px] sm:py-[40px] lg:py-[60px] text-center">

                    <h3 className="text-[28px] sm:text-[40px] lg:text-[61px] font-poppins text-[#002E0B] font-medium">
                        Introduction
                    </h3>

                    <p className="mt-[20px] text-left text-[16px] sm:text-[18px] lg:text-[25px] font-poppins font-medium text-[#00360C]">
                        We’re a community of educators, environmentalists, and mentors who believe every young person can make a difference. Buddy’s Burrow helps students explore how nature works through fun lessons, hands-on activities, and real-world events. We make learning about the planet easy, exciting, and designed for curious minds ready to take the next step
                    </p>
                </div>
            </section>

            <section className="w-full bg-[#005715]">
                <div className="max-w-[1280px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] pt-[30px] pb-[30px]">

                    {/* OUTER BORDER */}
                    <div className="border border-[#CFE2A7] rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] mx-[0] sm:mx-[24px] lg:mx-[50px] p-[16px] sm:p-[24px] lg:p-[32px]">

                        {/* INNER BORDER */}
                        <div className="border border-[#90B73B] rounded-[14px] sm:rounded-[18px] lg:rounded-[20px] p-[20px] sm:p-[28px] lg:p-[36px]">

                            {/* TITLE */}
                            <h3 className="text-[22px] sm:text-[40px] lg:text-[61px] font-poppins font-medium text-white text-center mb-[28px] sm:mb-[36px] lg:mb-[48px]">
                                How Our Courses Work
                            </h3>

                            {/* ICON GRID */}
                            <div className="flex flex-col justify-center items-center gap-[28px] sm:gap-[36px] lg:gap-[40px] w-full">

                                {/* STEP 1 */}
                                <div className="flex flex-col lg:flex-row lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    {/* Icon Column */}
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-start">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/search-icon.svg" alt="Choose course" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    {/* Text Column */}
                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            1. Choose Your Course
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Select a course that matches your interests and learning goals.
                                        </p>
                                    </div>
                                </div>

                                {/* STEP 2 */}
                                <div className="flex flex-col lg:flex-row-reverse lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-end">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/video-icon.svg" alt="Start course" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            2. Start the Course
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Begin your learning journey with guided lessons and videos.
                                        </p>
                                    </div>
                                </div>

                                {/* STEP 3 */}
                                <div className="flex flex-col lg:flex-row lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-start">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/book-icon.svg" alt="Learn concepts" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            3. Learn the Concepts
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Understand key ideas through clear explanations and examples.
                                        </p>
                                    </div>
                                </div>

                                {/* STEP 4 */}
                                <div className="flex flex-col lg:flex-row-reverse lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-end">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/para-icon.svg" alt="Read" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            4. Read and Understand
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Read supporting material to strengthen understanding.
                                        </p>
                                    </div>
                                </div>

                                {/* STEP 5 */}
                                <div className="flex flex-col lg:flex-row lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-start">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/assessment-icon.svg" alt="Assessment" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            5. Assessment & Activity
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Test knowledge with activities and assessments.
                                        </p>
                                    </div>
                                </div>

                                {/* STEP 6 */}
                                <div className="flex flex-col lg:flex-row-reverse lg:items-start items-center gap-[20px] lg:gap-[40px] w-full max-w-[720px]">
                                    <div className="flex-shrink-0 w-[88px] flex justify-center lg:justify-end">
                                        <div className="relative w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px] rounded-[16px] flex items-center justify-center bg-black/5 backdrop-blur-[10px] shadow-xl hover:shadow-xl/30 transition-all duration-500 ease-out before:content-[''] before:absolute before:inset-0 before:rounded-[16px] before:shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] before:pointer-events-none">
                                            <Image src="/certification-icon.svg" alt="Certificate" width={72} height={72} className="sm:w-[36px] sm:h-[36px] lg:w-[72px] lg:h-[72px]" />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-[12px] text-center lg:text-left w-[calc(100%-88px)] max-w-[520px]">
                                        <p className="text-[14px] sm:text-[16px] lg:text-[20px] font-medium text-white font-poppins">
                                            6. Earn Your Certificate
                                        </p>
                                        <p className="text-[12px] sm:text-[14px] lg:text-[16px] text-white font-poppins">
                                            Complete the course and earn your certificate.
                                        </p>
                                    </div>
                                </div>

                            </div>

                        </div>
                    </div>
                </div>
            </section>


            <section className="w-full bg-[#FCFFF7]">
                <div className="max-w-[1280px] mx-auto my-[40px] sm:my-[50px] lg:my-[60px] px-[16px] sm:px-[24px] lg:px-[32px] pt-[60px] sm:pt-[70px] lg:pt-[90px] pb-[40px] sm:pb-[50px] lg:pb-[60px] border border-[#CFE2A7] rounded-[16px]">


                    {/* Section Title */}
                    <h3 className="text-[22px] sm:text-[36px] lg:text-[61px] font-poppins font-medium text-[#00360C] text-center mb-[24px] sm:mb-[36px] lg:mb-[50px]">
                        BROWSE OUR COURSES
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px] sm:gap-[28px] lg:gap-[40px]">

                        {loadingCourses && (
                            <div className="text-[#00360C]">Loading courses...</div>
                        )}

                        {!loadingCourses && courses.length === 0 && (
                            <div className="text-[#00360C]">No courses available</div>
                        )}

                        {courses.map(course => (
                            <div
                                key={course.id}
                                className="relative border border-[#90B73B] rounded-[12px] overflow-hidden bg-white"
                            >

                                <div className="relative w-full h-[200px] sm:h-[240px] lg:h-[400px]">

                                    <Image
                                        src={course.cover_image_url || "/coursesimg.jpg"}
                                        alt={course.title}
                                        fill
                                        className="object-cover"
                                    />

                                    <div className="absolute inset-0 flex items-center justify-center px-[16px] sm:px-[32px] lg:px-[100px]">
                                        <div className="bg-black/20 backdrop-blur-[10px] rounded-[12px] px-[16px] sm:px-[20px] lg:px-[24px] py-[10px] sm:py-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
                                            <h4 className="text-[16px] sm:text-[24px] lg:text-[39px] font-poppins font-medium text-white text-center leading-tight">
                                                {course.title}
                                            </h4>
                                        </div>
                                    </div>

                                </div>

                                <button
                                    onClick={() => router.push(`/courses/${course.id}`)}
                                    className={`absolute bottom-[8px] right-[10px] w-[125px] sm:w-[140px] lg:w-[160px] flex items-center justify-between overflow-hidden rounded-[8px] border cursor-pointer transition-all duration-300 ${courseProgress[course.id]?.completed ||
                                        courseProgress[course.id]?.started
                                        ? "bg-[#006B16] border-[#90B73B] text-white hover:bg-[#007A19]"
                                        : "bg-white border-[#006B16] text-[#006B16] hover:bg-[#F2FFF4]"
                                        }`}
                                >
                                    <span className="flex-1 text-center text-[12px] sm:text-[14px] lg:text-[15px] font-poppins font-medium whitespace-nowrap">
                                        {courseProgress[course.id]?.completed
                                            ? "Completed"
                                            : courseProgress[course.id]?.started
                                                ? "Continue"
                                                : "Start Course"}
                                    </span>

                                    <span
                                        className={`flex shrink-0 items-center justify-center w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] lg:w-[38px] lg:h-[38px] rounded-[7px] m-[2px] ${courseProgress[course.id]?.completed ||
                                                courseProgress[course.id]?.started
                                                ? "bg-white"
                                                : "bg-[#006B16]"
                                            }`}
                                    >
                                        {courseProgress[course.id]?.completed ? (
                                            <Check
                                                className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] lg:w-[20px] lg:h-[20px]"
                                                strokeWidth={3}
                                                color="#006B16"
                                            />
                                        ) : (
                                            <Image
                                                src={
                                                    courseProgress[course.id]?.started
                                                        ? "/arrow_green.svg"
                                                        : "/arrow_white.svg"
                                                }
                                                alt=""
                                                width={15}
                                                height={15}
                                                className="w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] lg:w-[15px] lg:h-[15px]"
                                            />
                                        )}
                                    </span>
                                </button>

                            </div>
                        ))}

                    </div>

                </div>
            </section>

            <section className="w-full bg-[#005715] px-[16px] sm:px-[32px] lg:px-[70px] py-[40px] sm:py-[45px] lg:py-[50px]">
                <div className="max-w-[1200px] mx-auto">

                    <FAQAccordion />

                </div>
            </section>
        </main>
    );
}