"use client";

import { useEffect, useState } from "react";
import CourseCard from "../components/CourseCard";
import ListPage, { CreateCard } from "../components/ListPage";
import { supabase } from "@/lib/supabaseClient";

type Course = {
    id: string;
    title: string;
    status: string;
    cover_url: string | null;
    modules: number;
};

export default function CoursesPage() {

    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const fetchCourses = async () => {

            // fetch courses
            const { data: courseData, error } = await supabase
                .from("courses")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Fetch courses error:", error);
                setError("Couldn't load courses. Please refresh the page.");
                setLoading(false);
                return;
            }

            // fetch modules counts
            const { data: modulesData } = await supabase
                .from("modules")
                .select("course_id");

            const moduleCountMap: Record<string, number> = {};

            modulesData?.forEach(m => {
                moduleCountMap[m.course_id] =
                    (moduleCountMap[m.course_id] || 0) + 1;
            });

            const formatted = courseData.map(c => ({
                id: c.id,
                title: c.title,
                status: c.status,
                cover_url: c.cover_image_url,
                modules: moduleCountMap[c.id] || 0,
            }));

            setCourses(formatted);
            setLoading(false);
        };

        fetchCourses();

    }, []);

    return (
        <ListPage
            title="All Courses"
            loading={loading}
            loadingText="Loading courses…"
            error={error}
            emptyText={courses.length === 0 && "No courses yet. Use “Create New Course” to add the first one."}
        >

                    {courses.map(course => (
                        <CourseCard
                            key={course.id}
                            course={{
                                id: course.id,
                                title: course.title,
                                modules: course.modules,
                                status: course.status,
                                image: course.cover_url ?? "/coursesimg.jpg" // same fallback as the public site
                            }}
                        />
                    ))}

                    <CreateCard href="/admin/courses/new" label="Create New Course" />

        </ListPage>
    );
}
