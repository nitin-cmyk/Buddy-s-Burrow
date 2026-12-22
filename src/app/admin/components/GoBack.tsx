import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * "← Go back" used across the admin pages. Always goes up one level to `href`
 * (e.g. module editor → its course, course editor → course list), so it behaves
 * the same however the admin got to the page.
 */
export default function GoBack({ href, className = "" }: { href: string; className?: string }) {
    return (
        <Link
            href={href}
            className={`inline-flex items-center gap-3 text-[16px] sm:text-[18px] text-[#00360C] hover:opacity-75 transition ${className}`}
        >
            <ArrowLeft size={22} strokeWidth={2} aria-hidden />
            Go back
        </Link>
    );
}
