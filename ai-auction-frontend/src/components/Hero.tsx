import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowRight, BarChart3, ShieldCheck, Shield } from "lucide-react";
import { Link } from "react-router-dom";

export default function Hero() {
  const [stats, setStats] = useState({
    totalVehicles: 520,
    liveAuctions: 142,
    todaysInspections: 24,
    verifiedSellers: 124,
    avgConfidence: "98.4%",
    avgSellingPrice: 650000,
  });

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/vehicles/stats")
      .then((res) => {
        if (res.data?.success) {
          setStats((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch(() => {
        /* graceful fallback */
      });
  }, []);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left Column (7 cols) */}
      <div className="lg:col-span-7 flex flex-col items-start gap-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card-surface border border-outline-variant">
          <span className="w-2 h-2 rounded-full bg-cyan" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-cyan tabular-nums">
            {stats.liveAuctions} Live Bank Auctions • YOLOv8 &amp; XGBoost v2.4
          </span>
        </div>

        <h1 className="font-headline text-4xl sm:text-5xl lg:text-[52px] lg:leading-[58px] font-extrabold tracking-tight text-on-surface">
          Precision Vehicle Auctions Powered by Computer Vision
        </h1>

        <p className="text-base sm:text-lg text-on-surface-variant max-w-2xl leading-relaxed">
          Institutional-grade repossessed vehicle auctions across India. Every listing is
          scanned by YOLOv8 for panel-level damage and priced with hybrid XGBoost market
          telemetry in ₹ INR.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/auctions"
            id="explore-vehicles-btn"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary font-semibold text-sm hover:opacity-95 transition-opacity duration-state-change shadow-[0_0_24px_rgba(99,102,241,0.35)]"
          >
            <span>Browse Live Auctions</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/add-vehicle"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-card-surface border border-outline text-on-surface hover:bg-surface-container-high transition-colors duration-state-change font-semibold text-sm"
          >
            <BarChart3 className="w-4 h-4 text-electric-indigo" />
            <span>Run Instant AI Valuation</span>
          </Link>
        </div>

        {/* Institutional Trust Strip */}
        <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-on-surface-variant text-xs font-semibold">
          <div className="flex items-center gap-1.5 text-on-surface">
            <ShieldCheck className="w-4 h-4 text-emerald" />
            <span>Verified by 18+ Banks &amp; NBFCs</span>
          </div>
          <span className="text-outline hidden sm:inline">•</span>
          <span>HDFC Auto</span>
          <span>ICICI Bank</span>
          <span>Kotak Mahindra Prime</span>
          <span>Bajaj Finserv</span>
        </div>
      </div>

      {/* Right Column: Floating Hero Preview Card (5 cols) */}
      <div className="lg:col-span-5">
        <article className="rounded-2xl bg-card-surface border border-outline-variant p-5 flex flex-col gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose animate-pulse" aria-hidden="true" />
              <span className="font-mono text-xs font-medium text-on-surface tabular-nums">
                LIVE • 02h 14m 38s
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald/15 text-emerald border border-emerald/30 text-[11px] font-semibold">
              <Shield className="w-3 h-3" />
              94% Deal Score
            </span>
          </div>

          {/* Car Image with YOLOv8 Bounding Box Overlay */}
          <div className="relative rounded-lg overflow-hidden border border-outline-variant aspect-video bg-elevated-surface">
            <img
              src="https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1000&q=80"
              alt="2022 Hyundai Creta SX(O) with YOLOv8 damage overlay"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-6 left-5 w-40 h-16 border-2 border-amber rounded bg-amber/10">
              <div className="-mt-6 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-elevated-surface/95 border border-amber text-amber whitespace-nowrap">
                <span className="font-mono text-[11px] font-medium tabular-nums">
                  Front Bumper: Minor Scuff -₹4,200
                </span>
              </div>
            </div>
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-elevated-surface/90 border border-cyan/40 text-cyan">
              <span className="font-mono text-[11px] font-medium">YOLOv8x • 96.4% Conf</span>
            </div>
          </div>

          {/* Valuation Summary Row */}
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-elevated-surface border border-outline-variant p-3.5">
            <div>
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                Current Highest Bid
              </span>
              <span className="font-mono text-xl sm:text-2xl font-bold text-on-surface tabular-nums">
                ₹11,40,000
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                XGBoost Fair Value
              </span>
              <span className="font-mono text-xl sm:text-2xl font-bold text-emerald tabular-nums">
                ₹12,65,000
              </span>
            </div>
          </div>

          {/* AI Fair Value Gauge Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-on-surface-variant">AI Fair Value Gauge</span>
              <span className="text-emerald">10% Below Market</span>
            </div>
            <div className="w-full h-2 rounded-full bg-elevated-surface overflow-hidden flex">
              <div className="w-3/4 bg-gradient-to-r from-emerald to-cyan rounded-full" />
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
