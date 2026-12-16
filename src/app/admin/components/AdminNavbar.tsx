"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function AdminNavbar() {
    const [name, setName] = useState("Admin");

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

            {/* Greeting */}
            <p className="text-[#90B73B] text-[18px] font-medium hidden md:block truncate">
                Welcome back <span className="font-semibold">{name}</span>!
            </p>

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
