import AdminSidebar from "./components/AdminSidebar";
import AdminNavbar from "./components/AdminNavbar";
import { FeedbackHost } from "./components/feedback";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FEFFFD]">

      <AdminSidebar />

      <main className="lg:ml-64">

        <AdminNavbar />

        <div className="p-4 sm:p-6 lg:p-10">
          {children}
        </div>

      </main>

      {/* Toast messages + confirm boxes for all admin pages */}
      <FeedbackHost />
    </div>
  );
}
