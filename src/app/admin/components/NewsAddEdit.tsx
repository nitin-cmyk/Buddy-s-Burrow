"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, Save, ArrowUp, ArrowDown, FileEdit } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import GoBack from "./GoBack";
import { useUnsavedChanges } from "../lib/useUnsavedChanges";
import { toast, confirmDialog } from "./feedback";

type NewsEditorProps = {
    mode: "create" | "edit";
};



export default function NewsEditor({ mode }: NewsEditorProps) {


    const router = useRouter();
    const params = useParams();

    const newsId = mode === "edit" ? (params.id as string) : undefined;

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [existingThumbnail, setExistingThumbnail] = useState<string | null>(null);


    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [image, setImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    // Draft posts are hidden from the public site until published
    const [status, setStatus] = useState<"draft" | "published">("draft");
    const [publishedAt, setPublishedAt] = useState<string | null>(null);

    // Warn before leaving with unsaved edits (a newly picked image counts too)
    const [loaded, setLoaded] = useState(false);
    const { markSaved } = useUnsavedChanges(
        JSON.stringify([title, content, image ? `${image.name}:${image.size}` : null]),
        mode === "create" || loaded,
    );


    const fileRef = useRef<HTMLInputElement>(null);

    const handleUploadClick = () => {
        fileRef.current?.click();
    };

    useEffect(() => {
        if (mode !== "edit" || !newsId) return;

        const fetchBlog = async () => {
            try {
                setFetching(true);

                const { data, error } = await supabase
                    .from("news_recaps")
                    .select("*")
                    .eq("id", newsId)
                    .single();

                if (error) throw error;

                setTitle(data.title || "");
                setContent(data.content || "");
                setExistingThumbnail(data.thumbnail_url || null);
                setPreviewUrl(data.thumbnail_url || null);
                setStatus(data.status === "published" ? "published" : "draft");
                setPublishedAt(data.published_at ?? null);
                setLoaded(true);

            } catch (err) {
                console.error(err);
                toast.error("Failed to load blog");
            } finally {
                setFetching(false);
            }
        };

        fetchBlog();
    }, [mode, newsId]);



    useEffect(() => {
        return () => {
            if (previewUrl?.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);



    /**
     * Save the post. `nextStatus` "keep" leaves a draft a draft and a published
     * post published; "published" / "draft" also publish or unpublish it.
     */
    const handleSave = async (nextStatus: "keep" | "draft" | "published" = "keep") => {

        if (loading) return;

        if (!title.trim()) {
            toast.error("Title is required");
            return;
        }

        if (!content.trim()) {
            toast.error("Content is required");
            return;
        }

        // ✅ IMAGE VALIDATION
        if (mode === "create" && !image) {
            toast.error("Thumbnail image is required");
            return;
        }

        if (mode === "edit" && !image && !existingThumbnail) {
            toast.error("Thumbnail image is required");
            return;
        }


        setLoading(true);


        try {

            // ================= UPLOAD IMAGE =================
            let finalThumbnail: string | null = existingThumbnail;

            if (image) {


                const fileExt = image.name.split(".").pop();
                const fileName = `${crypto.randomUUID()}.${fileExt}`;
                const filePath = `news/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from("news-assets")
                    .upload(filePath, image);

                if (uploadError) throw uploadError;

                const { data } = supabase.storage
                    .from("news-assets")
                    .getPublicUrl(filePath);

                if (!data?.publicUrl) throw new Error("Failed to get image URL");

                finalThumbnail = data.publicUrl;

                // DELETE OLD IMAGE AFTER SUCCESSFUL UPLOAD
                if (mode === "edit" && existingThumbnail) {


                    const oldPath = getStoragePath(existingThumbnail);

                    if (oldPath) {
                        const { error: removeError } = await supabase.storage
                            .from("news-assets")
                            .remove([oldPath]);

                        if (removeError) {
                            console.warn("Old image cleanup failed", removeError);
                        }
                    }
                }
            }

            // ================= STATUS ==============
            const finalStatus = nextStatus === "keep" ? status : nextStatus;
            // First time a post goes live it gets its publish date; unpublishing
            // and re-publishing keeps the original date.
            const finalPublishedAt =
                finalStatus === "published" ? (publishedAt ?? new Date().toISOString()) : publishedAt;

            const fields = {
                title: title.trim(),
                content: content.trim(),
                thumbnail_url: finalThumbnail,
                status: finalStatus,
                published_at: finalPublishedAt,
            };

            // ================= INSERT ==============

            if (mode === "create") {

                const { error } = await supabase
                    .from("news_recaps")
                    .insert(fields);

                if (error) throw error;

                toast.success(finalStatus === "published" ? "Blog published" : "Blog saved as draft");

            } else {

                if (!newsId) throw new Error("Missing news ID");

                const { error } = await supabase
                    .from("news_recaps")
                    .update({ ...fields, updated_at: new Date().toISOString() })
                    .eq("id", newsId);


                if (error) throw error;

                toast.success(
                    nextStatus === "published" ? "Blog published"
                        : nextStatus === "draft" ? "Blog unpublished — it's now a draft"
                            : "Blog updated"
                );
            }

            markSaved();
            router.push("/admin/news&recaps");


        } catch (err: any) {
            console.error(err);
            toast.error(err?.message || "Failed to save blog");
        } finally {
            setLoading(false);
        }
    };

    const getStoragePath = (url: string) => {
        if (!url) return "";

        try {
            const decoded = decodeURIComponent(url);
            const parts = decoded.split("/news-assets/");
            return parts.length > 1 ? parts[1] : "";
        } catch {
            return "";
        }
    };




    if (fetching) {
        return (
            <div className="flex items-center justify-center h-[60vh] text-[#455F0F] text-lg font-medium">
                Loading blog…
            </div>
        );
    }


    return (
        <div className="px-3 sm:px-6 lg:px-10 py-4 max-w-[1400px] mx-auto">

            {/* GO BACK */}
            <GoBack href="/admin/news&recaps" className="mb-6" />

            {/* TITLE */}
            <h1 className="text-[22px] sm:text-[25px] font-medium text-[#455F0F] mb-8">
                {mode === "create" ? "Create Blog" : "Edit Blog"}
            </h1>

            {/* ================= THUMBNAIL ================= */}
            <h2 className="text-[18px] sm:text-[20px] font-medium text-[#33470B] mb-3">
                Blog Thumbnail :
            </h2>

            <div className="border border-[#CFE2A7] rounded-[12px] p-4 mb-8 flex flex-col gap-4">

                {(previewUrl || existingThumbnail) && (
                    <div className="w-full h-[180px] rounded-lg overflow-hidden mb-3">
                        <img
                            src={previewUrl || existingThumbnail!}
                            alt="preview"
                            className="w-full h-full object-cover"
                        />
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-[12px] font-light text-[#7B7B7B] max-w-full sm:max-w-[70%]">
                        Upload a visual that related to this blog or event, choose a landscape image, Image shouldn’t exceed 20 MB
                    </p>

                    <input
                        type="file"
                        hidden
                        ref={fileRef}
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            if (!file.type.startsWith("image/")) {
                                toast.error("Please upload a valid image");
                                return;
                            }

                            if (file.size > 20 * 1024 * 1024) {
                                toast.error("Image must be less than 20MB");
                                return;
                            }

                            if (previewUrl) URL.revokeObjectURL(previewUrl);

                            setImage(file);

                            const url = URL.createObjectURL(file);
                            setPreviewUrl(url);
                        }}
                    />

                    <button
                        onClick={handleUploadClick}
                        className="flex text-[14px] sm:text-[16px] items-center gap-2 bg-[#90B73B] text-white px-4 py-2 rounded-[4px] font-semibold self-start sm:self-auto"
                    >
                        Upload Image
                        <Upload size={18} />
                    </button>
                </div>
            </div>

            {/* ================= TITLE ================= */}
            <h2 className="text-[18px] sm:text-[20px] font-medium text-[#33470B] mb-2">
                Blog Title :
            </h2>

            <div className="border border-[#CFE2A7] rounded-[12px] px-4 py-3 mb-8">

                <input
                    value={title}
                    maxLength={120}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Display Name for Blog. (This Text will be shown as the title)"
                    className="w-full outline-none placeholder:text-[12px] text-[14px] bg-transparent"
                />

                <div className="mt-2">
                    <div className="h-[1px] bg-[#D9D9D9] w-full mb-1"></div>
                    <div className="flex justify-end">
                        <p className="text-[10px] text-[#7B7B7B]">
                            max 120 characters
                        </p>
                    </div>
                </div>

            </div>

            {/* ================= CONTENT ================= */}
            <div className="border border-[#CFE2A7] rounded-[18px] p-3 sm:p-4 shadow-[1px_1px_2px_0px_#0000001A,-1px_-1px_2px_0px_#0000001A] mb-10">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">

                    <h2 className="text-[18px] sm:text-[20px] font-medium text-[#33470B]">
                        Blog Sub Text :
                    </h2>

                    {/* Toolbar */}
                    <div className="flex gap-4 text-[#33470B]">
                        <span className="font-bold cursor-pointer">B</span>
                        <span className="cursor-pointer">•</span>
                        <span className="cursor-pointer">≡</span>
                    </div>

                </div>

                <div className="border border-[#CFE2A7] rounded-[14px] p-2 mt-3">

                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={10}
                        placeholder="Write your blog content..."
                        className="w-full outline-none text-[14px] text-[#7B7B7B] resize-none"
                    />

                </div>

            </div>

            {/* ================= ACTIONS ================= */}
            <div className="flex flex-col sm:flex-row justify-center gap-4 sm:gap-8">

                {mode === "edit" && (
                    <button
                        disabled={loading}
                        onClick={async () => {

                            if (!(await confirmDialog({
                                title: "Delete this blog?",
                                message: "The post and its image will be removed. This can't be undone.",
                                confirmLabel: "Delete blog",
                            }))) return;

                            if (existingThumbnail) {
                                const path = getStoragePath(existingThumbnail);

                                if (path) {
                                    await supabase.storage
                                        .from("news-assets")
                                        .remove([path]);
                                }
                            }

                            if (!newsId) {
                                toast.error("Missing news ID");
                                return;
                            }

                            const { error } = await supabase
                                .from("news_recaps")
                                .delete()
                                .eq("id", newsId);

                            if (error) {
                                toast.error(error.message);
                                return;
                            }

                            toast.success("Blog deleted");
                            router.push("/admin/news&recaps");
                        }}

                        className="border border-red-500 text-red-500 px-6 sm:px-8 py-3 rounded-lg font-medium"
                    >
                        Delete Blog
                    </button>

                )}

                {/* SAVE: as draft for a new post, keeps the current status otherwise */}
                <button
                    onClick={() => handleSave(mode === "create" ? "draft" : "keep")}
                    disabled={loading}
                    className="border border-[#7B7B7B] text-[#3E3E3E] px-8 sm:px-10 py-3 rounded-lg flex items-center justify-center gap-2 font-medium hover:bg-gray-100 transition disabled:opacity-50"
                >
                    {loading ? "Saving..." : mode === "create" ? "Save as Draft" : "Save Changes"}
                    {mode === "create" ? <FileEdit size={18} /> : <Save size={18} />}
                </button>

                {/* PUBLISH / UNPUBLISH */}
                <button
                    onClick={() => handleSave(status === "published" ? "draft" : "published")}
                    disabled={loading}
                    className={`px-8 sm:px-10 py-3 rounded-lg flex items-center justify-center gap-2 font-medium transition disabled:opacity-50 ${
                        status === "published"
                            ? "text-[#FF5A1E] border border-[#FF5A1E] hover:bg-orange-50"
                            : "bg-[#455F0F] hover:bg-[#3c530c] text-white"
                    }`}
                >
                    {status === "published" ? "Unpublish" : "Publish"}
                    {status === "published" ? <ArrowDown size={18} /> : <ArrowUp size={18} />}
                </button>

            </div>

            {mode === "edit" && (
                <p className="mt-3 text-center text-[12px] text-gray-500" aria-live="polite">
                    {status === "published" ? "This post is live on the website" : "This post is a draft — only admins can see it"}
                </p>
            )}

        </div >
    );
}
