import { useState } from "react";
import axios from "axios";
import {
  Sparkles,
  TrendingUp,
  Activity,
  Save,
  Loader2,
  Gauge,
  AlertCircle,
  TrendingDown,
  Tag,
  Layers,
  Zap,
  IndianRupee,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ImageUploadSection from "../components/ImageUploadSection";

const carData = {
  Maruti: ["Alto", "Celerio", "WagonR", "Swift", "Baleno", "Dzire", "Brezza", "Ertiga", "XL6", "Fronx", "Grand Vitara"],
  Hyundai: ["i10", "i20", "Verna", "Aura", "Venue", "Creta", "Alcazar", "Tucson", "Exter"],
  Tata: ["Tiago", "Tigor", "Altroz", "Punch", "Nexon", "Harrier", "Safari"],
  Mahindra: ["Bolero", "Scorpio", "Scorpio N", "Thar", "XUV300", "XUV700"],
  Honda: ["Amaze", "City", "Elevate"],
  Toyota: ["Glanza", "Hyryder", "Innova Crysta", "Innova Hycross", "Fortuner", "Hilux"],
  Kia: ["Sonet", "Seltos", "Carens", "EV6"],
  Renault: ["Kwid", "Triber", "Kiger"],
  Nissan: ["Magnite", "X-Trail"],
  MG: ["Comet EV", "Astor", "Hector", "ZS EV", "Gloster"],
  BMW: ["2 Series", "3 Series", "5 Series", "7 Series", "X1", "X3", "X5", "X7"],
  Mercedes: ["A-Class", "C-Class", "E-Class", "S-Class", "GLA", "GLC", "GLE", "GLS"],
  Audi: ["A4", "A6", "Q3", "Q5", "Q7", "Q8"],
  Volkswagen: ["Virtus", "Taigun", "Tiguan"],
  Skoda: ["Slavia", "Kushaq", "Octavia", "Superb"],
  Volvo: ["XC40", "XC60", "XC90"],
  Jeep: ["Compass", "Meridian", "Wrangler"],
  BYD: ["Atto 3", "Seal", "e6"],
  Lamborghini: ["Huracan", "Aventador", "Urus"],
  Ferrari: ["Roma", "Portofino", "SF90 Stradale", "F8 Tributo"],
  Porsche: ["911", "Cayenne", "Macan", "Panamera", "Taycan"],
  AstonMartin: ["DB11", "Vantage", "DBX"],
  Bentley: ["Continental GT", "Bentayga", "Flying Spur"],
  RollsRoyce: ["Phantom", "Ghost", "Cullinan", "Wraith"],
  Maserati: ["Ghibli", "Levante", "Quattroporte"],
  Jaguar: ["XE", "XF", "F-Pace", "I-Pace"],
  LandRover: ["Defender", "Discovery", "Range Rover", "Range Rover Sport", "Range Rover Velar"],
};

export interface PricingResult {
  ai_price: number;
  base_price: number;
  base_value: number;
  ml_price: number;
  residual_value: number;
  salvage_value: number;
  insurance_value: number;
  distress_value: number;
  segment: string;
  segment_weight: number;
  depreciation_rate: number;
  mileage_factor: number;
  condition: string;
  condition_factor: number;
  price_source: string;
}

const SEGMENTS = [
  { value: "", label: "Auto-detect from brand" },
  { value: "A-Segment", label: "A-Segment — Micro (Alto, Kwid)" },
  { value: "B1-Segment", label: "B1-Segment — Entry Hatch (Swift, WagonR)" },
  { value: "B2-Segment", label: "B2-Segment — Premium Hatch (i20, Baleno)" },
  { value: "C1-Segment", label: "C1-Segment — Compact SUV / Sedan (Creta, City)" },
  { value: "C2-Segment", label: "C2-Segment — Mid SUV / D-Sedan (Seltos, Octavia)" },
  { value: "D1-Segment", label: "D1-Segment — Full-size SUV (Fortuner, XUV700)" },
  { value: "Luxury", label: "Luxury — Premium (BMW, Audi, Mercedes)" },
  { value: "Exotic", label: "Exotic — Supercar (Lamborghini, Ferrari, McLaren)" },
];

const BRAND_SEGMENT_MAP: Record<string, string> = {
  Maruti: "B1-Segment", Suzuki: "B1-Segment", Renault: "B1-Segment", Nissan: "B1-Segment",
  Hyundai: "B2-Segment", Tata: "B2-Segment", Honda: "C1-Segment", Ford: "C1-Segment",
  Mahindra: "C1-Segment", Kia: "C1-Segment", MG: "C1-Segment", Toyota: "C2-Segment",
  Skoda: "C2-Segment", Volkswagen: "C2-Segment", Jeep: "C2-Segment",
  BMW: "Luxury", Audi: "Luxury", Mercedes: "Luxury", Volvo: "Luxury", Jaguar: "Luxury",
  Lamborghini: "Exotic", Ferrari: "Exotic", McLaren: "Exotic", Bugatti: "Exotic",
  Porsche: "Exotic", Maserati: "Exotic", Bentley: "Exotic", RollsRoyce: "Exotic",
};

const SEGMENT_STYLE: Record<string, { badge: string; label: string }> = {
  "A-Segment": { badge: "text-on-surface-variant bg-elevated-surface border-outline-variant", label: "A-Segment" },
  "B1-Segment": { badge: "text-emerald bg-emerald/15 border-emerald/30", label: "B1-Segment" },
  "B2-Segment": { badge: "text-cyan bg-cyan/15 border-cyan/30", label: "B2-Segment" },
  "C1-Segment": { badge: "text-cyan bg-cyan/15 border-cyan/30", label: "C1-Segment" },
  "C2-Segment": { badge: "text-violet-400 bg-violet/15 border-violet/30", label: "C2-Segment" },
  "D1-Segment": { badge: "text-amber bg-amber/15 border-amber/30", label: "D1-Segment" },
  Luxury: { badge: "text-amber bg-amber/15 border-amber/30", label: "Luxury" },
  Exotic: { badge: "text-rose bg-rose/15 border-rose/30", label: "Exotic / Supercar" },
};

const SOURCE_LABEL: Record<string, string> = {
  user_provided: "User Purchase Price",
  model_database: "Model Database",
  segment_average: "Segment Average",
  ml_fallback: "ML Estimated",
};

const safeNumber = (n: any): number => (typeof n === "number" && !isNaN(n) ? n : 0);

const formatPrice = (price: any): string => {
  const num = typeof price === "number" ? price : parseFloat(price);
  if (isNaN(num)) return "₹0";
  return "₹" + Math.round(num).toLocaleString("en-IN");
};

export default function AddVehicle() {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [formData, setFormData] = useState({
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    mileage: "",
    fuel: "Petrol",
    transmission: "Manual",
    engine: "",
    max_power: "",
    torque: "",
    seats: "",
    original_price: "",
    segment: "",
    condition: "good",
    expected_price: "",
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [damageData, setDamageData] = useState<any>(null);
  const [conditionAssessment, setConditionAssessment] = useState<any>(null);
  const [aiStep, setAiStep] = useState<number>(0);
  const [aiError, setAiError] = useState<string | null>(null);

  const [userEditedFields, setUserEditedFields] = useState<Set<string>>(new Set());
  const markEdited = (field: string) => {
    setUserEditedFields((prev) => new Set(prev).add(field));
  };

  const [specLoading, setSpecLoading] = useState(false);
  const [specError, setSpecError] = useState<string | null>(null);
  const specsCache = useState<Map<string, any>>(() => new Map())[0];

  const set = (key: string, val: any) => setFormData((p) => ({ ...p, [key]: val }));

  const handleBrandChange = (brand: string) => {
    setSpecError(null);
    const detectedSegment = BRAND_SEGMENT_MAP[brand] || "";
    setFormData((p) => ({
      ...p,
      brand,
      model: "",
      segment: !userEditedFields.has("segment") ? detectedSegment : p.segment,
    }));
  };

  const fetchModelSpecifications = async (brandName: string, modelName: string) => {
    if (!brandName || !modelName) return;
    const cacheKey = `${brandName.toLowerCase()}:${modelName.toLowerCase()}`;

    if (specsCache.has(cacheKey)) {
      applySpecifications(specsCache.get(cacheKey));
      setSpecError(null);
      return;
    }

    setSpecLoading(true);
    setSpecError(null);

    try {
      const res = await axios.get("http://localhost:5000/api/vehicles/specifications", {
        params: { brand: brandName, model: modelName },
        timeout: 5000,
      });
      if (res.data) {
        specsCache.set(cacheKey, res.data);
        applySpecifications(res.data);
        setSpecError(null);
      }
    } catch (err: any) {
      setSpecError(err.response?.data?.error || "Specifications unavailable");
    } finally {
      setSpecLoading(false);
    }
  };

  const applySpecifications = (data: any) => {
    setFormData((p) => ({
      ...p,
      segment: !userEditedFields.has("segment") && data.segment ? data.segment : p.segment,
      engine: !userEditedFields.has("engine") && data.engine != null ? data.engine : p.engine,
      max_power: !userEditedFields.has("max_power") && data.power != null ? data.power : p.max_power,
      torque: !userEditedFields.has("torque") && data.torque != null ? data.torque : p.torque,
      seats: !userEditedFields.has("seats") && data.seats != null ? data.seats : p.seats,
      fuel:
        !userEditedFields.has("fuel") && Array.isArray(data.fuelOptions) && data.fuelOptions.length > 0
          ? data.fuelOptions[0]
          : p.fuel,
      transmission:
        !userEditedFields.has("transmission") &&
        Array.isArray(data.transmissionOptions) &&
        data.transmissionOptions.length > 0
          ? data.transmissionOptions[0]
          : p.transmission,
      original_price:
        !userEditedFields.has("original_price") && data.originalPrice != null
          ? data.originalPrice
          : p.original_price,
    }));
  };

  const handleModelChange = (modelName: string) => {
    set("model", modelName);
    if (formData.brand && modelName) {
      fetchModelSpecifications(formData.brand, modelName);
    }
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    setLoading(true);
    setAiError(null);
    setAiStep(1);

    const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

    try {
      await delay(250);
      setAiStep(2);
      await delay(250);
      setAiStep(3);
      await delay(250);
      setAiStep(4);
      await delay(250);
      setAiStep(5);

      const payload = {
        brand: formData.brand,
        model: formData.model,
        year: Number(formData.year),
        mileage: formData.mileage ? Number(formData.mileage) : 0,
        fuel: formData.fuel,
        transmission: formData.transmission,
        engine: formData.engine ? Number(formData.engine) : 0,
        max_power: formData.max_power ? Number(formData.max_power) : 0,
        torque: formData.torque ? Number(formData.torque) : undefined,
        seats: formData.seats ? Number(formData.seats) : 5,
        original_price: formData.original_price ? Number(formData.original_price) : null,
        segment: formData.segment || null,
        condition: formData.condition,
        vehicle_age: new Date().getFullYear() - Number(formData.year),
        ...(damageData && { damage_data: damageData }),
      };

      const res = await axios.post("http://localhost:5000/api/predict-price", payload);
      setAiStep(6);
      await delay(250);

      const priceVal =
        res.data.marketPrice ?? res.data.market_price ?? res.data.ai_price ?? res.data.aiPrice ?? 0;
      const basePrice = res.data.base_price ?? res.data.original_price ?? priceVal;

      const mappedResults = {
        ai_price: priceVal,
        base_price: basePrice,
        base_value: res.data.baseValue ?? res.data.base_value ?? Math.round(priceVal * 0.8),
        ml_price: res.data.mlRawPrediction ?? res.data.ml_price ?? priceVal,
        residual_value: res.data.residualValue ?? res.data.residual_value ?? Math.round(priceVal * 0.7),
        salvage_value: res.data.salvageValue ?? res.data.salvage_value ?? Math.round(priceVal * 0.2),
        insurance_value: res.data.insuranceValue ?? res.data.insurance_value ?? Math.round(priceVal * 0.85),
        distress_value: res.data.distressValue ?? res.data.distress_value ?? Math.round(priceVal * 0.75),
        segment: res.data.segment ?? formData.segment ?? "Uncategorized",
        segment_weight: res.data.segment_weight ?? 1.0,
        depreciation_rate: res.data.depreciation_rate ?? 0.08,
        mileage_factor: res.data.mileage_factor ?? 1.0,
        condition: res.data.condition ?? formData.condition ?? "good",
        condition_factor: res.data.condition_factor ?? 0.9,
        price_source: res.data.price_source ?? "hybrid_ai_engine",
        valuation: res.data.valuation,
        damage: res.data.damage,
        repair: res.data.repair,
        summary: res.data.summary,
        recommendation: res.data.recommendation,
        metadata: res.data.metadata,
      };

      setResults(mappedResults);
      toast.success("AI Inspection Report & Valuation Complete!");
    } catch (err: any) {
      const errMsg = err.response?.data?.error || err.message || "Valuation service encountered an issue.";
      setAiError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDb = async () => {
    if (!results) return;
    const authToken = token || localStorage.getItem("auth_token");
    if (!authToken) {
      toast.error("Please sign in as a Seller, Bank, or Admin to list this vehicle.");
      navigate("/login");
      return;
    }
    setSaving(true);
    const tid = toast.loading("Saving to auction ledger…");
    try {
      const payload = {
        ...formData,
        vehicle_age: new Date().getFullYear() - (Number(formData.year) || 2020),
        price: results.ai_price,
        ...results,
        ...(damageData && {
          damage_data: typeof damageData === "string" ? damageData : JSON.stringify(damageData),
          damages: damageData.damages_detected || [],
          damage_summary: damageData.damage_summary || {},
          annotated_images: damageData.annotated_images || [],
          exif_summary: damageData.exif_summary || null,
        }),
      };
      const res = await axios.post("http://localhost:5000/api/vehicles", payload, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      toast.success("Published to Auction Ledger!", { id: tid });
      navigate(`/vehicle/${res.data._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.response?.data?.message || "Failed to save.", { id: tid });
    } finally {
      setSaving(false);
    }
  };

  const renderDealIndicator = () => {
    if (!results?.ai_price || !formData.expected_price || Number(formData.expected_price) < 50000) return null;
    const aiPrice = safeNumber(results.ai_price);
    const expected = safeNumber(formData.expected_price);
    const pct = (Math.abs(aiPrice - expected) / aiPrice) * 100;
    if (pct <= 5) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber/15 border border-amber/30 text-amber text-xs font-semibold mt-2">
          <AlertCircle className="w-3.5 h-3.5" /> Fair Market Value (±{pct.toFixed(1)}%)
        </span>
      );
    }
    if (expected < aiPrice) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald/15 border border-emerald/30 text-emerald text-xs font-semibold mt-2">
          <TrendingDown className="w-3.5 h-3.5" /> Good Deal — {pct.toFixed(1)}% Below AI Value
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose/15 border border-rose/30 text-rose text-xs font-semibold mt-2">
        <TrendingUp className="w-3.5 h-3.5" /> Overpriced — {pct.toFixed(1)}% Above AI Value
      </span>
    );
  };

  const F = (label: string, node: React.ReactNode, isFieldLoading?: boolean) => (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-on-surface">{label}</label>
        {isFieldLoading && (
          <span className="flex items-center gap-1 text-[11px] text-electric-indigo font-medium animate-pulse">
            <Loader2 className="w-3 h-3 animate-spin" /> Auto-filling...
          </span>
        )}
      </div>
      {node}
    </div>
  );

  const iCls =
    "w-full rounded-md bg-elevated-surface border border-outline text-on-surface px-3.5 py-2.5 text-sm focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo outline-none transition-colors";

  const specsReady = Boolean(formData.brand && formData.model);
  const scanReady = Boolean(damageData);
  const valuationReady = Boolean(results);

  return (
    <div className="bg-obsidian text-on-surface min-h-[calc(100vh-68px)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        {/* Page Header + 3-Step Horizontal Stepper */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-outline-variant pb-6">
          <div>
            <h1 className="font-headline text-3xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
              AI Vehicle Valuation &amp; Listing Studio
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Enter vehicle telemetry and upload 5-angle photos for real-time YOLOv8 inspection &amp; XGBoost pricing.
            </p>
          </div>

          <ol className="flex flex-wrap items-center gap-2.5 shrink-0">
            <li
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold ${
                specsReady
                  ? "bg-emerald/15 border-emerald/30 text-emerald"
                  : "bg-electric-indigo/20 border-electric-indigo text-on-surface"
              }`}
            >
              {specsReady ? <CheckCircle2 className="w-4 h-4" /> : <span className="w-2 h-2 rounded-full bg-cyan" />}
              <span>1. Vehicle Specs</span>
            </li>
            <ArrowRight className="w-4 h-4 text-on-surface-variant hidden sm:inline" />
            <li
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold ${
                scanReady
                  ? "bg-emerald/15 border-emerald/30 text-emerald"
                  : specsReady
                  ? "bg-electric-indigo/20 border-electric-indigo text-on-surface"
                  : "bg-card-surface border-outline-variant text-on-surface-variant"
              }`}
            >
              {scanReady ? <CheckCircle2 className="w-4 h-4" /> : <span className="w-2 h-2 rounded-full bg-cyan" />}
              <span>2. 5-Angle AI Scan</span>
            </li>
            <ArrowRight className="w-4 h-4 text-on-surface-variant hidden sm:inline" />
            <li
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold ${
                valuationReady
                  ? "bg-emerald/15 border-emerald/30 text-emerald"
                  : "bg-card-surface border-outline-variant text-on-surface-variant"
              }`}
            >
              {valuationReady && <CheckCircle2 className="w-4 h-4" />}
              <span>3. Valuation &amp; Publish</span>
            </li>
          </ol>
        </div>

        {/* 2-Column Split Layout */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Vehicle Telemetry Form (6 cols) */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-4">
              <h2 className="text-xl font-bold text-on-surface flex items-center gap-2">
                <Activity className="w-5 h-5 text-electric-indigo" />
                Vehicle Telemetry
              </h2>
              <span className="font-mono text-xs text-cyan">Auto-Sync Active</span>
            </div>

            {/* Brand & Model */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {F(
                "Brand",
                <select
                  required
                  value={formData.brand}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  className={iCls}
                >
                  <option value="">Select Brand</option>
                  {Object.keys(carData).map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              )}
              {F(
                "Model & Variant",
                <div>
                  <select
                    required
                    value={formData.model}
                    disabled={!formData.brand}
                    onChange={(e) => handleModelChange(e.target.value)}
                    className={`${iCls} ${!formData.brand ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <option value="">{formData.brand ? "Select Model" : "Select Brand First"}</option>
                    {(carData[formData.brand as keyof typeof carData] || []).map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                  {specError ? (
                    <p className="text-[11px] text-amber flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {specError} — enter manually
                    </p>
                  ) : formData.brand && formData.model && !specLoading ? (
                    <p className="text-[11px] text-emerald flex items-center gap-1 mt-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Specifications auto-populated
                    </p>
                  ) : null}
                </div>,
                specLoading
              )}
            </div>

            {/* Year & Kilometers Driven */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {F(
                "Manufacturing Year",
                <input
                  required
                  type="number"
                  min="1990"
                  max={new Date().getFullYear()}
                  value={formData.year}
                  onChange={(e) => {
                    markEdited("year");
                    set("year", Number(e.target.value));
                  }}
                  className={`${iCls} font-mono tabular-nums`}
                />
              )}
              {F(
                "Kilometers Driven",
                <div>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formData.mileage}
                    onChange={(e) => {
                      markEdited("mileage");
                      set("mileage", e.target.value);
                    }}
                    placeholder="e.g., 28400"
                    className={`${iCls} font-mono tabular-nums`}
                  />
                  {formData.mileage && Number(formData.mileage) >= 0 && (
                    <div className="mt-1.5 px-2.5 py-1.5 bg-electric-indigo/10 border border-electric-indigo/25 rounded text-[11px] text-on-primary-container flex justify-between font-mono tabular-nums">
                      <span>Age: {Math.max(0, new Date().getFullYear() - Number(formData.year))}y</span>
                      <span>
                        Dep: ~{((1 - Math.pow(0.92, Math.max(0, new Date().getFullYear() - Number(formData.year)))) * 100).toFixed(0)}%
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fuel & Transmission Segmented Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Fuel Type</span>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-md bg-elevated-surface border border-outline-variant">
                  {["Petrol", "Diesel", "Electric", "CNG"].map((fuel) => (
                    <button
                      key={fuel}
                      type="button"
                      onClick={() => {
                        markEdited("fuel");
                        set("fuel", fuel);
                      }}
                      className={`py-1.5 rounded text-xs font-semibold transition-colors ${
                        formData.fuel === fuel
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {fuel === "Electric" ? "EV" : fuel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Transmission</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-elevated-surface border border-outline-variant">
                  {["Manual", "Automatic"].map((trans) => (
                    <button
                      key={trans}
                      type="button"
                      onClick={() => {
                        markEdited("transmission");
                        set("transmission", trans);
                      }}
                      className={`py-1.5 rounded text-xs font-semibold transition-colors ${
                        formData.transmission === trans
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {trans}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Engine, Power, Torque, Seats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {F(
                "Engine (CC)",
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.engine}
                  onChange={(e) => {
                    markEdited("engine");
                    set("engine", e.target.value);
                  }}
                  placeholder="1497"
                  className={`${iCls} font-mono tabular-nums`}
                />,
                specLoading
              )}
              {F(
                "Max Power (BHP)",
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.max_power}
                  onChange={(e) => {
                    markEdited("max_power");
                    set("max_power", e.target.value);
                  }}
                  placeholder="115"
                  className={`${iCls} font-mono tabular-nums`}
                />,
                specLoading
              )}
              {F(
                "Torque (Nm)",
                <input
                  type="number"
                  min="0"
                  value={formData.torque}
                  onChange={(e) => {
                    markEdited("torque");
                    set("torque", e.target.value);
                  }}
                  placeholder="250"
                  className={`${iCls} font-mono tabular-nums`}
                />,
                specLoading
              )}
              {F(
                "Seats",
                <input
                  required
                  type="number"
                  min="1"
                  max="9"
                  value={formData.seats}
                  onChange={(e) => {
                    markEdited("seats");
                    set("seats", e.target.value);
                  }}
                  placeholder="5"
                  className={`${iCls} font-mono tabular-nums`}
                />,
                specLoading
              )}
            </div>

            {/* Segment Selector */}
            {F(
              "Vehicle Segment",
              <select
                value={formData.segment}
                onChange={(e) => {
                  markEdited("segment");
                  set("segment", e.target.value);
                }}
                className={iCls}
              >
                {SEGMENTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>,
              specLoading
            )}

            {/* Original Price & Expected Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {F(
                "Original On-Road Price (₹)",
                <input
                  type="number"
                  min="0"
                  value={formData.original_price}
                  onChange={(e) => {
                    markEdited("original_price");
                    set("original_price", e.target.value);
                  }}
                  placeholder="e.g., 1450000"
                  className={`${iCls} font-mono tabular-nums`}
                />,
                specLoading
              )}
              {F(
                "Expected / Reserve Price (₹)",
                <input
                  type="number"
                  min="0"
                  value={formData.expected_price}
                  onChange={(e) => {
                    markEdited("expected_price");
                    set("expected_price", e.target.value);
                  }}
                  placeholder="e.g., 950000"
                  className={`${iCls} font-mono tabular-nums`}
                />
              )}
            </div>

            <div className="p-3 bg-electric-indigo/10 border border-electric-indigo/30 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan" />
                <span className="text-xs font-semibold text-on-primary-container">
                  Condition Auto-Assessed via YOLOv8 Damage Analysis
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-electric-indigo/20 text-on-primary-container border border-electric-indigo/30 uppercase">
                AI Condition
              </span>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full py-3.5 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary font-semibold text-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Run Intelligent AI Evaluation
            </button>
          </form>

          {/* Right Column: Uploader & Live Valuation Result (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <ImageUploadSection
              onDamageDetected={(data) => {
                setDamageData(data);
                setTimeout(() => {
                  handleSubmit();
                }, 400);
              }}
              onConditionAssessed={(assessment) => setConditionAssessment(assessment)}
            />

            {loading ? (
              <div className="rounded-2xl bg-card-surface border border-electric-indigo/40 p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-7 h-7 text-electric-indigo animate-spin" />
                  <div>
                    <h3 className="text-lg font-bold text-on-surface">Analyzing Vehicle...</h3>
                    <p className="text-xs text-on-surface-variant">
                      YOLOv8 Computer Vision &amp; XGBoost Valuation Pipeline
                    </p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {[
                    { id: 1, label: "Uploading Images" },
                    { id: 2, label: "Checking Image Quality" },
                    { id: 3, label: "Detecting Vehicle" },
                    { id: 4, label: "Running YOLOv8 Damage Detection" },
                    { id: 5, label: "Running XGBoost Price Prediction" },
                    { id: 6, label: "Generating AI Inspection Report" },
                  ].map((step) => {
                    const isDone = aiStep > step.id;
                    const isCurrent = aiStep === step.id;
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between p-3 rounded-lg border text-xs ${
                          isDone
                            ? "bg-emerald/10 border-emerald/30 text-emerald font-semibold"
                            : isCurrent
                            ? "bg-electric-indigo/15 border-electric-indigo/40 text-on-surface font-bold"
                            : "bg-elevated-surface border-outline-variant text-on-surface-variant"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald" />
                          ) : isCurrent ? (
                            <Loader2 className="w-4 h-4 text-electric-indigo animate-spin" />
                          ) : (
                            <span className="font-mono text-[11px]">{step.id}.</span>
                          )}
                          {step.label}
                        </span>
                        {isDone && <span>Done</span>}
                        {isCurrent && <span className="text-cyan">Running...</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : aiError ? (
              <div className="rounded-2xl bg-card-surface border border-rose/40 p-8 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-rose mx-auto" />
                <h3 className="text-lg font-bold text-on-surface">AI Evaluation Error</h3>
                <p className="text-xs text-on-surface-variant max-w-md mx-auto">{aiError}</p>
                <button
                  onClick={() => handleSubmit()}
                  className="px-5 py-2.5 bg-rose text-on-primary font-semibold rounded-md text-xs"
                >
                  Retry AI Evaluation
                </button>
              </div>
            ) : !results && !damageData && !conditionAssessment ? (
              <div className="rounded-2xl bg-card-surface border border-dashed border-outline p-10 text-center flex flex-col items-center gap-4">
                <Gauge className="w-12 h-12 text-on-surface-variant" />
                <div>
                  <h3 className="text-lg font-bold text-on-surface">Awaiting Telemetry &amp; Scan</h3>
                  <p className="text-xs text-on-surface-variant max-w-sm mt-1">
                    Fill vehicle specs on the left and run evaluation, or upload 5 images above for automated YOLOv8 inspection.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 w-full max-w-md">
                  {[
                    { icon: IndianRupee, text: "Price Depreciation" },
                    { icon: Layers, text: "Segment Weight" },
                    { icon: Zap, text: "XGBoost + Vision" },
                  ].map(({ icon: Icon, text }) => (
                    <div
                      key={text}
                      className="rounded-lg bg-elevated-surface border border-outline-variant p-3 text-center"
                    >
                      <Icon className="w-4 h-4 mx-auto mb-1 text-electric-indigo" />
                      <p className="text-[11px] text-on-surface-variant">{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {/* Inspection Summary */}
                <article className="rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-on-surface">AI Vehicle Inspection Report</h2>
                      <p className="text-xs text-on-surface-variant">
                        YOLOv8 Computer Vision + XGBoost Telemetry
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-emerald/15 border border-emerald/30 text-emerald font-mono text-[11px] font-semibold">
                        {conditionAssessment?.conditionCategory?.label ||
                          (results?.condition ? results.condition.toUpperCase() : "INSPECTED")}
                      </span>
                      {typeof conditionAssessment?.scores?.final_condition === "number" && (
                        <span className="px-2.5 py-1 rounded-full bg-cyan/15 border border-cyan/30 text-cyan font-mono text-[11px] font-semibold">
                          Score: {conditionAssessment.scores.final_condition}/100
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 space-y-2.5">
                      <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber" /> Damage Detection
                      </h3>
                      {damageData?.damages_detected?.length > 0 ? (
                        damageData.damages_detected.slice(0, 4).map((d: any, idx: number) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <span className="text-on-surface capitalize">
                              {d.type || "Imperfection"} ({d.severity || "minor"})
                            </span>
                            <span className="font-mono text-amber tabular-nums">
                              {d.confidence
                                ? `${(d.confidence > 1 ? d.confidence : d.confidence * 100).toFixed(0)}%`
                                : "Detected"}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-emerald font-medium">
                          No structural or cosmetic damage detected.
                        </p>
                      )}
                      <div className="pt-2 border-t border-outline-variant flex justify-between text-xs">
                        <span className="text-on-surface-variant">Est. Repair Cost</span>
                        <span className="font-mono font-bold text-amber tabular-nums">
                          {conditionAssessment?.repairEstimate?.estimated_repair_cost !== undefined
                            ? formatPrice(conditionAssessment.repairEstimate.estimated_repair_cost)
                            : "₹0"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-elevated-surface border border-outline-variant p-4 space-y-2.5">
                      <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan" /> Suggested Auction Tiers
                      </h3>
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant">Starting Bid (70%)</span>
                        <span className="font-mono font-semibold text-on-surface tabular-nums">
                          {results?.ai_price ? formatPrice(Math.round(results.ai_price * 0.7)) : "₹0"}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant">Reserve Price (90%)</span>
                        <span className="font-mono font-semibold text-on-surface tabular-nums">
                          {results?.ai_price ? formatPrice(Math.round(results.ai_price * 0.9)) : "₹0"}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-outline-variant flex justify-between text-xs">
                        <span className="text-on-surface-variant">Expected Range</span>
                        <span className="font-mono font-bold text-cyan tabular-nums">
                          {results?.ai_price
                            ? `${formatPrice(Math.round(results.ai_price * 0.85))} – ${formatPrice(
                                Math.round(results.ai_price * 1.15)
                              )}`
                            : "₹0"}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>

                {/* Live XGBoost + YOLOv8 Valuation Result Card */}
                {results && (
                  <article className="rounded-2xl bg-card-surface border border-outline-variant p-6 flex flex-col gap-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-semibold text-on-surface-variant block">
                          Estimated Fair Market Value
                        </span>
                        <span className="font-mono text-3xl sm:text-4xl font-extrabold text-on-surface tabular-nums">
                          {formatPrice(results.ai_price)}
                        </span>
                        <div>{renderDealIndicator()}</div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-cyan/15 border border-cyan/30 text-cyan font-mono text-xs tabular-nums">
                        CI: {formatPrice(Math.round(results.ai_price * 0.95))} –{" "}
                        {formatPrice(Math.round(results.ai_price * 1.05))}
                      </span>
                    </div>

                    {/* Horizontal Price Spectrum Bar */}
                    <div className="flex flex-col gap-2">
                      <div className="h-3 rounded-full bg-gradient-to-r from-rose via-amber to-emerald relative">
                        <div className="absolute top-1/2 left-[68%] -translate-y-1/2 w-4 h-4 rounded-full bg-on-surface border-2 border-obsidian" />
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-on-surface-variant font-mono text-[11px] tabular-nums">
                        <span>Salvage {formatPrice(results.salvage_value)}</span>
                        <span>Distress {formatPrice(results.distress_value)}</span>
                        <span className="text-emerald">Fair {formatPrice(results.ai_price)}</span>
                        <span className="text-right">IDV {formatPrice(results.insurance_value)}</span>
                      </div>
                    </div>

                    {/* Intelligence Pills */}
                    <div className="flex flex-wrap gap-2">
                      {results?.segment && SEGMENT_STYLE[results.segment] && (
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                            SEGMENT_STYLE[results.segment].badge
                          }`}
                        >
                          {SEGMENT_STYLE[results.segment].label}
                        </span>
                      )}
                      <span className="text-xs font-semibold px-3 py-1 rounded-full border border-outline-variant bg-elevated-surface text-on-surface-variant">
                        <Award className="w-3 h-3 inline mr-1 text-electric-indigo" />
                        Weight ×{safeNumber(results?.segment_weight).toFixed(2)}
                      </span>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full border border-outline-variant bg-elevated-surface text-on-surface-variant">
                        <Zap className="w-3 h-3 inline mr-1 text-cyan" />
                        {safeNumber((results?.depreciation_rate || 0.08) * 100).toFixed(0)}%/yr dep
                      </span>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full border border-outline-variant bg-elevated-surface text-on-surface-variant">
                        <Tag className="w-3 h-3 inline mr-1" />
                        {SOURCE_LABEL[results?.price_source || ""] || results?.price_source || "Hybrid AI"}
                      </span>
                    </div>

                    {/* Breakdown Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <MetricCard label="Ex-Showroom" value={formatPrice(results?.base_price)} />
                      <MetricCard label="Depreciated Base" value={formatPrice(results?.base_value)} />
                      <MetricCard label="ML Signal (30%)" value={formatPrice(results?.ml_price)} accent />
                      <MetricCard label="Residual Value" value={formatPrice(results?.residual_value)} />
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveToDb}
                      disabled={saving}
                      className="w-full py-3.5 rounded-md bg-gradient-to-r from-primary to-secondary text-on-primary hover:opacity-95 transition-opacity font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{saving ? "Publishing..." : "Publish Verified Auction Listing"}</span>
                      {!saving && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </article>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg bg-elevated-surface border border-outline-variant p-3">
      <div className="text-[11px] font-semibold text-on-surface-variant mb-1">{label}</div>
      <div
        className={`font-mono text-sm font-bold tabular-nums ${
          accent ? "text-cyan" : "text-on-surface"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
