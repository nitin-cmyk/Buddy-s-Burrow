"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { confirmDialog } from "../components/feedback";

/**
 * Warns before leaving an editor with unsaved changes:
 *  - closing / reloading the tab (the browser's own "Leave site?" prompt)
 *  - clicking any in-app link: Go back, breadcrumbs, the sidebar (styled confirm box)
 *
 * `snapshot` is a string of the form's current values; `ready` turns true once
 * the form holds the saved data (right away for a new item, after loading for
 * an existing one). That first snapshot is the "saved" state. Call
 * `markSaved()` after a successful save to make the current values the new
 * saved state.
 */
export function useUnsavedChanges(snapshot: string, ready: boolean) {
    const router = useRouter();
    const saved = useRef<string | null>(null);
    const latest = useRef(snapshot);
    const resetOnNextRender = useRef(false);
    const leaving = useRef(false);

    useEffect(() => {
        latest.current = snapshot;
        if (!ready) return;
        if (saved.current === null || resetOnNextRender.current) {
            saved.current = snapshot;
            resetOnNextRender.current = false;
        }
    });

    useEffect(() => {
        const isDirty = () =>
            !leaving.current && saved.current !== null && latest.current !== saved.current;

        // Tab close / reload / typing a new address
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isDirty()) return;
            e.preventDefault();
            e.returnValue = ""; // needed by some browsers to show the prompt
        };

        // In-app links (capture phase, before Next's <Link> handles the click)
        const onClick = (e: MouseEvent) => {
            if (!isDirty() || e.defaultPrevented || e.button !== 0) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab/window

            const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
            if (!a || a.target === "_blank" || a.hasAttribute("download")) return;

            const url = new URL(a.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search) return;

            e.preventDefault();
            e.stopPropagation();

            confirmDialog({
                title: "Leave without saving?",
                message: "You have unsaved changes on this page. If you leave now, they'll be lost.",
                confirmLabel: "Leave page",
                cancelLabel: "Stay",
            }).then((leave) => {
                if (!leave) return;
                leaving.current = true;
                router.push(url.pathname + url.search + url.hash);
            });
        };

        window.addEventListener("beforeunload", onBeforeUnload);
        document.addEventListener("click", onClick, true);
        return () => {
            window.removeEventListener("beforeunload", onBeforeUnload);
            document.removeEventListener("click", onClick, true);
        };
    }, [router]);

    return {
        /** The current values are now saved (call after a successful save). */
        markSaved: () => {
            resetOnNextRender.current = true;
            saved.current = latest.current;
        },
    };
}
