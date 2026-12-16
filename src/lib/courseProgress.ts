import { supabase } from "@/lib/supabaseClient";

export type CourseProgress = { started: boolean; completed: boolean };

/**
 * Works out a user's progress for each of the given courses from their
 * module results.
 *
 * - started:   the user has a result for at least one module of the course
 * - completed: every module that currently exists in the course is passed
 *              (results for deleted modules are ignored)
 */
export async function fetchCourseProgress(
    userId: string,
    courseIds: string[]
): Promise<Record<string, CourseProgress>> {
    if (!courseIds.length) return {};

    const [modulesRes, progressRes] = await Promise.all([
        supabase.from("modules").select("id, course_id").in("course_id", courseIds),
        supabase
            .from("user_module_progress")
            .select("course_id, module_id, passed")
            .eq("user_id", userId),
    ]);

    if (modulesRes.error) throw modulesRes.error;
    if (progressRes.error) throw progressRes.error;

    const modules = modulesRes.data ?? [];
    const progress = progressRes.data ?? [];

    const result: Record<string, CourseProgress> = {};

    for (const courseId of courseIds) {
        const courseModules = modules.filter((m) => m.course_id === courseId);
        const courseResults = progress.filter((p) => p.course_id === courseId);

        const passedIds = new Set(
            courseResults.filter((p) => p.passed === true).map((p) => p.module_id)
        );

        result[courseId] = {
            started: courseResults.length > 0,
            completed:
                courseModules.length > 0 &&
                courseModules.every((m) => passedIds.has(m.id)),
        };
    }

    return result;
}
