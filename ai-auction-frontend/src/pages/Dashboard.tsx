import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import {
  LayoutDashboard,
  Gavel,
  BookMarked,
  Trophy,
  Heart,
  Brain,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Search,
  TrendingUp,
  Car,
  IndianRupee,
  ArrowUpRight,
  BarChart2,
  Menu,
  RefreshCw,
  X,
  CheckCheck,
  ChevronDown,
  SlidersHorizontal,
  Filter,
  FileCheck,
  Loader2,
  ShieldCheck,
  Store,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import ThemeSwitcher from "../components/ThemeSwitcher";
import toast from "react-hot-toast";

/* ─────────────── Types ─────────────── */
interface Stats {
  totalBids: number;
  totalSpend: number;
  uniqueVehicles: number;
  totalAuctions: number;
  wonAuctions: number;
  activeBids: number;
  savedVehicles: number;
  aiAlerts: number;
}

interface BidEntry {
  _id: string;
  vehicleId: string;
  brand: string;
  model: string;
  year?: number | string;
  fuel?: string;
  amount: number;
  time: string;
  image?: string | null;
  status?: "leading" | "outbid" | "won" | "active";
}

interface ActivityEntry {
  id: string;
  type: "bid_placed" | "outbid" | "watchlist" | "won" | string;
  message: string;
  time: string;
  vehicleId?: string;
}

interface Vehicle {
  _id: string;
  brand: string;
  model: string;
  year?: number;
  fuel?: string;
  mileage?: number;
  images?: string[];
  marketPrice?: number;
}

type SortOption = "newest" | "oldest" | "highest" | "lowest";

const BACKEND_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  "http://localhost:5000";

const API = `${BACKEND_URL}/api`;

const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function relTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function useCountUp(target: number, duration = 800, enabled = true): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled || target <= 0) {
      setCount(target);
      return;
    }
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setCount(Math.floor(progress * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
      else setCount(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, enabled]);
  return count;
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`dash-skeleton ${className}`} />;
}

function AnimatedNumber({ value, enabled }: { value: number; enabled: boolean }) {
  const count = useCountUp(value, 800, enabled);
  return <span>{count.toLocaleString("en-IN")}</span>;
}

