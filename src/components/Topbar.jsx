import { Bell, LogOut, Menu, Settings, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { toast } from "../lib/dialogs";
import ElderModeToggle from "./ElderModeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
import SearchBox from "./SearchBox";
import { Logo } from "./Sidebar";
import ThemeToggle from "./ThemeToggle";

export const controlClass =
  "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white";

export default function Topbar({ onOpenMenu, pendingCount = 0 }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!showUserMenu) return undefined;
    const handleClickOutside = (event) => menuRef.current && !menuRef.current.contains(event.target) && setShowUserMenu(false);
    const handleEscape = (event) => event.key === "Escape" && setShowUserMenu(false);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showUserMenu]);

  const handleLogout = async () => {
    setShowUserMenu(false);
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      toast(`You are still logged in. ${error.message}`, "error");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/70 px-4 py-3 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/70 sm:px-6">
      <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:gap-3">
        <button type="button" onClick={onOpenMenu} className={`${controlClass} lg:hidden`} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <div className="lg:hidden"><Logo compact /></div>
        <SearchBox placeholder={t("searchPlaceholder")} />
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <LanguageSwitcher />
            <ElderModeToggle />
          </div>
          <ThemeToggle />
          <Link to="/reminders" className={`${controlClass} relative`} aria-label={t("notifications")}>
            <Bell size={18} />
            {pendingCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
                {pendingCount > 9 ? "9+" : pendingCount}
              </span>
            )}
          </Link>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:-translate-y-px hover:shadow-lg"
              title={user?.name || "User"}
              aria-label={t("openUserMenu")}
              aria-expanded={showUserMenu}
              aria-haspopup="menu"
            >
              {user?.name ? user.name.trim()[0].toUpperCase() : <UserRound size={18} />}
            </button>
            {showUserMenu && (
              <div className="animate-toast-in absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900" role="menu">
                <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t("loggedInAs")}</p>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.name || "User"}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                </div>
                <div className="space-y-2 border-b border-slate-200 p-3 sm:hidden dark:border-slate-700">
                  <LanguageSwitcher />
                  <ElderModeToggle />
                </div>
                <div className="p-1.5">
                  <Link to="/settings" onClick={() => setShowUserMenu(false)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800" role="menuitem">
                    <Settings size={16} /> {t("settings")}
                  </Link>
                  <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50" role="menuitem">
                    <LogOut size={16} /> {t("logout")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
