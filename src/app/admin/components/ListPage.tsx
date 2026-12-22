import Link from "next/link";
import { Plus } from "lucide-react";

/**
 * Shared layout for the admin list pages (Courses, Events, News & Recaps):
 * same padding, title, loading / error messages and card grid everywhere.
 */
export default function ListPage({
    title,
    loading,
    loadingText,
    error,
    emptyText,
    children,
    after,
}: {
    title: string;
    loading: boolean;
    loadingText: string;
    error?: string;
    /** Shown above the grid when the list has nothing in it */
    emptyText?: string | false;
    children: React.ReactNode;
    /** Extra content under the grid, e.g. a "Past events" section */
    after?: React.ReactNode;
}) {
    return (
        <div className="p-2 sm:p-4 lg:p-6">

            <h1 className="text-[22px] sm:text-[25px] font-medium text-[#455F0F] mb-6 sm:mb-8">
                {title}
            </h1>

            {error && (
                <p role="alert" className="mb-6 rounded-[8px] border border-[#B91C1C]/30 bg-red-50 px-4 py-3 text-[14px] text-[#B91C1C]">
                    {error}
                </p>
            )}

            {!loading && !error && emptyText && (
                <p className="mb-6 text-[15px] text-[#7B7B7B]">{emptyText}</p>
            )}

            {loading ? (
                <p className="text-gray-500 py-10 text-center">{loadingText}</p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
                    {children}
                </div>
            )}

            {!loading && after}
        </div>
    );
}

/** The grey "+ Create New …" card that ends every admin list. */
export function CreateCard({ href, label }: { href: string; label: string }) {
    return (
        <div className="bg-white rounded-[12px] p-2 shadow-sm w-full min-h-[230px] flex">
            <Link
                href={href}
                className="flex-1 rounded-[8px] flex flex-col items-center justify-center gap-3 bg-[#E9E9E9] hover:bg-[#E0E0E0] transition text-center px-4"
            >
                <Plus size={36} className="text-[#3E3E3E]" />
                <span className="text-gray-600 font-medium text-sm sm:text-base">{label}</span>
            </Link>
        </div>
    );
}
