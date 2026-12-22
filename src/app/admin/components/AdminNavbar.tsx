"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type Crumb = { label: string; href?: string };

/**
 * Breadcrumb trail for an admin page, or null on the dashboard (which shows the
 * greeting instead). The last crumb is the current page and isn't a link.
 */
function crumbsFor(pathname: string): Crumb[] | null {
    const [section, id, sub, subId] = pathname.replace(/^\/admin\/?/, "").split("/").map(decodeURIComponent);

    switch (section) {
        case "courses": {
            const list = { label: "Courses", href: "/admin/courses" };
            if (!id) return [{ label: "Courses" }];
            if (id === "new") return [list, { label: "New Course" }];
            const course = { label: "Edit Course", href: `/admin/courses/${id}` };
            if (sub !== "modules" || !subId) return [list, { label: "Edit Course" }];
            return [list, course, { label: subId === "new" ? "New Module" : "Edit Module" }];
        }
        case "events": {
            if (!id) return [{ label: "Events" }];
            return [{ label: "Events", href: "/admin/events" }, { label: id === "new" ? "New Event" : "Edit Event" }];
        }
        case "news&recaps": {
            if (!id) return [{ label: "News & Recaps" }];
            return [{ label: "News & Recaps", href: "/admin/news&recaps" }, { label: id === "new" ? "New Blog" : "Edit Blog" }];
        }
        case "donations":
            return [{ label: "Donations", href: "/admin/donations" }, { label: "Donations overview" }];
        default:
            return null; // dashboard
    }
}

export default function AdminNavbar() {
    const [name, setName] = useState("Admin");
    const pathname = usePathname();
    const crumbs = crumbsFor(pathname ?? "");

    useEffect(() => {
        const loadUser = async () => {
            const { data } = await supabase.auth.getUser();

            const userName =
                data.user?.user_metadata?.name ||
                data.user?.email?.split("@")[0] ||
                "Admin";

            setName(userName);
        };

        loadUser();
    }, []);

    return (
        <div className="sticky top-0 z-40 bg-white pl-16 pr-4 sm:pr-6 lg:px-6 py-4 flex items-center gap-4 shadow-[1px_1px_5px_0px_#00000040]">

            {crumbs ? (
                // Breadcrumb, e.g. Courses › New Course
                <nav aria-label="Breadcrumb" className="min-w-0">
                    <ol className="flex items-center gap-1.5 sm:gap-2 text-[#90B73B] text-[15px] sm:text-[18px] min-w-0">
                        {crumbs.map((c, i) => {
                            const last = i === crumbs.length - 1;
                            return (
                                <li key={i} className={`flex items-center gap-1.5 sm:gap-2 ${last ? "min-w-0" : "shrink-0"}`}>
                                    {i > 0 && <ChevronRight size={18} className="shrink-0" aria-hidden />}
                                    {c.href && !last ? (
                                        <Link href={c.href} className="font-medium hover:underline whitespace-nowrap">{c.label}</Link>
                                    ) : (
                                        <span aria-current="page" className="truncate">{c.label}</span>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </nav>
            ) : (
                // Greeting
                <p className="text-[#90B73B] text-[18px] font-medium hidden md:block truncate">
                    Welcome back <span className="font-semibold">{name}</span>!
                </p>
            )}

            {/* Profile Right */}
            <div className="ml-auto flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gray-200" />
                <div className="min-w-0">
                    <p className="font-semibold truncate max-w-[180px]">{name}</p>
                    <p className="text-xs text-gray-500">Admin</p>
                </div>
            </div>

        </div>
    );
}
