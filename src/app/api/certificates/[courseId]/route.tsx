import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { renderCertificate } from "@/lib/certificate";

// GET /api/certificates/:courseId            → certificate PNG (inline)
// GET /api/certificates/:courseId?download=1 → same, as a file download
//
// Only for the signed-in learner, and only once every current module of the
// course is passed. Rendered on request, so it always shows the learner's
// current name (the profile page promises name changes apply to certificates).
export async function GET(
    req: Request,
    { params }: { params: Promise<{ courseId: string }> }
) {
    const { courseId } = await params;

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(courseId)) {
        return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => cookieStore.getAll(),
                setAll: (toSet) => {
                    toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
                },
            },
        }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.json({ error: "Please log in to view your certificate." }, { status: 401 });
    }

    const [courseRes, modulesRes, progressRes, profileRes] = await Promise.all([
        supabase.from("courses").select("id, title").eq("id", courseId).maybeSingle(),
        supabase.from("modules").select("id").eq("course_id", courseId),
        supabase
            .from("user_module_progress")
            .select("module_id, passed, completed_at, created_at")
            .eq("user_id", user.id)
            .eq("course_id", courseId)
            .eq("passed", true),
        supabase.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    ]);

    const failed = [courseRes, modulesRes, progressRes].find((r) => r.error);
    if (failed) {
        console.error("certificate: lookup failed", failed.error);
        return NextResponse.json({ error: "Couldn't load your certificate. Please try again." }, { status: 500 });
    }

    const course = courseRes.data;
    const modules = modulesRes.data ?? [];
    if (!course || modules.length === 0) {
        return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // Completed = every module that exists now has a passed result
    const passedByModule = new Map(
        (progressRes.data ?? []).map((p) => [p.module_id, new Date(p.completed_at ?? p.created_at)])
    );
    if (!modules.every((m) => passedByModule.has(m.id))) {
        return NextResponse.json({ error: "Finish every module of this course to get its certificate." }, { status: 403 });
    }

    // Completion date = when the last module was passed
    const completedAt = new Date(
        Math.max(...modules.map((m) => passedByModule.get(m.id)!.getTime()))
    );

    const name =
        profileRes.data?.name?.trim() ||
        (user.user_metadata?.name as string | undefined)?.trim() ||
        user.email?.split("@")[0] ||
        "Learner";

    const download = new URL(req.url).searchParams.get("download") === "1";
    const fileName = `Buddys-Burrow-Certificate-${course.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}.png`;

    return renderCertificate({
        name,
        courseTitle: course.title,
        completedAt,
        headers: {
            // Personal and can change (name), so never cache it publicly
            "Cache-Control": "private, no-store",
            ...(download ? { "Content-Disposition": `attachment; filename="${fileName}"` } : {}),
        },
    });
}
