import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Truck,
  Users,
  ClipboardList,
  Shield,
  Menu,
  X,
  ChevronLeft,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Settings,
  StickyNote,
  BarChart3,
  MapPinned,
  Contact,
  UserRound,
  CalendarCheck,
  Receipt,
  Ship,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OutHireTableModal } from "@/components/OutHireTableModal";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { brand } from "@/lib/brand";
import { getAuthUser, userInitials } from "@/lib/auth";
import { can, P } from "@/lib/permissions";
import { useOtPendingCount } from "@/hooks/useOtPendingCount";

const API_URL = import.meta.env.VITE_API_URL;
const SIDEBAR_STORAGE_KEY = "rg-sidebar-open";
const DESKTOP_QUERY = "(min-width: 1024px)";

function isDesktopWidth() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function readSidebarOpen() {
  try {
    const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
    /* ignore */
  }
  return isDesktopWidth();
}

const allMenuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/", permission: null },
  { id: "users", label: "Users", icon: Users, path: "/users", permission: [P.USERS_VIEW, P.USERS_ADD, P.USERS_EDIT] },
  { id: "roles", label: "Roles", icon: Shield, path: "/roles", permission: [P.ROLES_VIEW, P.ROLES_ADD, P.ROLES_EDIT] },
  {
    id: "lorry-owners",
    label: "Lorry Owners",
    icon: Truck,
    path: "/lorry-owners",
    permission: [P.LORRIES_VIEW, P.LORRIES_ADD, P.LORRIES_EDIT],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    path: "/settings",
    permission: [P.DESTINATIONS_VIEW, P.DESTINATIONS_ADD, P.DESTINATIONS_EDIT],
  },
  {
    id: "out-hires",
    label: "Out Hires",
    icon: MapPinned,
    path: "/out-hires",
    permission: [P.DESTINATIONS_VIEW, P.DESTINATIONS_ADD, P.DESTINATIONS_EDIT],
  },
  {
    id: "buyers",
    label: "Buyers",
    icon: Contact,
    path: "/buyers",
    permission: [P.BUYERS_VIEW, P.BUYERS_ADD, P.BUYERS_EDIT],
  },
  {
    id: "shipping-lines",
    label: "Shipping Lines",
    icon: Ship,
    path: "/shipping-lines",
    permission: [P.ASSIGNMENTS_VIEW, P.ASSIGNMENTS_ADD, P.ASSIGNMENTS_EDIT],
  },
  {
    id: "staff-members",
    label: "Staff",
    icon: UserRound,
    path: "/staff-members",
    permission: [
      P.STAFF_MEMBERS_VIEW,
      P.STAFF_MEMBERS_ADD,
      P.STAFF_MEMBERS_EDIT,
    ],
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: CalendarCheck,
    path: "/attendance",
    permission: [P.ATTENDANCE_VIEW, P.ATTENDANCE_MARK],
  },
  {
    id: "assignments",
    label: "Assignments",
    icon: ClipboardList,
    path: "/assignments",
    permission: [P.ASSIGNMENTS_VIEW, P.ASSIGNMENTS_ADD, P.ASSIGNMENTS_EDIT],
  },
  {
    id: "ot-paid",
    label: "OT Paid",
    icon: Receipt,
    path: "/ot-paid",
    permission: [P.OT_RECEIPTS_VIEW, P.OT_RECEIPTS_ADD, P.OT_RECEIPTS_EDIT],
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    path: "/reports",
    permission: [
      P.ASSIGNMENTS_VIEW,
      P.ASSIGNMENTS_ADD,
      P.ASSIGNMENTS_EDIT,
      P.LORRIES_VIEW,
      P.LORRIES_ADD,
      P.LORRIES_EDIT,
    ],
  },
  {
    id: "logs",
    label: "Logs",
    icon: ScrollText,
    path: "/logs",
    permission: [P.LOGS_VIEW],
  },
  {
    id: "note",
    label: "Note",
    icon: StickyNote,
    path: "/note",
    permission: null,
  },
];