function Dashboard() {
  const { user, token, logout, isLoading: isAuthLoading } = useAuth();
  useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [bids, setBids] = useState<BidEntry[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [recommendations, setRecommendations] = useState<Vehicle[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [savedVehicles, setSavedVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifCount, setNotifCount] = useState(0);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const [sortOption, setSortOption] = useState<SortOption>("newest");
  const [sortDropOpen, setSortDropOpen] = useState(false);
  const [countersReady, setCountersReady] = useState(false);

  const myBidsRef = useRef<HTMLDivElement>(null);
  const wonRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      navigate("/login?redirect=/dashboard", { state: { from: "/dashboard" } });
    }
  }, [isAuthLoading, user, navigate]);

  const headers = useMemo(
    () => (token ? { Authorization: `Bearer ${token}` } : {}),
    [token]
  );

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        const [statsRes, bidsRes, actRes, recRes, vehiclesRes, savedRes] =
          await Promise.allSettled([
            axios.get(`${API}/user/stats`, { headers }),
            axios.get(`${API}/user/bids`, { headers }),
            axios.get(`${API}/user/activity`, { headers }),
            axios.get(`${API}/user/recommendations`, { headers }),
            axios.get(`${API}/vehicles?limit=6`),
            axios.get(`${API}/watchlist`, { headers }),
          ]);

        if (statsRes.status === "fulfilled") setStats(statsRes.value.data);

        let fetchedBids: BidEntry[] = [];
        if (bidsRes.status === "fulfilled") {
          fetchedBids = bidsRes.value.data.bids ?? [];
        } else {
          fetchedBids = JSON.parse(localStorage.getItem("bids") ?? "[]");
        }
        setBids(fetchedBids);

        if (actRes.status === "fulfilled") {
          const acts: ActivityEntry[] = actRes.value.data.activities ?? [];
          setActivities(acts);
          const fresh = acts.filter(
            (a) => Date.now() - new Date(a.time).getTime() < 86_400_000
          );
          setNotifCount(Math.min(fresh.length, 9));
        } else {
          const todayBids = fetchedBids.filter(
            (b) => Date.now() - new Date(b.time).getTime() < 86_400_000
          );
          setNotifCount(Math.min(todayBids.length, 9));
        }

        if (recRes.status === "fulfilled") {
          setRecommendations(recRes.value.data.recommendations ?? []);
        }
        if (vehiclesRes.status === "fulfilled") {
          setVehicles(vehiclesRes.value.data.vehicles?.slice(0, 6) ?? []);
        }
        if (savedRes.status === "fulfilled") {
          setSavedVehicles(savedRes.value.data.watchlist ?? []);
        }
      } catch {
        /* graceful fallback */
      } finally {
        setLoading(false);
        setRefreshing(false);
        setTimeout(() => setCountersReady(true), 250);
      }
    },
    [headers]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const id = setInterval(() => loadData(true), 30_000);
    return () => clearInterval(id);
  }, [loadData]);

  useEffect(() => {
    const hash = location.hash.replace("#", "");
    if (!hash) return;
    setActiveSection(hash);
    const refMap: Record<string, React.RefObject<HTMLDivElement>> = {
      mybids: myBidsRef,
      won: wonRef,
      saved: savedRef,
    };
    setTimeout(() => {
      refMap[hash]?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (hash === "alerts") setNotifPanelOpen(true);
    }, 150);
  }, [location.hash]);

  useEffect(() => {
    if (!sortDropOpen) return;
    const close = () => setSortDropOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [sortDropOpen]);

  const handleLogout = useCallback(() => {
    logout();
    toast.success("Signed out successfully.");
    navigate("/");
  }, [logout, navigate]);

  const handleMarkAllRead = useCallback(() => {
    setNotifCount(0);
    setNotifRead(true);
    toast.success("All notifications marked as read.");
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setNotifRead(false);
    await loadData(false);
    toast.success("Dashboard refreshed!");
  }, [loadData]);

  /* ── Admin Pending Documents ── */
  const [pendingDocs, setPendingDocs] = useState<any[]>([]);
  const [pendingDocsLoading, setPendingDocsLoading] = useState(false);

  const loadPendingDocs = useCallback(async () => {
    if (user?.role !== "admin" || !token) return;
    try {
      setPendingDocsLoading(true);
      const res = await axios.get(`${API}/documents/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingDocs(res.data.documents || []);
    } catch (e) {
      console.error("Error loading pending documents:", e);
    } finally {
      setPendingDocsLoading(false);
    }
  }, [user?.role, token]);

  useEffect(() => {
    loadPendingDocs();
  }, [loadPendingDocs]);

  const handleAdminReviewDoc = async (
    docId: string,
    status: "VERIFIED" | "REJECTED",
    reason?: string
  ) => {
    if (!token) return;
    try {
      await axios.put(
        `${API}/documents/${docId}/review`,
        {
          status,
          rejectionReason: reason || undefined,
          verificationNotes: "Reviewed from Admin Dashboard queue",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Document marked as ${status}`);
      loadPendingDocs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update document");
    }
  };

  /* ── Computed Values ── */
  const searchLower = useMemo(() => searchQuery.toLowerCase().trim(), [searchQuery]);

  const filteredBids = useMemo(
    () =>
      searchLower
        ? bids.filter(
            (b) =>
              b.brand.toLowerCase().includes(searchLower) ||
              b.model.toLowerCase().includes(searchLower)
          )
        : bids,
    [bids, searchLower]
  );

  const filteredVehicles = useMemo(
    () =>
      searchLower
        ? vehicles.filter(
            (v) =>
              v.brand.toLowerCase().includes(searchLower) ||
              v.model.toLowerCase().includes(searchLower)
          )
        : vehicles,
    [vehicles, searchLower]
  );

  const sortedBids = useMemo(
    () =>
      [...filteredBids].sort((a, b) => {
        switch (sortOption) {
          case "newest":
            return new Date(b.time).getTime() - new Date(a.time).getTime();
          case "oldest":
            return new Date(a.time).getTime() - new Date(b.time).getTime();
          case "highest":
            return Number(b.amount) - Number(a.amount);
          case "lowest":
            return Number(a.amount) - Number(b.amount);
          default:
            return 0;
        }
      }),
    [filteredBids, sortOption]
  );

  const wonBids = useMemo(() => bids.filter((b) => b.status === "won"), [bids]);

  const totalSpend = useMemo(
    () => stats?.totalSpend ?? bids.reduce((s, b) => s + Number(b.amount), 0),
    [stats, bids]
  );

  const winRate = useMemo(
    () =>
      stats?.wonAuctions && stats?.totalBids
        ? Math.round((stats.wonAuctions / stats.totalBids) * 100)
        : 0,
    [stats]
  );

  const { bidChartData, bidChartLabels } = useMemo(() => {
    const now = new Date();
    const data: number[] = [];
    const labs: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const t = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labs.push(t.toLocaleString("en-IN", { month: "short" }));
      data.push(
        bids.filter((b) => {
          const d = new Date(b.time);
          return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth();
        }).length
      );
    }
    return { bidChartData: data, bidChartLabels: labs };
  }, [bids]);

  const spendByMonth = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const t = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return (
        bids
          .filter((b) => {
            const d = new Date(b.time);
            return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth();
          })
          .reduce((sum, b) => sum + Number(b.amount), 0) / 100_000
      );
    });
  }, [bids]);

  if (isAuthLoading) {
    return (
      <div className="bg-obsidian flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-electric-indigo animate-spin" />
          <p className="text-sm font-semibold text-on-surface-variant">
            Loading your authorized workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const navGroups = [
    {
      heading: "Overview",
      items: [
        { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard", section: "overview", badge: null },
        { label: "Live Auctions", icon: Store, path: "/auctions", section: "auctions", badge: stats?.totalAuctions ?? vehicles.length },
      ],
    },
    {
      heading: "Activity",
      items: [
        { label: "My Active Bids", icon: BookMarked, path: "/dashboard#mybids", section: "mybids", badge: bids.length || null },
        { label: "Won Vehicles", icon: Trophy, path: "/dashboard#won", section: "won", badge: null },
        { label: "Saved Watchlist", icon: Heart, path: "/dashboard#saved", section: "saved", badge: null },
      ],
    },
    {
      heading: "AI Tools",
      items: [
        { label: "AI Valuation Studio", icon: Brain, path: "/add-vehicle", section: "ai", badge: null },
      ],
    },
  ];

  /* ─────────── Sidebar ─────────── */
  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <aside
      className={`flex flex-col bg-elevated-surface border-r border-outline-variant transition-all duration-250 z-40 shrink-0 ${
        mobile ? "fixed inset-y-0 left-0 w-[260px] shadow-2xl" : sidebarOpen ? "w-[250px]" : "w-20"
      }`}
    >
      <div className="p-4 flex flex-col gap-5 flex-1 overflow-y-auto">
        {/* Brand Logo */}
        <Link
          to="/"
          className={`flex items-center gap-3 px-2 pt-1 ${!sidebarOpen && !mobile ? "justify-center" : ""}`}
        >
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-electric-indigo to-violet flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(99,102,241,0.4)]">
            <Gavel className="w-4 h-4 text-on-primary" />
          </div>
          {(sidebarOpen || mobile) && (
            <div className="flex flex-col leading-none">
              <span className="text-sm font-bold text-on-surface tracking-tight">AI Auction Portal</span>
              <span className="text-[10px] font-semibold text-cyan tracking-widest uppercase mt-0.5">
                ASSET MARKETPLACE
              </span>
            </div>
          )}
        </Link>

        {/* Workspace Role Pill */}
        {(sidebarOpen || mobile) && (
          <div className="px-3 py-2 rounded-md bg-emerald/10 border border-emerald/30 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald shrink-0" />
            <span className="text-[11px] font-semibold text-emerald uppercase tracking-wider truncate">
              VERIFIED {user.role || "BUYER"} • ACTIVE
            </span>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex flex-col gap-5" aria-label="Workspace navigation">
          {navGroups.map((group) => (
            <div key={group.heading} className="flex flex-col gap-1">
              {(sidebarOpen || mobile) && (
                <span className="px-3 text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
                  {group.heading}
                </span>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.section;
                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (item.path.startsWith("/dashboard")) {
                        setActiveSection(item.section);
                      }
                      navigate(item.path);
                      if (mobile) setMobileSidebarOpen(false);
                    }}
                    title={!sidebarOpen && !mobile ? item.label : ""}
                    className={`relative w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-surface-container-high text-on-surface"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50"
                    } ${!sidebarOpen && !mobile ? "justify-center" : ""}`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-electric-indigo shadow-[0_0_10px_#6366F1]" />
                    )}
                    <span className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-electric-indigo" : ""}`} />
                      {(sidebarOpen || mobile) && <span>{item.label}</span>}
                    </span>
                    {(sidebarOpen || mobile) && item.badge !== null && Number(item.badge) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-electric-indigo/20 text-on-primary-container font-mono text-[10px] tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Pinned */}
      <div className="p-3 border-t border-outline-variant flex flex-col gap-1">
        {(sidebarOpen || mobile) && (
          <div className="px-1 pb-2">
            <ThemeSwitcher variant="dropdown" />
          </div>
        )}
        <button
          onClick={() => {
            setNotifPanelOpen(true);
            setActiveSection("alerts");
            if (mobile) setMobileSidebarOpen(false);
          }}
          className={`flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 ${
            !sidebarOpen && !mobile ? "justify-center" : ""
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 shrink-0" />
            {(sidebarOpen || mobile) && <span>Notifications</span>}
          </span>
          {(sidebarOpen || mobile) && notifCount > 0 && !notifRead && (
            <span className="px-2 py-0.5 rounded-full bg-obsidian border border-rose/40 text-rose font-mono text-[10px] tabular-nums">
              {notifCount > 9 ? "9+" : notifCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            navigate("/profile");
            if (mobile) setMobileSidebarOpen(false);
          }}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 ${
            !sidebarOpen && !mobile ? "justify-center" : ""
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          {(sidebarOpen || mobile) && <span>Account Settings</span>}
        </button>

        <button
          onClick={handleLogout}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold text-on-surface-variant hover:text-rose hover:bg-rose/10 ${
            !sidebarOpen && !mobile ? "justify-center" : ""
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(sidebarOpen || mobile) && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian text-on-surface">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <Sidebar mobile />
        </div>
      )}

      {/* Notifications Slide-Over Drawer */}
      {notifPanelOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setNotifPanelOpen(false)}
          />
          <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-elevated-surface border-l border-outline-variant flex flex-col shadow-2xl dash-slide-in-right">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-electric-indigo/15 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-electric-indigo" />
                </div>
                <div>
                  <h3 className="text-on-surface font-bold text-sm">Notifications</h3>
                  <p className="text-xs text-on-surface-variant">
                    {notifCount > 0 && !notifRead ? `${notifCount} unread` : "All caught up"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {notifCount > 0 && !notifRead && (
                  <button
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-electric-indigo/15 text-electric-indigo text-xs font-semibold"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Read all
                  </button>
                )}
                <button
                  onClick={() => setNotifPanelOpen(false)}
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-outline-variant">
              {(activities.length > 0
                ? activities
                : bids.map((b) => ({
                    id: b._id,
                    type: "bid_placed" as const,
                    message: `Bid placed on ${b.brand} ${b.model} — ₹${Number(b.amount).toLocaleString("en-IN")}`,
                    time: b.time,
                    vehicleId: b.vehicleId,
                  }))
              )
                .slice(0, 15)
                .map((a) => (
                  <div
                    key={a.id}
                    onClick={() => {
                      if (a.vehicleId) {
                        setNotifPanelOpen(false);
                        navigate(`/vehicle/${a.vehicleId}`);
                      }
                    }}
                    className="flex items-start gap-3 px-5 py-3.5 cursor-pointer hover:bg-surface-container-high/40 transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-cyan mt-1.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-on-surface leading-snug">{a.message}</p>
                      <p className="font-mono text-[10px] text-on-surface-variant mt-1">
                        {relTime(a.time)}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Utility Bar (64px) */}
        <header className="h-16 bg-elevated-surface/85 backdrop-blur-md border-b border-outline-variant px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-md bg-card-surface border border-outline-variant text-on-surface"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSidebarOpen((p) => !p)}
              aria-label="Toggle sidebar"
              className="hidden lg:flex w-8 h-8 items-center justify-center rounded-md bg-card-surface border border-outline-variant text-on-surface-variant hover:text-on-surface"
            >
              {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            <h1 className="text-base sm:text-lg font-bold text-on-surface truncate">
              Dashboard Overview
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:flex items-center w-64">
              <Search className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none" />
              <input
                type="search"
                placeholder="Search bids, VINs, vehicles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    navigate(`/auctions?q=${encodeURIComponent(searchQuery)}`);
                  }
                  if (e.key === "Escape") setSearchQuery("");
                }}
                className="w-full rounded-md bg-card-surface border border-outline text-on-surface placeholder-on-surface-variant pl-9 pr-3 py-1.5 text-sm focus:border-electric-indigo focus:outline-none"
              />
            </div>

            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan/15 border border-cyan/30 text-cyan font-mono text-xs">
              <span className={`w-2 h-2 rounded-full bg-cyan ${refreshing ? "animate-ping" : ""}`} />
              {refreshing ? "Syncing..." : "Live Feed Connected"}
            </span>

            <button
              onClick={handleManualRefresh}
              title="Refresh dashboard"
              disabled={loading}
              className="w-9 h-9 rounded-md bg-card-surface border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={() => {
                setNotifPanelOpen(true);
                setActiveSection("alerts");
              }}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-md bg-card-surface border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
            >
              <Bell className="w-4 h-4" />
              {notifCount > 0 && !notifRead && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose" />
              )}
            </button>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-2 border-l border-outline-variant"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-electric-indigo to-violet flex items-center justify-center text-on-primary text-xs font-bold border border-emerald">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-on-surface">
                {user.name}
              </span>
            </Link>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col gap-6">
          {/* Welcome Banner */}
          <section className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-wrap items-center justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-electric-indigo to-violet flex items-center justify-center text-lg font-extrabold text-on-primary ring-2 ring-emerald shrink-0">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
                  Welcome back, {user.name}
                </h2>
                <p className="text-sm text-on-surface-variant">
                  {user.role === "admin"
                    ? `${pendingDocs.length} compliance documents awaiting review in queue.`
                    : user.role === "bank" || user.role === "seller"
                    ? "Manage repossessed vehicle inventory, YOLOv8 scans, and reserve prices."
                    : `Tracking ${bids.length} active bids across verified institutional auctions.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {(user.role === "seller" || user.role === "bank") && (
                <Link
                  to="/add-vehicle"
                  className="px-4 py-2.5 rounded-md bg-surface-container-high border border-outline text-on-surface text-xs font-semibold hover:bg-surface-container-highest transition-colors flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan" />
                  Add Vehicle
                </Link>
              )}
              <Link
                to="/auctions"
                className="px-5 py-2.5 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary text-xs font-semibold hover:opacity-95 transition-opacity"
              >
                Explore New Listings
              </Link>
            </div>
          </section>

          {/* 4-Column KPI Stat Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
            ) : (
              <>
                <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface-variant">Active Bids</span>
                    <Gavel className="w-5 h-5 text-electric-indigo" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    <AnimatedNumber value={stats?.activeBids ?? bids.length} enabled={countersReady} />{" "}
                    Vehicles
                  </span>
                  <span className="text-[11px] font-semibold text-on-primary-container">
                    {stats?.totalBids ?? bids.length} total bids placed
                  </span>
                </article>

                <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface-variant">Total Bid Exposure</span>
                    <IndianRupee className="w-5 h-5 text-emerald" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {fmt(totalSpend)}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald">
                    Live Ledger Tracking
                  </span>
                </article>

                <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface-variant">Auctions Won</span>
                    <Trophy className="w-5 h-5 text-cyan" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    <AnimatedNumber value={stats?.wonAuctions ?? wonBids.length} enabled={countersReady} />{" "}
                    Vehicles
                  </span>
                  <span className="text-[11px] font-semibold text-emerald">
                    {winRate}% win conversion
                  </span>
                </article>

                <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface-variant">Saved Watchlist</span>
                    <Heart className="w-5 h-5 text-amber" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    <AnimatedNumber value={stats?.savedVehicles ?? savedVehicles.length} enabled={countersReady} />{" "}
                    Vehicles
                  </span>
                  <span className="text-[11px] font-semibold text-amber">
                    {stats?.totalAuctions ?? vehicles.length} live auctions open
                  </span>
                </article>
              </>
            )}
          </section>

          {/* Admin Document Verification Queue (Admin Only) */}
          {user?.role === "admin" && (
            <section className="rounded-2xl border border-outline-variant p-6 bg-card-surface space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-electric-indigo/15 text-electric-indigo flex items-center justify-center">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-on-surface font-bold text-lg flex items-center gap-2">
                      Admin Document Verification Queue
                      {pendingDocs.length > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber/15 text-amber border border-amber/30">
                          {pendingDocs.length} Pending
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      RC books, bank repossession notices, and Form 35 NOC approval stream.
                    </p>
                  </div>
                </div>
                <button
                  onClick={loadPendingDocs}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-elevated-surface border border-outline text-on-surface hover:bg-surface-container-high"
                >
                  Refresh Queue
                </button>
              </div>

              {pendingDocsLoading ? (
                <div className="py-6 flex items-center justify-center text-on-surface-variant gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" /> Fetching pending documents...
                </div>
              ) : pendingDocs.length === 0 ? (
                <div className="py-6 text-center text-on-surface-variant text-xs bg-elevated-surface rounded-lg border border-outline-variant">
                  All compliance documents are up to date.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingDocs.map((doc: any) => (
                    <div
                      key={doc._id}
                      className="p-4 rounded-lg bg-elevated-surface border border-outline-variant flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-on-surface uppercase">
                            {doc.documentType?.replace(/_/g, " ")}
                          </p>
                          {doc.trustScore > 0 && (
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald/15 text-emerald border border-emerald/30">
                              {doc.trustScore}% Match
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant mt-1">
                          {doc.vehicleId?.brand} {doc.vehicleId?.model} ({doc.vehicleId?.year || "N/A"})
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                        {doc.fileUrl ? (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-cyan font-semibold flex items-center gap-1"
                          >
                            Inspect <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-on-surface-variant">Attached</span>
                        )}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleAdminReviewDoc(doc._id, "VERIFIED")}
                            className="px-2.5 py-1 bg-emerald text-on-primary text-xs font-semibold rounded"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = window.prompt("Enter rejection reason:");
                              if (reason) handleAdminReviewDoc(doc._id, "REJECTED", reason);
                            }}
                            className="px-2.5 py-1 bg-rose text-on-primary text-xs font-semibold rounded"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Middle 2-Column Bento Split (8 cols / 4 cols) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch" id="mybids" ref={myBidsRef}>
            {/* Left: Live Active Bids Tracker */}
            <article className="lg:col-span-8 rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-bold text-on-surface">
                    {bids.length > 0 ? "Live Active Bids Tracker" : "Live Car Auctions"}
                  </h3>
                  <span className="font-mono text-xs text-cyan">Real-Time Sync</span>
                </div>
                <div className="flex items-center gap-2">
                  {bids.length > 0 && (
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSortDropOpen((p) => !p);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-elevated-surface border border-outline text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span className="capitalize">{sortOption}</span>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {sortDropOpen && (
                        <div
                          className="absolute right-0 top-[calc(100%+4px)] z-30 w-40 rounded-lg bg-card-surface border border-outline shadow-2xl py-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(["newest", "oldest", "highest", "lowest"] as SortOption[]).map((o) => (
                            <button
                              key={o}
                              onClick={() => {
                                setSortOption(o);
                                setSortDropOpen(false);
                              }}
                              className={`w-full text-left px-3 py-2 text-xs font-medium hover:bg-surface-container-high ${
                                sortOption === o ? "text-electric-indigo" : "text-on-surface"
                              }`}
                            >
                              {
                                {
                                  newest: "Newest first",
                                  oldest: "Oldest first",
                                  highest: "Highest bid",
                                  lowest: "Lowest bid",
                                }[o]
                              }
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <Link
                    to="/auctions"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-electric-indigo hover:underline"
                  >
                    View All <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {searchQuery && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-electric-indigo/10 border border-electric-indigo/30 text-xs text-on-primary-container">
                  <Filter className="w-3.5 h-3.5" />
                  Filtering by <strong>"{searchQuery}"</strong>
                  <button onClick={() => setSearchQuery("")} className="ml-auto">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14" />
                  ))}
                </div>
              ) : sortedBids.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant text-xs font-semibold text-on-surface-variant">
                        <th className="pb-3">Vehicle</th>
                        <th className="pb-3">Placed</th>
                        <th className="pb-3">Your Bid</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {sortedBids.slice(0, 6).map((bid) => {
                        const statusPill =
                          bid.status === "outbid"
                            ? "bg-obsidian text-rose border-rose/40"
                            : bid.status === "won"
                            ? "bg-amber/15 text-amber border-amber/30"
                            : "bg-emerald/15 text-emerald border-emerald/30";
                        return (
                          <tr key={bid._id}>
                            <td className="py-3.5 pr-3">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-8 rounded bg-elevated-surface overflow-hidden shrink-0 flex items-center justify-center">
                                  {bid.image ? (
                                    <img
                                      src={bid.image}
                                      alt={`${bid.brand} ${bid.model}`}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Car className="w-4 h-4 text-on-surface-variant" />
                                  )}
                                </div>
                                <span className="text-sm font-semibold text-on-surface">
                                  {bid.year || ""} {bid.brand} {bid.model}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 font-mono text-xs text-on-surface-variant tabular-nums">
                              {relTime(bid.time)}
                            </td>
                            <td className="py-3.5 font-mono text-sm font-bold text-on-surface tabular-nums">
                              {fmt(Number(bid.amount))}
                            </td>
                            <td className="py-3.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold uppercase ${statusPill}`}
                              >
                                {bid.status || "LEADING"}
                              </span>
                            </td>
                            <td className="py-3.5 text-right">
                              <Link
                                to={`/vehicle/${bid.vehicleId}`}
                                className="inline-block px-3 py-1.5 rounded-md bg-surface-container-high border border-outline text-on-surface text-xs font-semibold hover:bg-surface-container-highest"
                              >
                                Raise Bid
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : filteredVehicles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredVehicles.slice(0, 4).map((v) => (
                    <Link
                      key={v._id}
                      to={`/vehicle/${v._id}`}
                      className="rounded-lg bg-elevated-surface border border-outline-variant p-3 flex items-center justify-between gap-3 hover:border-electric-indigo/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-11 rounded bg-card-surface overflow-hidden shrink-0 flex items-center justify-center">
                          {v.images?.[0] ? (
                            <img src={v.images[0]} alt={v.model} className="w-full h-full object-cover" />
                          ) : (
                            <Car className="w-5 h-5 text-on-surface-variant" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-on-surface truncate">
                            {v.brand} {v.model}
                          </p>
                          <p className="font-mono text-xs text-emerald tabular-nums">
                            {v.marketPrice ? fmt(v.marketPrice) : "Live Lot"}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-primary text-on-primary text-xs font-semibold shrink-0">
                        Bid Now
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-on-surface-variant">
                  No active bids yet.{" "}
                  <Link to="/auctions" className="text-electric-indigo font-semibold underline">
                    Browse Live Auctions
                  </Link>
                </div>
              )}
            </article>

            {/* Right: Real-Time Activity & Alerts Feed */}
            <article className="lg:col-span-4 rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-4">
              <h3 className="text-lg font-bold text-on-surface">Real-Time Activity &amp; Alerts</h3>
              <div className="flex flex-col gap-4">
                {loading ? (
                  [1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)
                ) : activities.length > 0 ? (
                  activities.slice(0, 6).map((a) => (
                    <div
                      key={a.id}
                      onClick={() => a.vehicleId && navigate(`/vehicle/${a.vehicleId}`)}
                      className="flex gap-3 cursor-pointer hover:opacity-85"
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                          a.type === "outbid"
                            ? "bg-rose"
                            : a.type === "won"
                            ? "bg-emerald"
                            : "bg-cyan"
                        }`}
                      />
                      <div>
                        <p className="text-xs font-medium text-on-surface leading-snug">{a.message}</p>
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          {relTime(a.time)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : bids.length > 0 ? (
                  bids.slice(0, 5).map((b) => (
                    <div
                      key={b._id}
                      onClick={() => navigate(`/vehicle/${b.vehicleId}`)}
                      className="flex gap-3 cursor-pointer"
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald mt-2 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-on-surface">
                          Bid placed on <strong>{b.brand} {b.model}</strong> ({fmt(Number(b.amount))})
                        </p>
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          {relTime(b.time)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-on-surface-variant py-6 text-center">
                    No recent activity yet. Start bidding to track live alerts.
                  </p>
                )}
              </div>
            </article>
          </section>

          {/* Bottom 2-Column Split: AI Recommendations + Savings Analytics */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-on-surface">AI-Recommended Deals For You</h3>
                <Link to="/auctions" className="text-xs font-semibold text-electric-indigo">
                  See All
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {(recommendations.length > 0 ? recommendations : vehicles).slice(0, 3).map((v) => (
                  <Link
                    key={v._id}
                    to={`/vehicle/${v._id}`}
                    className="rounded-lg bg-elevated-surface border border-outline-variant p-3 flex items-center justify-between gap-4 hover:border-electric-indigo/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-20 h-12 rounded bg-card-surface overflow-hidden shrink-0 flex items-center justify-center">
                        {v.images?.[0] ? (
                          <img src={v.images[0]} alt={v.model} className="w-full h-full object-cover" />
                        ) : (
                          <Car className="w-5 h-5 text-on-surface-variant" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-on-surface block truncate">
                          {v.year || ""} {v.brand} {v.model}
                        </span>
                        <span className="font-mono text-xs text-emerald tabular-nums">
                          {v.marketPrice ? fmt(v.marketPrice) : "AI Priced"} •{" "}
                          {v.mileage ? `${v.mileage.toLocaleString("en-IN")} km` : v.fuel || "Inspected"}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-electric-indigo/20 text-on-primary-container border border-electric-indigo/40 font-mono text-[11px] shrink-0">
                      AI Match
                    </span>
                  </Link>
                ))}
              </div>
            </article>

            {/* Analytics & Sparkline Card */}
            <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-on-surface">Bidding &amp; Savings Analytics</h3>
                  <p className="text-xs text-on-surface-variant">
                    6-Month Activity &amp; Total Bid Volume
                  </p>
                </div>
                <span className="font-mono text-xl font-bold text-emerald tabular-nums">
                  {fmt(totalSpend)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <AnimatedBarChart data={bidChartData} labels={bidChartLabels} enabled={!loading} />
                <SpendingSparkLine spend={totalSpend} monthlySpend={spendByMonth} enabled={!loading} />
              </div>
            </article>
          </section>

          {/* Won Vehicles & Saved Watchlist */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article id="won" ref={wonRef} className="rounded-2xl bg-card-surface border border-outline-variant p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber" /> Won Vehicles ({stats?.wonAuctions ?? wonBids.length})
                </h3>
                <Link to="/auctions" className="text-xs font-semibold text-electric-indigo">
                  Browse More
                </Link>
              </div>
              {wonBids.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {wonBids.map((b) => (
                    <Link
                      key={b._id}
                      to={`/vehicle/${b.vehicleId}`}
                      className="p-3 rounded-lg bg-elevated-surface border border-amber/30 flex items-center justify-between"
                    >
                      <span className="text-xs font-bold text-on-surface">{b.brand} {b.model}</span>
                      <span className="font-mono text-xs text-amber">{fmt(Number(b.amount))}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant py-4 text-center">
                  No wins yet. Place competitive bids to win your first vehicle.
                </p>
              )}
            </article>

            <article id="saved" ref={savedRef} className="rounded-2xl bg-card-surface border border-outline-variant p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose" /> Saved Watchlist ({savedVehicles.length})
                </h3>
                <Link to="/auctions" className="text-xs font-semibold text-electric-indigo">
                  Explore
                </Link>
              </div>
              {savedVehicles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedVehicles.map((v) => (
                    <Link
                      key={v._id}
                      to={`/vehicle/${v._id}`}
                      className="p-3 rounded-lg bg-elevated-surface border border-outline-variant flex items-center justify-between"
                    >
                      <span className="text-xs font-bold text-on-surface">{v.brand} {v.model}</span>
                      <span className="font-mono text-xs text-cyan">{v.marketPrice ? fmt(v.marketPrice) : "Saved"}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant py-4 text-center">
                  Save vehicles you're watching to track them here.
                </p>
              )}
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}

function AnimatedBarChart({
  data,
  labels,
  enabled,
}: {
  data: number[];
  labels: string[];
  enabled: boolean;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(t);
  }, [enabled]);

  const max = Math.max(...data, 1);
  return (
    <div className="rounded-lg bg-elevated-surface border border-outline-variant p-3">
      <div className="flex items-center justify-between mb-2 text-[11px] font-semibold text-on-surface-variant">
        <span>Bidding Activity</span>
        <BarChart2 className="w-3.5 h-3.5 text-electric-indigo" />
      </div>
      <div className="flex items-end gap-1.5 h-16">
        {data.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex items-end h-12">
              <div
                className="w-full bg-gradient-to-t from-primary to-electric-indigo rounded-t transition-all duration-700"
                style={{
                  height: ready ? `${Math.max((v / max) * 100, v > 0 ? 12 : 4)}%` : "4%",
                }}
                title={`${labels[i]}: ${v} bids`}
              />
            </div>
            <span className="font-mono text-[9px] text-on-surface-variant">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SpendingSparkLine({
  spend,
  monthlySpend,
  enabled,
}: {
  spend: number;
  monthlySpend: number[];
  enabled: boolean;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, [enabled]);

  const inLakhs = spend / 100_000;
  const maxSpend = Math.max(...monthlySpend, 0.01);
  const pts = monthlySpend.map((v, i) => ({
    x: (i / Math.max(monthlySpend.length - 1, 1)) * 100,
    y: 40 - (v / maxSpend) * 34,
  }));
  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");

  return (
    <div className="rounded-lg bg-elevated-surface border border-outline-variant p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-semibold text-on-surface-variant">Spend Trend</span>
        <span className="font-mono text-xs font-bold text-emerald flex items-center gap-0.5 tabular-nums">
          <TrendingUp className="w-3 h-3" /> ₹{ready ? inLakhs.toFixed(1) : "0.0"}L
        </span>
      </div>
      <svg viewBox="0 0 100 44" className="w-full h-16 overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sparkFillDash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>
        {monthlySpend.some((v) => v > 0) ? (
          <>
            <path d={`${pathD} L 100 44 L 0 44 Z`} fill="url(#sparkFillDash)" />
            <path d={pathD} fill="none" stroke="#10B981" strokeWidth="2" />
          </>
        ) : (
          <>
            <path
              d="M0 36 C 20 34, 40 26, 60 28 C 80 30, 90 18, 100 14 L 100 44 L 0 44 Z"
              fill="url(#sparkFillDash)"
            />
            <path
              d="M0 36 C 20 34, 40 26, 60 28 C 80 30, 90 18, 100 14"
              fill="none"
              stroke="#10B981"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
    </div>
  );
}

export default Dashboard;
