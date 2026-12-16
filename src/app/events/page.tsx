"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { findEventCategory } from "@/lib/eventCategories";

export default function EventsPage() {
  const [selectedActivity, setSelectedActivity] = useState(0);
  const [events, setEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [glassX, setGlassX] = useState(0);
  const rowRef = useRef<HTMLDivElement | null>(null);

  const NotchedBorder = () => (
    <svg
      viewBox="0 0 620 560"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ pointerEvents: "none" }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
    >
      <mask id="notch-mask" fill="white">
        <path d="M608 0C614.627 0 620 5.37258 620 12V488C620 492.418 616.418 496 612 496H428C421.373 496 416 501.373 416 508V552C416 556.418 412.418 560 408 560H12C5.37258 560 0 554.627 0 548V84C0 79.5817 3.58172 76 8 76H68C72.4183 76 76 72.4183 76 68V8C76 3.58172 79.5817 0 84 0H608Z" />
      </mask>

      <path
        d="M608 0C614.627 0 620 5.37258 620 12V488C620 492.418 616.418 496 612 496H428C421.373 496 416 501.373 416 508V552C416 556.418 412.418 560 408 560H12C5.37258 560 0 554.627 0 548V84C0 79.5817 3.58172 76 8 76H68C72.4183 76 76 72.4183 76 68V8C76 3.58172 79.5817 0 84 0H608Z"
        stroke="#CFE2A7"
        strokeWidth="2"
        mask="url(#notch-mask)"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );

  const activities = [
    {
      iconImage: "/cleanupicon100.svg",
      title: "Clean-Up Drives",
      description: "Clean-up drives are one of our most impactful activities. Students come together to restore parks, beaches, playgrounds, and community areas by collecting waste, identifying recyclables, and learning how pollution affects ecosystems. These drives help young volunteers understand the real consequences of littering and the importance of taking responsibility for the spaces we share. Each event is fully supervised by our team, ensuring safety while giving students the chance to make a visible and meaningful difference in their environment.",
      image: "/cleanup.jpg"
    },
    {
      iconImage: "/ecoworkshopicon.svg",
      title: "Eco Workshops",
      description: "Our workshops turn learning into creativity. Students participate in hands-on activities like recycling crafts, eco-art, compost demonstrations, climate awareness games, and simple science experiments that explain environmental concepts in a fun, practical way. These workshops build problem-solving skills, teamwork, and confidence while helping students understand how small habits can lead to big change. Every activity is safe, supervised, and designed to make students feel excited about taking care of the planet.",
      image: "/workshop.jpg"
    },
    {
      iconImage: "/schoolcampaignicon.svg",
      title: "School Campaigns",
      description: "Our awareness campaigns bring environmental education directly to classrooms. We introduce students to topics like climate change, biodiversity, waste management, and sustainable living in a way that is simple, relatable, and exciting. Through demonstrations, visual learning tools, and interactive challenges, students gain the knowledge they need to make informed decisions and develop strong habits that protect the planet. Every session is designed to inspire and empower participants while maintaining a safe and supportive environment.",
      image: "/outreach.jpg"
    },
    {
      iconImage: "/naturewalkicon.svg",
      title: "Nature Walks",
      description: "Nature walks give students the opportunity to observe the environment up close. Led by trained educators, these guided explorations help participants learn about native plants, local wildlife, soil types, micro-ecosystems, and ecological relationships. Students develop curiosity, observation skills, and an appreciation for the natural world. These sessions also promote mindfulness and help young learners reconnect with nature — something rarely experienced in a screen-filled world. Every walk is conducted safely with planned routes and full supervision.",
      image: "/nature-walk.jpg"
    }
  ];

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });

      if (error) throw error;

      setEvents(data || []);
    } catch (err) {
      console.error("Events fetch error:", err);
    } finally {
      setLoadingEvents(false);
    }
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);

    return {
      monthYear: date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      day: date.getDate(),
      weekday: date.toLocaleDateString("en-US", {
        weekday: "long",
      }),
    };
  };


  useEffect(() => {
    const interval = setInterval(() => {
      setSelectedActivity((prev) =>
        prev === activities.length - 1 ? 0 : prev + 1
      );
    }, 10000); // 10 seconds

    return () => clearInterval(interval);
  }, [activities.length]);

  useEffect(() => {
    const el = iconRefs.current[selectedActivity];
    const row = rowRef.current;

    if (!el || !row) return;

    const iconRect = el.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();

    const iconCenter = iconRect.left + iconRect.width / 2;
    const relativeCenter = iconCenter - rowRect.left;

    const glassWidth = iconRect.width; // same size as icon

    setGlassX(relativeCenter - glassWidth / 2);
  }, [selectedActivity]);

  useEffect(() => {
    const handleResize = () => {
      const el = iconRefs.current[selectedActivity];
      const row = rowRef.current;

      if (!el || !row) return;

      const iconRect = el.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();

      const iconCenter = iconRect.left + iconRect.width / 2;
      const relativeCenter = iconCenter - rowRect.left;

      setGlassX(relativeCenter - iconRect.width / 2);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [selectedActivity]);

  return (
    <main className="w-full min-h-screen bg-[#FCFFF7]">

      {/* ================= HERO SECTION ================= */}
      {/* HERO SECTION */}
      <section className="w-full h-[90vh] sm:h-[85vh] lg:h-screen p-[12px]">
        <div className="relative w-full h-full rounded-[16px] sm:rounded-[20px] lg:rounded-[24px] overflow-hidden">

          <Image
            src="/events-bg.png"
            alt="Buddy’s Burrow animals"
            width={1920}
            height={1080}
            priority
            className="w-full h-full object-cover object-[60%_center]"
          />

          {/* Glass text */}
          <div className="absolute bottom-[20px] sm:bottom-[28px] lg:bottom-[80px] left-[16px] sm:left-[24px] lg:left-[92px] z-10 max-w-[300px] sm:max-w-[420px] lg:max-w-[520px]">
            <div className="bg-black/20 backdrop-blur-[10px]  shadow-xl rounded-[10px] sm:rounded-[12px] px-[16px] sm:px-[20px] lg:px-[24px] py-[14px] sm:py-[16px] lg:py-[20px]">
              <h2 className="text-white text-[22px] sm:text-[28px] lg:text-[52px] font-medium font-poppins">
                Join Hands, Take Action, Make an Impact.
              </h2>
            </div>
          </div>

        </div>
      </section>


      {/* ================= WHY OUR EVENTS MATTER SECTION ================= */}
      <section className="w-full">
        <div className="max-w-[1166px] mx-auto px-[16px] sm:px-[24px] lg:px-[32px] py-[20px] sm:py-[40px] lg:py-[60px] text-center">

          <h3 className="text-[28px] sm:text-[40px] lg:text-[61px] font-poppins text-[#002E0B] font-medium">
            Why Our Events Matter
          </h3>

          <p className="mt-[20px] text-left text-[16px] sm:text-[18px] lg:text-[25px] font-poppins font-medium text-[#00360C]">
            Buddy’s Burrow events bring learning into the real world. From clean-up drives and nature walks to school awareness campaigns and environmental workshops, every event gives students a chance to make a visible impact. These experiences help young learners understand environmental problems, work together, and build a habit of caring for the planet — not just in theory, but in action.
          </p>

        </div>
      </section>


      {/* ================= UPCOMING EVENTS SECTION ================= */}
      <section className="w-full px-4 sm:px-6 lg:px-[82px] mt-10">
        <div className="max-w-[1276px] mx-auto flex flex-col gap-[36px]">

          <h3 className="text-[28px] sm:text-[40px] text-center lg:text-[61px] font-poppins text-[#002E0B] font-medium">
            Upcoming Events
          </h3>

          {loadingEvents && (
            <div className="text-center text-[#00360C]">Loading events...</div>
          )}

          {!loadingEvents && events.length === 0 && (
            <div className="text-center text-[#00360C]">No events scheduled</div>
          )}

          {!loadingEvents && events.map((event, index) => {

            const { monthYear, day, weekday } = formatEventDate(event.event_date);
            const isSwapped = index % 2 !== 0;
            const category = findEventCategory(event.category);

            const DetailCard = (
              <div className="relative w-full isolate lg:basis-1/2 rounded-[12px] aspect-[620/560]">

                {/* SVG BORDER */}
                <div className="absolute inset-0 z-[1] pointer-events-none">
                  <NotchedBorder />
                </div>

                {/* EVENT TYPE ICON — fills the notch cut into the top-left corner
                    (notch is 76×76 in the 620×560 border artwork) */}
                {category && (
                  <div
                    className="absolute top-0 left-0 z-[5] flex items-center justify-center"
                    style={{ width: `${(76 / 620) * 100}%`, height: `${(76 / 560) * 100}%` }}
                  >
                    <img
                      src={category.iconDark}
                      alt={category.label}
                      title={category.label}
                      className="w-[68%] h-[68%] object-contain"
                    />
                  </div>
                )}

                {/* CONTENT */}
                <div className="absolute inset-0 z-[10] px-6 sm:px-8 lg:px-[50px] flex flex-col justify-center">

                  {/* TOP SAFE AREA (top notch = 76px) */}
                  <div className="pt-[13.6%] flex flex-col gap-[clamp(8px,1.2vw,15px)]">

                    <h3 className="font-poppins font-medium text-[18px] sm:text-[22px] lg:text-[25px] text-[#00360C]">
                      <span className="text-[clamp(18px,2.4vw,31px)]">{event.category}</span>
                    </h3>

                    <p className="font-poppins font-medium text-[18px] sm:text-[22px] lg:text-[25px] text-[#00360C]">
                      <span className="text-[clamp(18px,2.4vw,31px)]">Location</span> – {event.location}
                    </p>

                    <p className="font-poppins font-medium text-[18px] sm:text-[22px] lg:text-[31px] text-[#00360C]">
                      Time – {event.start_time} to {event.end_time}
                    </p>

                    <p className="font-poppins text-[14px] sm:text-[16px] italic text-[#00360C]">
                      This event is supervised by the Buddy’s Burrow team and follows all safety guidelines.
                    </p>

                  </div>

                </div>

                {/* BUTTON — notch placement */}

                <div
                  className="absolute z-[50] pointer-events-auto"
                  style={{
                    right: "0.1%",
                    bottom: "0.23%",
                    width: "31%",
                    height: "9.30%",
                  }}
                >

                  <a
                    href={event.link}
                    target="_blank"
                    rel="noopener noreferrer" className="w-full h-full flex items-center justify-center sm:justify-start gap-[2px] sm:gap-[4px] lg:gap-[7px] border-[1px] border-[#005715] rounded-[4px] sm:rounded-[8px] pl-[4%] pr-[1%] bg-[#FCFFF7]">

                    <span className="font-poppins font-medium text-[#005715] whitespace-nowrap text-[12px] sm:text-[16px]">
                      Show Interest
                    </span>

                    <span className="bg-[#005715] text-white rounded-[4px] sm:rounded-[6px]
                 hidden sm:flex items-center justify-center
                 h-[90%] aspect-square shrink-0">
                      <img
                        src="/arrow-up-icon.svg"
                        alt=""
                        className="w-[30%] h-[30%] sm:w-[35%] sm:h-[35%] lg:w-[40%] lg:h-[40%]"
                      />
                    </span>
                  </a>
                </div>
              </div>
            );

            const DateCard = (
              <div className="relative w-full lg:basis-1/2 rounded-[24px] lg:aspect-[620/560] p-4 sm:p-6 lg:p-[30px] flex flex-col items-center justify-center gap-[6px] overflow-hidden shadow-sm">
                <div className="absolute inset-0 bg-white/2" />

                <div className="relative z-10 w-full text-center">
                  <p className="font-poppins font-bold text-[24px] sm:text-[36px] lg:text-[58px] text-[#002E0B] pb-3">
                    {monthYear}
                  </p>
                  <div className="w-full h-[1px] bg-[#CFE2A7]" />
                </div>

                <p className="relative z-10 font-poppins font-bold text-[80px] sm:text-[120px] lg:text-[200px] leading-none lg:leading-normal py-2 lg:py-0 text-[#002E0B]">
                  {day}
                </p>

                <p className="relative z-10 font-poppins font-bold text-[24px] sm:text-[32px] lg:text-[48px] text-[#002E0B]">
                  {weekday}
                </p>
              </div>
            );

            return (
              // Date first on small screens; desktop alternates sides
              <div key={event.id} className={`flex flex-col gap-4 sm:gap-6 lg:gap-[36px] ${isSwapped ? "lg:flex-row" : "lg:flex-row-reverse"}`}>
                {DateCard}
                {DetailCard}
              </div>
            );
          })}

        </div>
      </section>

      {/* ================= WHAT WE DO SECTION ================= */}
      <section className="w-full bg-[#005715] px-4 sm:px-6 lg:px-[82px] py-12 lg:py-16 mt-16 lg:mt-20">
        <div className="max-w-[1276px] mx-auto">
          <h2 className="font-poppins font-medium text-2xl sm:text-3xl lg:text-[58px] text-center text-white mb-8">
            What We Do <span>@Buddy&apos;s Burrow</span>
          </h2>

          <p className="font-poppins font-normal text-[16px] sm:text-[20px] text-center text-white/90 leading-relaxed max-w-[1200px] mx-auto mb-12">
            Every event we conduct is thoughtfully planned to make a meaningful experience for students while keeping safety our top priority. We provide clear guidance, supervision, and support so that kids feel confident in their actions and understand the purpose behind every task.
          </p>

          {/* Icons Grid */}
          <div className="flex justify-center items-center flex-col mb-12">
            <div ref={rowRef} className="relative flex gap-2 sm:gap-6 md:gap-8 lg:gap-12 items-center mb-10">
              {/* Moving Glass Effect */}
              <div
                className="absolute
  w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20
  rounded-full
  bg-black/10 backdrop-blur-[12px]
  shadow-xl
  transition-all duration-700 ease-in-out
  before:content-[''] before:absolute before:inset-0
  before:rounded-full
  before:shadow-[inset_0_2px_4px_rgba(255,255,255,0.35)]
  before:pointer-events-none"
                style={{
                  transform: `translateX(${glassX}px)`
                }}
              />
              {activities.map((activity, index) => {
                return (
                  <button
                    ref={(el) => {
                      iconRefs.current[index] = el;
                    }}
                    key={index}
                    onClick={() => setSelectedActivity(index)}
                    className={`group flex flex-col items-center gap-2 transition-all ${selectedActivity === index
                      ? "opacity-100"
                      : "opacity-60 hover:opacity-80"
                      }`}
                  >
                    <div
                      className={`
                      relative
  w-14 h-14
  sm:w-16 sm:h-16
  lg:w-20 lg:h-20
  rounded-2xl
  flex items-center justify-center
  transition-all duration-500 overflow-hidden
                      ${selectedActivity === index ? 'bg-transparent' : 'bg-transparent'}
                    `}
                    >

                      {/* Icon Image */}
                      <Image
                        src={activity.iconImage}
                        alt={activity.title}
                        width={50}
                        height={50}
                        className={`
                        relative z-10 transition-all duration-300
                        ${selectedActivity === index ? 'scale-120' : 'scale-100 group-hover:scale-105'}
                      `}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Activity Display Card */}
            <div
              className="
              border border-[#90B73B]
              rounded-[24px]
              p-3 sm:p-8
              flex flex-col lg:flex-row
              items-center
              gap-[18px]
              h-auto lg:h-[624px]
            "
            >
              {/* Image */}
              <div
                className="
                relative
                w-full lg:w-[560px]
                h-[260px] lg:h-[560px]
                rounded-xl
                overflow-hidden
                flex-shrink-0
              "
              >
                <Image
                  src={activities[selectedActivity].image}
                  alt={activities[selectedActivity].title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-cover object-center"
                  priority
                />
              </div>

              {/* Text Content (Right Side with Border) */}
              <div
                className="
    relative
    flex-1 min-h-[320px]
    h-auto lg:h-[560px]
    border border-[#90B73B]
    rounded-[16px]
    p-5 pt-16 sm:p-6 sm:pt-16
    flex flex-col justify-center
  "
              >
                {/* Icon pinned to top-left */}
                <div className="absolute top-4 left-4 w-10 h-10 rounded-lg overflow-hidden">
                  <Image
                    src={activities[selectedActivity].iconImage}
                    alt={activities[selectedActivity].title}
                    width={45}
                    height={45}
                    className="relative z-10"
                  />
                </div>

                <div className="flex items-start gap-3 mb-4">
                  <h3 className="font-poppins font-medium text-xl sm:text-[40px] text-white">
                    {activities[selectedActivity].title}
                  </h3>
                </div>

                <p className="font-poppins font-normal text-sm sm:text-base text-white/90 leading-relaxed">
                  {activities[selectedActivity].description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SAFETY & SUPERVISION SECTION ================= */}
      <section
        id="safety"
        className="w-full px-4 sm:px-6 lg:px-[50px] mt-16 lg:mt-20 pb-16"
      >
        {/* Outer Container */}
        <div
          className="
            max-w-[1340px] p-3 sm:p-6
            h-auto lg:h-[384px]
            mx-auto
            border border-[#CFE2A7]
            rounded-[24px]
            bg-[#FCFFF7]
            flex items-center justify-center
          "
        >
          {/* Inner Container */}
          <div
            className="
              w-full
              max-w-[1276px]
              h-auto lg:h-[320px]
              mx-auto
              border border-[#CFE2A7]
              rounded-[16px]
              p-5 sm:p-8
              flex flex-col
              gap-[36px] items-center justify-center
            "
          >
            {/* Content Wrapper */}
            <div
              className="
                w-full
                max-w-[1184px]
                flex flex-col
                gap-[24px] sm:gap-[40px]
              "
            >
              {/* Heading */}
              <h2
                className="
                  font-poppins
                  font-medium
                  text-[34px] sm:text-[56px] lg:text-[82px]
                  leading-tight lg:leading-[64.07px]
                  text-[#00360C]
                  text-center
                  mx-auto
                "
              >
                Safety &amp; Supervision
              </h2>

              {/* Description */}
              <p
                className="
                  font-poppins
                  font-normal
                  text-[16px]
                  leading-[24px]
                  text-[#00360C]
                  max-w-[1184px]
                "
              >
                What makes us different is our commitment to youth-centered environmental education.
                We teach in a way that is easy to understand, engaging, and designed specifically
                for young minds. By integrating fun activities, real community programs, and
                accessible online learning, we create an environment where students feel excited
                to learn — and inspired to make a difference.
              </p>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}