export const Layout = () => {
  const user = getAuthUser();
  const menuItems = useMemo(
    () =>
      allMenuItems.filter(
        (item) =>
          !item.permission || item.permission.some((id) => can(id, user))
      ),
    [user]
  );
  const otPendingCount = useOtPendingCount(
    menuItems.some((item) => item.id === "ot-paid")
  );
  const [sidebarOpen, setSidebarOpen] = useState(readSidebarOpen);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarOpen));
    } catch {
      /* ignore */
    }
  }, [sidebarOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error(error);
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      navigate("/login", { replace: true });
    }
  };

  const currentItem = useMemo(() => {
    if (location.pathname.startsWith("/assignment/")) {
      return { label: "Assignment Details" };
    }
    if (location.pathname === "/assignments/containers") {
      return { label: "Containers" };
    }
    if (location.pathname === "/assignments/fcl-extended") {
      return { label: "FCL Extended" };
    }
    if (location.pathname === "/assignments/documents") {
      return { label: "Documents" };
    }
    if (location.pathname === "/ot-paid/paid") {
      return { label: "OT Paid · Paid" };
    }
    if (location.pathname.startsWith("/ot-paid")) {
      return { label: "OT Paid · Pending" };
    }
    if (location.pathname === "/reports/lorry-owners") {
      return { label: "Reports · Lorry Owners" };
    }
    if (location.pathname === "/reports/lorries") {
      return { label: "Reports · Lorries" };
    }
    if (location.pathname.startsWith("/reports")) {
      return { label: "Reports" };
    }
    return (
      menuItems.find((item) =>
        item.path === "/"
          ? location.pathname === "/"
          : location.pathname.startsWith(item.path)
      ) ?? menuItems[0]
    );
  }, [location.pathname, menuItems]);

  return (
    <div className="min-h-screen bg-background print:min-h-0 print:h-auto">
      <div
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden print:hidden",
          sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setSidebarOpen(false)}
      />

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 print:hidden",
          "transition-[width,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] will-change-[width,transform]",
          sidebarOpen
            ? "w-[208px] translate-x-0"
            : "w-[208px] -translate-x-full lg:w-[60px] lg:translate-x-0"
        )}
      >
        <aside className="relative h-full w-full overflow-hidden bg-sidebar text-sidebar-foreground">
          <div className="pointer-events-none absolute -right-16 top-24 h-56 w-56 rounded-full bg-sidebar-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 bottom-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />

          <div className="relative flex h-full w-[208px] min-w-[208px] flex-col">
            <div className="relative border-b border-sidebar-border px-2.5 py-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={brand.logo}
                  alt={brand.name}
                  title={brand.name}
                  className="h-8 w-8 shrink-0 rounded-md bg-white object-cover ring-1 ring-sidebar-foreground/40"
                />
                <div
                  className={cn(
                    "min-w-0 flex-1 overflow-hidden transition-opacity duration-200",
                    sidebarOpen ? "opacity-100 delay-100" : "opacity-0 duration-150"
                  )}
                >
                  <h1 className="text-[13px] font-bold leading-tight tracking-tight text-sidebar-foreground">
                    {brand.name}
                  </h1>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/80">
                    {brand.tagline}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="h-7 w-7 shrink-0 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground lg:hidden"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <nav className="relative flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
              <p
                className={cn(
                  "mb-2 overflow-hidden px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/75 transition-opacity duration-200",
                  sidebarOpen ? "opacity-100 delay-100" : "opacity-0 duration-150"
                )}
              >
                Operations
              </p>
              {menuItems.map((item) => {
                const Icon = item.icon;
                const badgeCount =
                  item.id === "ot-paid" ? otPendingCount : 0;
                const badgeText = badgeCount > 99 ? "99+" : String(badgeCount);
                return (
                  <NavLink
                    to={item.path}
                    key={item.id}
                    end={item.path === "/"}
                    title={
                      badgeCount
                        ? `${item.label} (${badgeCount} pending)`
                        : item.label
                    }
                    onClick={() => {
                      if (!isDesktopWidth()) setSidebarOpen(false);
                    }}
                    className={({ isActive }) =>
                      cn(
                        "group relative flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors duration-200",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-inner"
                          : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-sidebar-primary" />
                        )}
                        <span
                          className={cn(
                            "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors",
                            isActive
                              ? "bg-sidebar-primary text-sidebar-primary-foreground"
                              : "bg-sidebar-foreground/10 text-sidebar-foreground group-hover:bg-sidebar-foreground/15"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {badgeCount && !sidebarOpen ? (
                            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-none text-white">
                              {badgeText}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "truncate whitespace-nowrap transition-opacity duration-200",
                            sidebarOpen ? "opacity-100 delay-100" : "opacity-0 duration-150"
                          )}
                        >
                          {item.label}
                        </span>
                        {badgeCount && sidebarOpen ? (
                          <span
                            className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-bold leading-none text-white"
                            aria-label={`${badgeCount} pending`}
                          >
                            {badgeText}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="relative border-t border-sidebar-border p-2">
              <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-1.5 py-1.5">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-[10px] font-bold text-sidebar-primary-foreground"
                  title={user?.fullName || "Administrator"}
                >
                  {userInitials(user?.fullName || "AD")}
                </div>
                <div
                  className={cn(
                    "min-w-0 flex-1 overflow-hidden whitespace-nowrap transition-opacity duration-200",
                    sidebarOpen ? "opacity-100 delay-100" : "opacity-0 duration-150"
                  )}
                >
                  <p className="truncate text-xs font-semibold text-sidebar-foreground">
                    {user?.fullName || "Administrator"}
                  </p>
                  <p className="truncate text-[11px] text-sidebar-foreground/75">
                    {user?.roleName || brand.name}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className={cn(
                    "h-7 w-7 shrink-0 text-sidebar-foreground/80 hover:bg-destructive/15 hover:text-destructive transition-opacity duration-200",
                    sidebarOpen ? "opacity-100 delay-100" : "opacity-0 duration-150"
                  )}
                  aria-label="Logout"
                  tabIndex={sidebarOpen ? 0 : -1}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </aside>

        <button
          type="button"
          onClick={() => setSidebarOpen((open) => !open)}
          className="absolute top-[22px] -right-2.5 z-[60] hidden h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-md transition duration-300 hover:scale-105 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex"
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          <ChevronLeft
            className={cn(
              "h-3 w-3 transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
              !sidebarOpen && "rotate-180"
            )}
          />
        </button>
      </div>

      <div
        className={cn(
          "flex min-h-screen flex-col print:block print:min-h-0 print:h-auto print:pl-0",
          "transition-[padding] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
          sidebarOpen ? "lg:pl-[208px]" : "lg:pl-[60px]"
        )}
      >
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 text-foreground backdrop-blur-xl print:hidden">
          <div className="flex h-12 items-center justify-between gap-2.5 px-3 lg:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen((open) => !open)}
                className="shrink-0 text-foreground lg:hidden"
                aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              >
                {sidebarOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </Button>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {brand.name}
                </p>
                <h2 className="truncate text-sm font-semibold leading-tight tracking-tight text-foreground">
                  {currentItem.label}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {can(P.DESTINATIONS_VIEW) ||
              can(P.DESTINATIONS_ADD) ||
              can(P.DESTINATIONS_EDIT) ||
              can(P.ASSIGNMENTS_VIEW) ||
              can(P.ASSIGNMENTS_ADD) ||
              can(P.ASSIGNMENTS_EDIT) ? (
                <OutHireTableModal />
              ) : null}
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-8 gap-1.5 rounded-full px-1.5"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                      {userInitials(user?.fullName || "AD")}
                    </span>
                    <span className="hidden pr-1 text-xs font-medium sm:inline">
                      {user?.fullName?.split(" ")[0] || "Admin"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-xs font-medium">
                      {user?.fullName || "Administrator"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {user?.roleName || user?.email || brand.name}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-3.5 w-3.5" />
                    {loggingOut ? "Signing out..." : "Logout"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 lg:p-3.5 print:block print:h-auto print:p-0">
          <div className="w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
