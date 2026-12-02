import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import BidModal from "./BidModal";
import { getSmartMarketPrice } from "../utils/priceEstimator";

interface Vehicle {
  _id: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  price: number;
  engine: number;
  max_power: number;
  seats: number;
  fuel: string;
  transmission: string;
  vehicle_age: number;
  location?: string;
  images?: { url: string }[];
  marketPrice?: number;
  insuranceValue?: number;
  baseValue?: number;
  residualValue?: number;
  distressValue?: number;
  salvageValue?: number;
}

interface VehicleCardProps {
  vehicle: Vehicle;
  viewMode?: "grid" | "list";
}

function VehicleCard({ vehicle, viewMode = "grid" }: VehicleCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);
  const navigate = useNavigate();

  const smartMarketPrice = getSmartMarketPrice(vehicle);

  const formatCurrency = (value: any): string => {
    if (value === null || value === undefined || isNaN(value)) {
      return "N/A";
    }
    const num = Number(value);
    return num > 0 ? `₹${num.toLocaleString("en-IN")}` : "N/A";
  };

  const fallbackImage =
    "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800";
  const vehicleImage =
    vehicle.images && vehicle.images.length > 0 && vehicle.images[0]?.url
      ? vehicle.images[0].url
      : fallbackImage;
  const currentImgSrc = imageError ? fallbackImage : vehicleImage;

  const dealInfo = (() => {
    const marketPrice = smartMarketPrice;
    if (!marketPrice || !vehicle.price) {
      return {
        label: "AI Valuation Ready",
        pillCls: "bg-surface-container-high text-on-surface-variant border-outline-variant",
        valColor: "text-on-surface",
      };
    }

    const diffPct = Math.abs(((marketPrice - vehicle.price) / marketPrice) * 100);
    if (vehicle.price <= marketPrice * 1.05 && vehicle.price >= marketPrice * 0.95) {
      return {
        label: `${diffPct.toFixed(1)}% Within Market • Fair Value`,
        pillCls: "bg-amber/15 text-amber border-amber/30",
        valColor: "text-amber",
      };
    }
    if (vehicle.price < marketPrice) {
      return {
        label: `${diffPct.toFixed(1)}% Below Market • Great Deal`,
        pillCls: "bg-emerald/15 text-emerald border-emerald/30",
        valColor: "text-emerald",
      };
    }
    return {
      label: `${diffPct.toFixed(1)}% Above Market • Overpriced`,
      pillCls: "bg-rose/15 text-rose border-rose/30",
      valColor: "text-rose",
    };
  })();

  const handleBidSubmit = async (amount: number) => {
    const token = localStorage.getItem("auth_token");
    setIsSubmitting(true);
    try {
      if (token) {
        await axios.post(
          "http://localhost:5000/api/bids",
          { vehicleId: vehicle._id, amount },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      const newBid = {
        vehicleId: vehicle._id,
        brand: vehicle.brand,
        model: vehicle.model,
        amount,
        time: new Date().toISOString(),
      };
      const existingBids = JSON.parse(localStorage.getItem("bids") || "[]");
      localStorage.setItem("bids", JSON.stringify([newBid, ...existingBids]));
      toast.success(`Secure bid placed: ₹${Number(amount).toLocaleString("en-IN")}`);
      setIsModalOpen(false);
    } catch (err: any) {
      const msg = err.response?.data?.error || "Failed to place bid. Please try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <article
        className={`rounded-2xl bg-card-surface border border-outline-variant overflow-hidden flex shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-electric-indigo/40 transition-all duration-state-change ${
          viewMode === "list" ? "flex-col md:flex-row" : "flex-col justify-between h-full"
        }`}
      >
        {/* Image Section */}
        <div
          onClick={() => vehicle._id && navigate(`/vehicle/${vehicle._id}`, { state: vehicle })}
          className={`relative bg-elevated-surface overflow-hidden cursor-pointer group ${
            viewMode === "list" ? "md:w-80 shrink-0 aspect-video md:aspect-auto" : "aspect-video"
          }`}
        >
          <img
            src={currentImgSrc}
            alt={`${vehicle.year} ${vehicle.brand} ${vehicle.model}`}
            onError={() => setImageError(true)}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-obsidian/85 border border-outline-variant text-on-surface font-mono text-[11px] font-medium tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-rose" aria-hidden="true" />
            LIVE
          </span>

          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-obsidian/90 border border-emerald/40 text-emerald text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            AI Verified
          </span>
        </div>

        {/* Body & Footer */}
        <div className="p-5 flex flex-col flex-1 justify-between gap-4">
          <div className="flex flex-col gap-3.5">
            <div>
              <h2 className="text-lg font-bold text-on-surface leading-snug truncate">
                {vehicle.year} {vehicle.brand} {vehicle.model}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {vehicle.location || "India"} • Verified Asset
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded bg-elevated-surface border border-outline-variant font-mono text-[11px] text-on-surface-variant tabular-nums">
                {vehicle.year || "N/A"}
              </span>
              <span className="px-2.5 py-1 rounded bg-elevated-surface border border-outline-variant font-mono text-[11px] text-on-surface-variant tabular-nums">
                {vehicle.mileage ? `${Number(vehicle.mileage).toLocaleString("en-IN")} km` : "N/A"}
              </span>
              <span className="px-2.5 py-1 rounded bg-elevated-surface border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
                {vehicle.fuel || "Petrol"}
              </span>
              <span className="px-2.5 py-1 rounded bg-elevated-surface border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
                {vehicle.transmission || "Manual"}
              </span>
            </div>

            <div className="rounded-lg bg-elevated-surface border border-outline-variant p-3.5 flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-on-surface-variant block">
                    Listing / Current Bid
                  </span>
                  <span className="font-mono text-sm font-bold text-on-surface tabular-nums">
                    {formatCurrency(vehicle.price)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold text-on-surface-variant block">
                    AI Smart Value
                  </span>
                  <span className={`font-mono text-sm font-bold tabular-nums ${dealInfo.valColor}`}>
                    {formatCurrency(smartMarketPrice)}
                  </span>
                </div>
              </div>
              <span
                className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${dealInfo.pillCls}`}
              >
                {dealInfo.label}
              </span>
            </div>
          </div>

          <footer className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => vehicle._id && navigate(`/vehicle/${vehicle._id}`, { state: vehicle })}
              className="px-4 py-2.5 rounded-md bg-surface-container-high border border-outline text-on-surface hover:bg-surface-container-highest transition-colors duration-state-change text-sm font-semibold"
            >
              Inspect Report
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2.5 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity duration-state-change text-sm font-semibold"
            >
              Place Bid
            </button>
          </footer>
        </div>
      </article>

      <BidModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        vehiclePrice={vehicle.price}
        isSubmitting={isSubmitting}
        onSubmit={handleBidSubmit}
      />
    </>
  );
}

export default VehicleCard;
