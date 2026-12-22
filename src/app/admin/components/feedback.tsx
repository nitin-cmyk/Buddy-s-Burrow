"use client";

/**
 * Admin feedback, styled like the Log out pop-up, in place of the browser's
 * alert() / confirm():
 *
 *   toast.success("Blog published");
 *   toast.error("Title is required");
 *   if (!(await confirmDialog({ title: "Delete blog?", message: "…", confirmLabel: "Delete" }))) return;
 *
 * <FeedbackHost /> (in the admin layout) draws them, so messages survive page
 * changes such as "saved, now back to the list".
 */

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

// ---------- tiny store ----------

type Toast = { id: number; kind: "success" | "error"; message: string };
type Confirm = {
    title: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    /** Red confirm button for destructive actions (default true) */
    danger?: boolean;
    resolve: (ok: boolean) => void;
};

let toasts: Toast[] = [];
let pendingConfirm: Confirm | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(kind: Toast["kind"], message: string) {
    const id = nextId++;
    toasts = [...toasts, { id, kind, message }];
    emit();
    // Errors stay a little longer so there's time to read them
    setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3500);
}

function dismiss(id: number) {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
}

export const toast = {
    success: (message: string) => push("success", message),
    error: (message: string) => push("error", message),
};

export function confirmDialog(options: Omit<Confirm, "resolve">): Promise<boolean> {
    // A new question replaces any unanswered one (treated as Cancel)
    pendingConfirm?.resolve(false);
    return new Promise((resolve) => {
        pendingConfirm = { danger: true, ...options, resolve };
        emit();
    });
}

function answer(ok: boolean) {
    const current = pendingConfirm;
    pendingConfirm = null;
    emit();
    current?.resolve(ok);
}

// ---------- UI ----------

export function FeedbackHost() {
    const [, rerender] = useState(0);

    useEffect(() => {
        const l = () => rerender((n) => n + 1);
        listeners.add(l);
        return () => {
            listeners.delete(l);
        };
    }, []);

    return (
        <>
            {/* TOASTS */}
            <div
                aria-live="polite"
                className="fixed bottom-4 right-4 left-4 sm:left-auto z-[120] flex flex-col items-stretch sm:items-end gap-3 pointer-events-none"
            >
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        role={t.kind === "error" ? "alert" : "status"}
                        className={`pointer-events-auto flex items-start gap-3 w-full sm:w-[360px] bg-white rounded-[12px] p-4 shadow-xl border-l-4 animate-[toastIn_.2s_ease-out] ${
                            t.kind === "success" ? "border-[#90B73B]" : "border-[#B91C1C]"
                        }`}
                    >
                        {t.kind === "success" ? (
                            <CheckCircle2 size={20} className="text-[#90B73B] shrink-0 mt-0.5" aria-hidden />
                        ) : (
                            <AlertCircle size={20} className="text-[#B91C1C] shrink-0 mt-0.5" aria-hidden />
                        )}
                        <p className="flex-1 text-[14px] text-[#00360C]">{t.message}</p>
                        <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-gray-400 hover:text-gray-600">
                            <X size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {/* CONFIRM */}
            {pendingConfirm && <ConfirmBox {...pendingConfirm} />}
        </>
    );
}

function ConfirmBox({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger }: Confirm) {
    const confirmRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        confirmRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") answer(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    return (
        <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={() => answer(false)}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                className="bg-white w-[90%] max-w-[380px] rounded-[16px] p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 id="confirm-title" className="text-[20px] font-semibold text-[#00360C] mb-2">
                    {title}
                </h3>

                {message && <p className="text-[#6B7280] text-[14px] mb-6">{message}</p>}

                <div className={`flex justify-end gap-3 ${message ? "" : "mt-6"}`}>
                    <button
                        onClick={() => answer(false)}
                        className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        ref={confirmRef}
                        onClick={() => answer(true)}
                        className={`px-4 py-2 rounded-lg text-white ${
                            danger ? "bg-[#B91C1C] hover:bg-red-700" : "bg-[#455F0F] hover:bg-[#3c530c]"
                        }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
