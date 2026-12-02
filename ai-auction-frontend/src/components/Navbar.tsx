import {
  Search,
  User,
  Menu,
  X,
  Gavel,
  LogIn,
  LogOut,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import { NavLink, useNavigate, useSearchParams, Link } from "react-router-dom";
import { useState, useEffect, useRef, FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import ThemeSwitcher from "./ThemeSwitcher";
import toast from "react-hot-toast";

function Navbar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { user, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/auctions?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileMenuOpen(false);
    } else {
      navigate("/auctions");
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("You've been signed out.");
    navigate("/");
    setIsMobileMenuOpen(false);
  };

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Live Auctions", path: "/auctions" },
    { name: "My Bids", path: "/my-bids" },
    { name: "AI Valuation", path: "/add-vehicle" },
  ];

  return (
    <header className="sticky top-0 z-40 h-[68px] bg-elevated-surface/85 backdrop-blur-md border-b border-outline-variant transition-colors duration-state-change">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-full flex items-center justify-between gap-4 lg:gap-6">
        {/* Brand Mark */}
        <div
          onClick={() => navigate("/")}
          className="flex items-center gap-3 cursor-pointer shrink-0 group"
        >
          <div className="w-9 h-9 rounded-md bg-gradient-to-br from-electric-indigo to-violet flex items-center justify-center shadow-[0_0_16px_rgba(99,102,241,0.45)] group-hover:scale-105 transition-transform duration-state-change">
            <Gavel className="text-on-primary w-5 h-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-title text-base font-semibold text-on-surface tracking-tight">
              AI Auction Portal
            </span>
            <span className="font-label text-[10px] font-semibold text-cyan tracking-widest uppercase mt-0.5">
              ASSET MARKETPLACE
            </span>
          </div>
        </div>

        {/* Center Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === "/"}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-md text-sm font-semibold transition-colors duration-state-change ${
                  isActive
                    ? "bg-surface-container-high text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50"
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>

        {/* Global Command Search + Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <form onSubmit={handleSearch} className="relative flex items-center w-64">
            <Search className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search make, model, or VIN... ⌘K"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md bg-card-surface border border-outline text-on-surface placeholder-on-surface-variant pl-9 pr-3 py-1.5 text-sm focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none transition-colors"
            />
          </form>

          <ThemeSwitcher variant="icon" />

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-ai-assistant"))}
            title="Open Role-Based AI Copilot"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-electric-indigo/15 border border-electric-indigo/40 text-on-primary-container hover:bg-electric-indigo/25 transition-colors duration-state-change text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan" />
            <span>AI Copilot</span>
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold border transition-colors duration-state-change ${
                    isActive
                      ? "bg-gradient-to-r from-primary to-secondary text-on-primary border-transparent"
                      : "bg-card-surface border-outline text-on-surface hover:bg-surface-container-high"
                  }`
                }
              >
                <LayoutDashboard className="w-4 h-4 text-electric-indigo" />
                <span className="max-w-[84px] truncate">{user.name.split(" ")[0]}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                    user.role === "admin"
                      ? "bg-rose/15 text-rose border border-rose/30"
                      : user.role === "bank"
                      ? "bg-amber/15 text-amber border border-amber/30"
                      : user.role === "seller"
                      ? "bg-cyan/15 text-cyan border border-cyan/30"
                      : "bg-electric-indigo/20 text-on-primary-container border border-electric-indigo/30"
                  }`}
                >
                  {user.role || "buyer"}
                </span>
              </NavLink>

              <button
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="w-9 h-9 flex items-center justify-center rounded-md bg-card-surface border border-outline-variant text-on-surface-variant hover:text-rose hover:border-rose/40 transition-colors duration-state-change"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity duration-state-change shadow-[0_0_16px_rgba(99,102,241,0.3)]"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        {/* Mobile Menu Controls */}
        <div className="lg:hidden flex items-center gap-2">
          <ThemeSwitcher variant="icon" />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle menu"
            className="w-9 h-9 flex items-center justify-center rounded-md bg-card-surface border border-outline-variant text-on-surface"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-b border-outline-variant bg-elevated-surface/95 backdrop-blur-md">
          <div className="max-w-[1440px] mx-auto px-4 py-4 flex flex-col gap-2">
            <form onSubmit={handleSearch} className="relative mb-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                placeholder="Search make, model, or VIN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm rounded-md bg-card-surface border border-outline text-on-surface placeholder-on-surface-variant focus:border-electric-indigo focus:outline-none"
              />
            </form>

            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-md text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-surface-container-high text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                window.dispatchEvent(new CustomEvent("open-ai-assistant"));
              }}
              className="flex items-center justify-between px-4 py-2.5 rounded-md text-sm font-semibold bg-electric-indigo/15 border border-electric-indigo/40 text-on-primary-container"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan" />
                AI Copilot
              </span>
              <span className="text-[10px] font-mono uppercase">{user?.role || "Active"}</span>
            </button>

            <div className="my-1 h-px bg-outline-variant" />

            {user ? (
              <div className="flex flex-col gap-2">
                <NavLink
                  to="/dashboard"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 rounded-md text-sm font-semibold bg-card-surface border border-outline text-on-surface"
                >
                  <LayoutDashboard className="w-4 h-4 text-electric-indigo" />
                  Dashboard ({user.name.split(" ")[0]})
                </NavLink>
                <NavLink
                  to="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 rounded-md text-sm font-semibold text-on-surface-variant"
                >
                  <User className="w-4 h-4" />
                  Profile
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 px-4 py-2.5 rounded-md text-sm font-semibold text-rose bg-rose/10 border border-rose/30 text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary text-sm font-semibold"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
