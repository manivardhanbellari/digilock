import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import VoiceAssistant from "./VoiceAssistant";

export default function Layout() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Topbar />
          <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {!user.emailVerified && (
              <p className="mb-6 rounded-2xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-100">Please verify your email to use family, requests and emergency access. <Link to="/settings" className="font-semibold underline">Send the email again</Link></p>
            )}
            <Outlet />
          </main>
        </div>
      </div>
      <VoiceAssistant />
    </div>
  );
}
