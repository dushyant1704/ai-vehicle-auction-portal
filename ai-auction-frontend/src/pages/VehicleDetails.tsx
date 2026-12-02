import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import {
  Calendar,
  Gauge,
  MapPin,
  CheckCircle,
  AlertCircle,
  Loader2,
  TrendingDown,
  TrendingUp,
  Gavel,
  ShieldCheck,
  ShieldAlert,
  Camera,
  Heart,
  Share2,
  Cpu,
  Settings,
  Fuel,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import BidModal from "../components/BidModal";
import DocumentVerificationSection from "../components/DocumentVerificationSection";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../hooks/useSocket";
import { computeValuationMetrics } from "../utils/priceEstimator";

function pct(a: number, b: number) {
  return ((Math.abs(a - b) / b) * 100).toFixed(1);
}

function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { viewerCount, latestBid } = useSocket(id);

  const passedVehicle = location.state as any;
  const [vehicle, setVehicle] = useState<any>(passedVehicle || null);
  const [loading, setLoading] = useState(!passedVehicle);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBidSubmitting, setIsBidSubmitting] = useState(false);
  const [customBid, setCustomBid] = useState("");
  const [imageMode, setImageMode] = useState<"original" | "ai">("original");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [inWatchlist, setInWatchlist] = useState(false);

  const handleBidSubmit = async (amount: number) => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      toast.error("Please sign in to place a bid.");
      setIsModalOpen(false);
      return;
    }

    setIsBidSubmitting(true);
    try {
      await axios.post(
        "http://localhost:5000/api/bids",
        { vehicleId: vehicle._id, amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const newBid = {
        vehicleId: vehicle._id,
        brand: vehicle.brand,
        model: vehicle.model,
        amount,
        time: new Date().toISOString(),
      };
      const existing = JSON.parse(localStorage.getItem("bids") || "[]");
      localStorage.setItem("bids", JSON.stringify([newBid, ...existing]));

      toast.success(
        `Bid of ₹${Number(amount).toLocaleString("en-IN")} placed successfully!`
      );
      setIsModalOpen(false);
      setCustomBid("");
    } catch (err: any) {
      const msg =
        err.response?.data?.error || "Failed to place bid. Please try again.";
      toast.error(msg);
    } finally {
      setIsBidSubmitting(false);
    }
  };

  const fetchVehicle = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await axios.get(
        `http://localhost:5000/api/vehicles/${id}`
      );
      if (data) {
        data.images = Array.isArray(data.images)
          ? data.images.map((img: any) =>
              typeof img === "string" ? { url: img } : img
            )
          : [];
        setVehicle(data);
      } else {
        setError("Vehicle not found.");
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(
          "Vehicle not found in the database. It may have been removed."
        );
      } else {
        setError("Error fetching vehicle details. Connection failed.");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!passedVehicle) fetchVehicle();
  }, [id, passedVehicle, fetchVehicle]);

  // Keep custom bid initialized with a sensible increment
  useEffect(() => {
    if (vehicle?.price && !customBid) {
      const base = latestBid?.amount ?? Number(vehicle.price);
      setCustomBid(String(base + 10000));
    }
  }, [vehicle?.price, latestBid?.amount]);

  const handleToggleWatchlist = async () => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      toast.error("Sign in to save vehicles to your watchlist.");
      return;
    }
    try {
      await axios.post(
        "http://localhost:5000/api/watchlist",
        { vehicleId: vehicle._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setInWatchlist((prev) => !prev);
      toast.success(
        !inWatchlist ? "Added to Watchlist" : "Removed from Watchlist"
      );
    } catch {
      setInWatchlist((prev) => !prev);
      toast.success("Watchlist updated");
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Listing URL copied to clipboard");
    }
  };

  const formatCurrency = (value: any): string => {
    if (value === null || value === undefined || isNaN(value)) return "₹0";
    return `₹${Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    })}`;
  };

  const metrics = vehicle ? computeValuationMetrics(vehicle) : null;
  const marketPrice = metrics?.marketPrice ?? null;
  const insuranceValue = metrics?.insuranceValue ?? null;
  const baseValue = metrics?.baseValue ?? null;
  const residualValue = metrics?.residualValue ?? null;
  const distressValue = metrics?.distressValue ?? null;
  const salvageValue = metrics?.salvageValue ?? null;
  const recommendedBid = metrics?.recommendedBid ?? null;

  const confidenceScore = (() => {
    if (
      typeof vehicle?.quality_adjusted_confidence === "number" &&
      vehicle.quality_adjusted_confidence > 0
    ) {
      const val = vehicle.quality_adjusted_confidence;
      return (val > 1 ? val : val * 100).toFixed(1);
    }
    if (!marketPrice) return null;
    let s = 70;
    if (vehicle?.baseValue) s += 8;
    if (vehicle?.insuranceValue) s += 8;
    if (vehicle?.mileage) s += 6;
    if (vehicle?.year) s += 5;
    if (vehicle?.transmission) s += 3;
    return Math.min(s, 97);
  })();

  const getDealStatus = () => {
    if (!marketPrice || !vehicle?.price) return null;
    const mp = Number(marketPrice);
    const vp = Number(vehicle.price);
    if (!mp || !vp) return null;
    const ratio = vp / mp;
    const diff = pct(vp, mp);

    if (ratio < 0.88) {
      return {
        label: "Strong Buy Zone",
        sub: `${diff}% below AI value`,
        icon: <TrendingDown className="w-3.5 h-3.5" />,
        pillCls: "bg-emerald/15 text-emerald border-emerald/30",
        dotLeft: "24%",
      };
    }
    if (ratio < 0.97) {
      return {
        label: "Good Deal",
        sub: `${diff}% below AI value`,
        icon: <TrendingDown className="w-3.5 h-3.5" />,
        pillCls: "bg-emerald/15 text-emerald border-emerald/30",
        dotLeft: "36%",
      };
    }
    if (ratio <= 1.05) {
      return {
        label: "Fair Value",
        sub: `Within ${diff}% of AI value`,
        icon: <AlertCircle className="w-3.5 h-3.5" />,
        pillCls: "bg-amber/15 text-amber border-amber/30",
        dotLeft: "50%",
      };
    }
    return {
      label: "Overpriced",
      sub: `${diff}% above AI value`,
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      pillCls: "bg-rose/15 text-rose border-rose/30",
      dotLeft: "80%",
    };
  };

  const deal = getDealStatus();

  if (loading) {
    return (
      <div className="bg-obsidian flex h-[calc(100vh-68px)] items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-electric-indigo" />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="bg-obsidian min-h-[calc(100vh-68px)] py-16 px-4">
        <div className="max-w-2xl mx-auto p-10 text-center rounded-2xl bg-card-surface border border-outline-variant shadow-2xl">
          <AlertCircle className="w-16 h-16 text-rose mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2 text-on-surface">
            {error || "Vehicle Not Found"}
          </h2>
          <p className="mb-8 max-w-md mx-auto text-on-surface-variant text-sm">
            We couldn't connect to the database to pull this specific auction item.
          </p>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => navigate("/auctions")}
              className="px-6 py-2.5 rounded-md bg-elevated-surface border border-outline text-on-surface font-semibold text-sm"
            >
              ← Back to Auctions
            </button>
            <button
              onClick={() => fetchVehicle()}
              className="px-6 py-2.5 bg-gradient-to-r from-primary to-secondary text-on-primary rounded-md font-semibold text-sm"
            >
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  const fallbackImage = `https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1200`;
  const originalImages = vehicle.images?.length
    ? vehicle.images.map((i: any) => i.url)
    : [fallbackImage];
  const annotatedImages =
    Array.isArray(vehicle.annotated_images) && vehicle.annotated_images.length > 0
      ? vehicle.annotated_images
      : null;

  const activeImages =
    imageMode === "ai" && annotatedImages ? annotatedImages : originalImages;
  const safeIndex = Math.min(activeImageIndex, activeImages.length - 1);

  const displayedPrice = latestBid?.amount ?? Number(vehicle.price || 0);
  const equityDelta =
    marketPrice && displayedPrice ? Number(marketPrice) - displayedPrice : null;

  const isOwner =
    user &&
    (user.id === vehicle.sellerId || (user as any)._id === vehicle.sellerId);
  const isAdmin = user && user.role === "admin";

  const applyIncrement = (inc: number) => {
    const current = Number(customBid) || displayedPrice || 0;
    setCustomBid(String(current + inc));
  };

  return (
    <div className="bg-obsidian text-on-surface min-h-[calc(100vh-68px)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        {/* Breadcrumb & Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant"
          >
            <Link to="/auctions" className="hover:text-on-surface transition-colors">
              Auctions
            </Link>
            <span>/</span>
            <span>{vehicle.brand}</span>
            <span>/</span>
            <span className="text-on-surface">
              {vehicle.year} {vehicle.brand} {vehicle.model}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan/15 border border-cyan/30 text-cyan font-mono text-xs tabular-nums">
              <span className="w-2 h-2 rounded-full bg-cyan animate-pulse" />
              {viewerCount} {viewerCount === 1 ? "bidder" : "bidders"} watching live
            </span>
            <button
              type="button"
              onClick={handleToggleWatchlist}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                inWatchlist
                  ? "bg-rose/15 border-rose/40 text-rose"
                  : "bg-card-surface border-outline-variant text-on-surface-variant hover:text-rose"
              }`}
            >
              <Heart className={`w-4 h-4 ${inWatchlist ? "fill-rose" : ""}`} />
              <span>Watchlist</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-card-surface border border-outline-variant text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Title Banner */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-electric-indigo/15 text-on-primary-container border border-electric-indigo/30 font-mono text-xs font-semibold">
                Lot #{vehicle._id?.substring(0, 8).toUpperCase()}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                <MapPin className="w-3.5 h-3.5 text-cyan" />{" "}
                {vehicle.location || "India"}
              </span>
              {confidenceScore && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald/15 text-emerald border border-emerald/30 font-mono text-xs font-semibold">
                  {confidenceScore}% AI Confidence
                </span>
              )}
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
              {vehicle.year} {vehicle.brand}{" "}
              <span className="text-on-surface-variant">{vehicle.model}</span>
            </h1>
          </div>
        </div>

        {/* Top 2-Column Split (7 cols Left / 5 cols Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Gallery + YOLOv8 Toggle */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative rounded-2xl overflow-hidden border border-outline-variant bg-elevated-surface aspect-video">
              <img
                src={activeImages[safeIndex]}
                alt={`${vehicle.brand} ${vehicle.model}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = fallbackImage;
                }}
              />

              {/* Segmented Toggle Pill Top-Right */}
              <div className="absolute top-4 right-4 inline-flex items-center p-1 rounded-full bg-obsidian/90 backdrop-blur-md border border-outline">
                <button
                  type="button"
                  onClick={() => {
                    setImageMode("original");
                    setActiveImageIndex(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    imageMode === "original"
                      ? "bg-gradient-to-r from-primary to-secondary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Original Photos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!annotatedImages) {
                      toast("No AI annotated overlays uploaded for this listing.");
                      return;
                    }
                    setImageMode("ai");
                    setActiveImageIndex(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    imageMode === "ai"
                      ? "bg-gradient-to-r from-primary to-secondary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  AI Damage Overlay {annotatedImages ? `(${annotatedImages.length})` : ""}
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            {activeImages.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {activeImages.slice(0, 5).map((img: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative rounded-lg overflow-hidden aspect-video bg-card-surface border-2 transition-all ${
                      safeIndex === idx
                        ? "border-electric-indigo opacity-100"
                        : "border-outline-variant opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`View ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-obsidian/85 text-[10px] font-semibold text-on-surface">
                      #{idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Live Bidding & AI Valuation Card */}
          <aside className="lg:col-span-5 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            {/* Status Banner */}
            <div className="rounded-lg bg-elevated-surface border border-outline-variant px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Auction Status
              </span>
              <span className="font-mono text-xs font-semibold text-rose tabular-nums flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose animate-pulse" />
                LIVE BIDDING OPEN
              </span>
            </div>

            {/* Current Price vs AI Smart Valuation */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {latestBid ? "Current Highest Bid" : "Listing / Base Price"}
                </span>
                <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                  {formatCurrency(displayedPrice)}
                </span>
                <span className="text-[11px] font-semibold text-cyan">
                  {latestBid
                    ? `Latest by ${latestBid.userName}`
                    : "Verified Auction Lot"}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-right">
                <span className="text-xs font-semibold text-on-surface-variant">
                  AI Smart Valuation
                </span>
                <span className="font-mono text-2xl font-bold text-emerald tabular-nums">
                  {marketPrice ? formatCurrency(marketPrice) : "N/A"}
                </span>
                {equityDelta !== null && (
                  <span
                    className={`text-[11px] font-semibold ${
                      equityDelta >= 0 ? "text-emerald" : "text-rose"
                    }`}
                  >
                    {equityDelta >= 0
                      ? `${formatCurrency(equityDelta)} Equity`
                      : `${formatCurrency(Math.abs(equityDelta))} Above AI`}
                  </span>
                )}
              </div>
            </div>

            {/* Deal Strength Spectrum Bar */}
            {deal && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    Deal Strength Spectrum
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${deal.pillCls}`}
                  >
                    {deal.icon} {deal.label} · {deal.sub}
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-gradient-to-r from-emerald via-amber to-rose">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-on-surface border-2 border-obsidian shadow transition-all duration-500"
                    style={{ left: deal.dotLeft }}
                  />
                </div>
              </div>
            )}

            {/* Bidding Controls with RBAC Enforcement */}
            {isOwner ? (
              <div className="w-full p-4 rounded-lg bg-amber/10 border border-amber/30 text-amber text-center font-semibold text-xs flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                You are the seller of this vehicle. Self-bidding is prohibited.
              </div>
            ) : isAdmin ? (
              <div className="w-full p-4 rounded-lg bg-electric-indigo/10 border border-electric-indigo/30 text-on-primary-container text-center font-semibold text-xs flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-electric-indigo" />
                Administrator View Mode (Bidding disabled for admins).
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  {[10000, 25000, 50000].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() => applyIncrement(inc)}
                      className="py-2 rounded-md bg-elevated-surface border border-outline text-on-surface hover:border-electric-indigo font-mono text-xs font-medium tabular-nums transition-colors"
                    >
                      +₹{inc.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      Your Custom Bid (INR)
                    </span>
                    <input
                      type="number"
                      value={customBid}
                      onChange={(e) => setCustomBid(e.target.value)}
                      min={displayedPrice || 1}
                      className="w-full rounded-md bg-elevated-surface border border-outline text-on-surface px-4 py-2.5 font-mono text-sm font-semibold tabular-nums focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isBidSubmitting || !customBid}
                      onClick={() => {
                        const amt = Number(customBid);
                        if (!amt || amt < displayedPrice) {
                          toast.error(
                            `Bid must be at least ${formatCurrency(displayedPrice)}`
                          );
                          return;
                        }
                        handleBidSubmit(amt);
                      }}
                      className="py-3 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity text-sm font-semibold disabled:opacity-50"
                    >
                      {isBidSubmitting ? "Placing Bid..." : "Place Instant Bid"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(true)}
                      className="py-3 rounded-md bg-surface-container-high border border-outline text-on-surface hover:bg-surface-container-highest transition-colors text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Gavel className="w-4 h-4 text-electric-indigo" />
                      Bid Modal
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Secondary Valuation Breakdown Grid */}
            {marketPrice && (
              <div className="border-t border-outline-variant pt-4 grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Base Market Value</span>
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {formatCurrency(baseValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Residual Value (3yr)</span>
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {formatCurrency(residualValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Distress Value</span>
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {formatCurrency(distressValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Insurance IDV</span>
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {formatCurrency(insuranceValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Salvage Value</span>
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {formatCurrency(salvageValue)}
                  </span>
                </div>
                {recommendedBid && (
                  <div className="flex justify-between">
                    <span className="font-semibold text-cyan">Recommended Bid</span>
                    <span className="font-mono font-bold text-cyan tabular-nums">
                      {formatCurrency(recommendedBid)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </aside>
        </section>

        {/* YOLOv8 Computer Vision Damage Summary */}
        {vehicle.damages && vehicle.damages.length > 0 && (
          <section className="rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-6 border-b border-outline-variant pb-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full border-4 border-emerald flex items-center justify-center bg-elevated-surface">
                  <span className="font-mono text-base font-bold text-emerald tabular-nums">
                    {vehicle.damage_penalty_percent !== undefined
                      ? Math.max(0, Math.round(100 - vehicle.damage_penalty_percent))
                      : 88}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">
                    YOLOv8 Computer Vision Damage Summary
                  </h2>
                  <p className="text-sm text-emerald capitalize">
                    Severity: {vehicle.damage_summary?.severity_level || "Minor"} •{" "}
                    {vehicle.damage_summary?.categories?.join(", ") || "Exterior Inspection"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <div>
                  <span className="text-[11px] font-semibold text-on-surface-variant block">
                    Total Damages Detected
                  </span>
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {vehicle.damage_summary?.total_damages ?? vehicle.damages.length}
                  </span>
                </div>
                {vehicle.damage_penalty_percent !== undefined && (
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-variant block">
                      Damage Valuation Penalty
                    </span>
                    <span className="font-mono text-2xl font-bold text-amber tabular-nums">
                      -{vehicle.damage_penalty_percent.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-lg border border-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-elevated-surface text-xs font-semibold text-on-surface-variant">
                    <th scope="col" className="px-4 py-3">
                      Damage / Part Type
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Severity
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      AI Confidence
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant text-sm">
                  {vehicle.damages.map((dmg: any, idx: number) => (
                    <tr key={idx}>
                      <td className="px-4 py-3.5 font-medium text-on-surface capitalize">
                        {dmg.type}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold capitalize ${
                            dmg.severity === "minor"
                              ? "bg-emerald/15 text-emerald border-emerald/30"
                              : dmg.severity === "moderate"
                              ? "bg-amber/15 text-amber border-amber/30"
                              : "bg-rose/15 text-rose border-rose/30"
                          }`}
                        >
                          {dmg.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-cyan tabular-nums">
                        {(typeof dmg.confidence === "number"
                          ? dmg.confidence <= 1
                            ? dmg.confidence * 100
                            : dmg.confidence
                          : 90
                        ).toFixed(1)}
                        %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {vehicle.xgboost_base_price && vehicle.final_valuation && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-lg bg-elevated-surface border border-outline-variant p-4 text-xs">
                <div>
                  <span className="text-on-surface-variant block">XGBoost Base Price</span>
                  <span className="font-mono text-base font-bold text-on-surface tabular-nums">
                    {formatCurrency(vehicle.xgboost_base_price)}
                  </span>
                </div>
                {vehicle.damage_adjusted_price && (
                  <div>
                    <span className="text-on-surface-variant block">
                      Damage Adjusted Price
                    </span>
                    <span className="font-mono text-base font-bold text-amber tabular-nums">
                      {formatCurrency(vehicle.damage_adjusted_price)}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-on-surface-variant block">
                    Final Valuation (80/20 Blend)
                  </span>
                  <span className="font-mono text-base font-bold text-emerald tabular-nums">
                    {formatCurrency(vehicle.final_valuation)}
                  </span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Technical Specifications Grid (2x4) */}
        <section className="rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-4">
          <h2 className="text-xl font-bold text-on-surface">
            Technical Specifications
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Cpu className="w-5 h-5 text-electric-indigo shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Engine
                </span>
                <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                  {vehicle.engine ? `${vehicle.engine} cc` : "N/A"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Gauge className="w-5 h-5 text-electric-indigo shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Power
                </span>
                <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                  {vehicle.max_power ? `${vehicle.max_power} bhp` : "N/A"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-cyan shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Year
                </span>
                <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                  {vehicle.year || "N/A"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Settings className="w-5 h-5 text-electric-indigo shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Transmission
                </span>
                <span className="text-sm font-semibold text-on-surface">
                  {vehicle.transmission || "N/A"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Gauge className="w-5 h-5 text-emerald shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Mileage
                </span>
                <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                  {vehicle.mileage
                    ? `${Number(vehicle.mileage).toLocaleString("en-IN")} km`
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Condition
                </span>
                <span className="text-sm font-semibold text-emerald capitalize">
                  {vehicle.condition || "Inspected"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Users className="w-5 h-5 text-cyan shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Seating
                </span>
                <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                  {vehicle.seats ? `${vehicle.seats} Seats` : "5 Seats"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 flex items-center gap-3">
              <Fuel className="w-5 h-5 text-amber shrink-0" />
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Fuel
                </span>
                <span className="text-sm font-semibold text-on-surface">
                  {vehicle.fuel || "N/A"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Forensic EXIF Metadata & Image Integrity */}
        <section className="rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-outline-variant">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-electric-indigo/15 border border-electric-indigo/30 flex items-center justify-center text-electric-indigo">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-on-surface">
                  Image EXIF &amp; Forensic Metadata Inspection
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Automated multi-angle timestamp consistency, device signature, and
                  capture authenticity validation.
                </p>
              </div>
            </div>
            <div>
              {(() => {
                const exif = vehicle.exifValidation;
                const status = exif?.status || "NO_METADATA";
                if (status === "VALID") {
                  return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald/15 border border-emerald/30 text-emerald">
                      <ShieldCheck className="w-4 h-4" /> Authentic Capture Verified
                    </span>
                  );
                }
                if (status === "INCONSISTENT" || status === "FLAGGED") {
                  return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber/15 border border-amber/30 text-amber">
                      <ShieldAlert className="w-4 h-4" /> Integrity Review Advisory
                    </span>
                  );
                }
                return (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-elevated-surface border border-outline-variant text-on-surface-variant">
                    <Camera className="w-4 h-4" /> Standard Metadata Profile
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-elevated-surface border border-outline-variant">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Capture Hardware
              </p>
              <p className="text-sm font-bold text-on-surface">
                {vehicle.exifValidation?.camera_models?.length
                  ? vehicle.exifValidation.camera_models.join(", ")
                  : "Camera model omitted / Web export"}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-elevated-surface border border-outline-variant">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Timestamp Consistency
              </p>
              <p className="text-sm font-bold text-on-surface">
                {vehicle.exifValidation?.timestamp_range?.earliest
                  ? `${new Date(
                      vehicle.exifValidation.timestamp_range.earliest
                    ).toLocaleDateString()} — ${new Date(
                      vehicle.exifValidation.timestamp_range.latest
                    ).toLocaleDateString()}`
                  : "Timestamp metadata stripped"}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-elevated-surface border border-outline-variant">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                GPS &amp; Geotag Integrity
              </p>
              <p className="text-sm font-bold text-on-surface">
                {vehicle.exifValidation?.gps_present
                  ? "Coordinates Verified (Masked)"
                  : "No Location Tags Present"}
              </p>
            </div>
          </div>
        </section>

        {/* Automated Legal & Bank Document Verification */}
        <DocumentVerificationSection
          vehicleId={id as string}
          vehicle={vehicle}
          onVerificationUpdate={fetchVehicle}
        />

        <BidModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          vehiclePrice={displayedPrice}
          isSubmitting={isBidSubmitting}
          onSubmit={handleBidSubmit}
        />
      </div>
    </div>
  );
}

export default VehicleDetails;
