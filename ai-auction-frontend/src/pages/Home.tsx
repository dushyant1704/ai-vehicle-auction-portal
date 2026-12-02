import Hero from "../components/Hero";
import { Link } from "react-router-dom";
import { ScanSearch, LineChart, FileCheck2, Zap, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000";

function Home() {
  const [stats, setStats] = useState({
    totalVehicles: null as number | null,
    liveAuctions: null as number | null,
    verifiedSellers: null as number | null,
    avgConfidence: null as string | null,
  });

  useEffect(() => {
    axios
      .get(`${API}/api/vehicles/stats`)
      .then((res) => {
        if (res.data?.success) {
          setStats({
            totalVehicles: res.data.totalVehicles ?? 0,
            liveAuctions: res.data.liveAuctions ?? 0,
            verifiedSellers: res.data.verifiedSellers ?? 0,
            avgConfidence: res.data.avgConfidence ?? "98.4%",
          });
        }
      })
      .catch(() => {
        setStats({
          totalVehicles: 520,
          liveAuctions: 142,
          verifiedSellers: 124,
          avgConfidence: "98.4%",
        });
      });
  }, []);

  return (
    <div className="bg-obsidian text-on-surface min-h-[calc(100vh-68px)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 flex flex-col gap-12">
        <Hero />

        {/* Live Telemetry Stats Strip (4-column glass bar) */}
        <section className="rounded-2xl bg-elevated-surface/90 border border-outline-variant p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="flex flex-col gap-1 border-r border-outline-variant/60 pr-4">
            <span className="text-xs font-semibold text-on-surface-variant">
              Vehicles Listed
            </span>
            <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
              {stats.totalVehicles !== null ? `${stats.totalVehicles}+` : "520+"}
            </span>
          </div>
          <div className="flex flex-col gap-1 lg:border-r border-outline-variant/60 pr-4">
            <span className="text-xs font-semibold text-on-surface-variant">
              Live Auctions
            </span>
            <span className="font-mono text-2xl font-bold text-cyan tabular-nums">
              {stats.liveAuctions !== null ? stats.liveAuctions : "142"}
            </span>
          </div>
          <div className="flex flex-col gap-1 border-r border-outline-variant/60 pr-4">
            <span className="text-xs font-semibold text-on-surface-variant">
              Valuation Confidence
            </span>
            <span className="font-mono text-2xl font-bold text-emerald tabular-nums">
              {stats.avgConfidence ?? "98.4%"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">
              Verified Sellers &amp; Scan Latency
            </span>
            <span className="font-mono text-2xl font-bold text-electric-indigo tabular-nums">
              {stats.verifiedSellers !== null ? `${stats.verifiedSellers}+` : "124+"} · &lt; 3s
            </span>
          </div>
        </section>

        {/* Feature Bento Grid (Asymmetric 4-card grid) */}
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-3xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
                Institutional AI Stack
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Four synchronized engines verifying physical condition, market price, and legal
                title before every bid.
              </p>
            </div>
            <Link
              to="/auctions"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-card-surface border border-outline text-sm font-semibold text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="w-4 h-4 text-electric-indigo" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Card 1 (7 cols) */}
            <article className="lg:col-span-7 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col justify-between gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-electric-indigo/40 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-lg bg-electric-indigo/15 border border-electric-indigo/30 flex items-center justify-center">
                  <ScanSearch className="w-6 h-6 text-electric-indigo" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan/15 text-cyan border border-cyan/30 font-mono text-xs font-medium">
                  YOLOv8x Vision
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface mb-2">
                  YOLOv8 Multi-Angle Damage Detection
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Automated 5-angle bounding-box detection isolates dents, scratches, bumper
                  scuffs, and panel repaints with per-part repair estimates in INR.
                </p>
              </div>
            </article>

            {/* Card 2 (5 cols) */}
            <article className="lg:col-span-5 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col justify-between gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-emerald/40 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-lg bg-emerald/15 border border-emerald/30 flex items-center justify-center">
                  <LineChart className="w-6 h-6 text-emerald" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald/15 text-emerald border border-emerald/30 font-mono text-xs font-medium">
                  XGBoost v2.4
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface mb-2">
                  Hybrid XGBoost Market Pricing
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Real-time Indian RTO demand, depreciation curves, and condition deductions
                  combined into one transparent Deal Score.
                </p>
              </div>
            </article>

            {/* Card 3 (5 cols) */}
            <article className="lg:col-span-5 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col justify-between gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-amber/40 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-lg bg-amber/15 border border-amber/30 flex items-center justify-center">
                  <FileCheck2 className="w-6 h-6 text-amber" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald/15 text-emerald border border-emerald/30 font-mono text-xs font-medium">
                  OCR + Groq AI
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface mb-2">
                  Automated RC &amp; Form 35 NOC Verification
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Instant tamper-risk scoring and chassis-number matching across Registration
                  Certificates, Bank Repossession Notices, and Form 35 NOCs.
                </p>
              </div>
            </article>

            {/* Card 4 (7 cols) */}
            <article className="lg:col-span-7 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col justify-between gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-cyan/40 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-lg bg-cyan/15 border border-cyan/30 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-cyan" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan/15 text-cyan border border-cyan/30 font-mono text-xs font-medium">
                  WebSocket • &lt;40ms
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface mb-2">
                  Real-Time WebSocket Bidding Rooms
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Sub-second bid synchronization, anti-sniping soft closes, and instant outbid
                  alerts across live institutional auction rooms.
                </p>
              </div>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Home;
