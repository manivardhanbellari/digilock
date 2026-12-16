import { MailWarning, X } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { toast } from "../lib/dialogs";
import { api } from "../services/api";
import Sidebar, { SidebarContent } from "./Sidebar";
import Topbar from "./Topbar";
import { Button, Spinner } from "./ui";
import VoiceAssistant from "./VoiceAssistant";
import Aurora from "./motion/Aurora";

export function PageFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner size={28} />
    </div>
  );
}

function VerifyEmailBanner() {
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    try {
      await api.post("/auth/resend-verification");
      toast("Verification email sent. Check your inbox.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
      <MailWarning size={20} className="shrink-0" />
      <p className="flex-1 text-sm">
        <span className="font-semibold">Verify your email</span> to use family sharing, document requests and emergency access.
      </p>
      <Button size="sm" tone="outline" loading={busy} onClick={resend}>Resend email</Button>
    </div>
  );
}

// These pages explain the verification step themselves, in context
const OWN_VERIFY_NOTICE = ["/consents", "/family", "/emergency"];

export default function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: reminderData } = useLoad("/reminders");
  const pendingCount = reminderData?.reminders.filter((item) => item.status === "Overdue" || item.status === "Urgent").length || 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex">
        <Sidebar />
        <div className="relative isolate min-w-0 flex-1">
          {/* A faint, slowly moving wash of colour behind the top of the page */}
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true">
            <Aurora variant="subtle" />
          </div>
          <Topbar onOpenMenu={() => setMenuOpen(true)} pendingCount={pendingCount} />
          <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 pb-28 lg:pb-28">
            {!user.emailVerified && !OWN_VERIFY_NOTICE.includes(pathname) && <VerifyEmailBanner />}
            <Suspense fallback={<PageFallback />}>
              <div key={pathname} className="animate-page-in">
                <Outlet />
              </div>
            </Suspense>
          </main>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm animate-fade-in" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-white px-4 py-6 shadow-2xl animate-drawer-in dark:bg-slate-950">
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="absolute right-3 top-6 grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X size={18} />
            </button>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <VoiceAssistant />
    </div>
  );
}
