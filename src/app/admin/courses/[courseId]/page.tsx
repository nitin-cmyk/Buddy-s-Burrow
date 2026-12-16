"use client";

import CourseEditor from "../../components/CourseAddEdit";

// The editor loads the course and its modules itself (from the URL's courseId)
export default function EditCoursePage() {
  return <CourseEditor mode="edit" />;
}
