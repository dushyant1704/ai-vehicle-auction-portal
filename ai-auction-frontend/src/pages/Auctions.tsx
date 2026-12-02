import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import VehicleCard from "../components/VehicleCard";
import Filters from "../components/Filters";
import { SkeletonCard, NoVehicles } from "../components/Loader";
import { RefreshCcw, AlertTriangle } from "lucide-react";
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
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

function Auctions() {
  const [searchParams] = useSearchParams();
  const rawSearchQuery = searchParams.get("q") || "";

  // States
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination State
  const [page, setPage] = useState(1);
  const [totalVehicles, setTotalVehicles] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  // Filter States
  const [yearFilter, setYearFilter] = useState("");
  const [mileageFilter, setMileageFilter] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [fuelFilter, setFuelFilter] = useState("All");
  const [goodDealOnly, setGoodDealOnly] = useState(false);
  const [localQuery, setLocalQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Debounce API Triggers
  const debouncedSearch = useDebounce(rawSearchQuery, 300);
  const debouncedYear = useDebounce(yearFilter, 300);
  const debouncedMileage = useDebounce(mileageFilter, 300);
  const debouncedSort = useDebounce(sortBy, 300);

  const cancelTokenSource = useRef<AbortController | null>(null);

  const fetchWithRetry = async (url: string, retries = 2): Promise<any> => {
    try {
      if (cancelTokenSource.current) {
        cancelTokenSource.current.abort();
      }
      const controller = new AbortController();
      cancelTokenSource.current = controller;

      const response = await fetch(`http://localhost:5000${url}`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return { data: await response.json() };
    } catch (err: any) {
      if (err.name === "AbortError") throw err;

      if (retries > 0) {
        await new Promise((res) => setTimeout(res, 1000));
        return fetchWithRetry(url, retries - 1);
      }
      throw err;
    }
  };

  const loadVehicles = useCallback(
    async (isLoadMore = false) => {
      try {
        if (!isLoadMore) {
          setLoading(true);
          setError(null);
        } else {
          setIsFetchingMore(true);
        }

        const params = new URLSearchParams({
          limit: "20",
          page: isLoadMore ? (page + 1).toString() : "1",
        });

        if (debouncedSearch) params.append("search", debouncedSearch);
        if (debouncedYear) params.append("year", debouncedYear);
        if (debouncedSort) params.append("sortBy", debouncedSort);

        if (debouncedMileage) {
          if (debouncedMileage === "0-50000") {
            params.append("minMileage", "0");
            params.append("maxMileage", "50000");
          } else if (debouncedMileage === "50000-100000") {
            params.append("minMileage", "50001");
            params.append("maxMileage", "100000");
          } else if (debouncedMileage === "100000-150000") {
            params.append("minMileage", "100001");
            params.append("maxMileage", "150000");
          } else if (debouncedMileage === "150000+") {
            params.append("minMileage", "150001");
          }
        }

        const res = await fetchWithRetry(`/api/vehicles?${params.toString()}`);

        const payloadVehicles = res.data.vehicles || [];
        const payloadTotal = res.data.total || 0;

        const formattedData = Array.isArray(payloadVehicles)
          ? payloadVehicles.map((v: any) => ({
              ...v,
              images: Array.isArray(v.images)
                ? v.images.map((img: any) =>
                    typeof img === "string" ? { url: img } : img
                  )
                : [],
            }))
          : [];

        if (isLoadMore) {
          setVehicles((prev) => {
            const existingIds = new Set(prev.map((p) => p._id));
            const newUnique = formattedData.filter(
              (d: any) => !existingIds.has(d._id)
            );
            return [...prev, ...newUnique];
          });
          setPage((prev) => prev + 1);
        } else {
          setVehicles(formattedData);
          setPage(1);
        }

        setTotalVehicles(payloadTotal);
        setHasMore(formattedData.length === 20);
        setError(null);
      } catch (err: any) {
        if (err.name === "AbortError") return;

        setError(
          err.code === "ECONNABORTED"
            ? "Connection timed out. The server took too long to respond."
            : "Failed to load vehicles from the database."
        );
      } finally {
        if (!isLoadMore) setLoading(false);
        setIsFetchingMore(false);
      }
    },
    [debouncedSearch, debouncedYear, debouncedMileage, debouncedSort, page]
  );

  useEffect(() => {
    setPage(1);
    loadVehicles(false);
    return () => {
      if (cancelTokenSource.current) {
        cancelTokenSource.current.abort();
      }
    };
  }, [debouncedSearch, debouncedYear, debouncedMileage, debouncedSort]);

  const displayedVehicles = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (q) {
        const hay = `${v.brand} ${v.model} ${v.location || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (fuelFilter !== "All") {
        if ((v.fuel || "").toLowerCase() !== fuelFilter.toLowerCase()) return false;
      }
      if (goodDealOnly) {
        const mp = getSmartMarketPrice(v);
        if (!mp || !v.price || v.price >= mp * 0.95) return false;
      }
      return true;
    });
  }, [vehicles, localQuery, fuelFilter, goodDealOnly]);

  const ErrorStateUI = () => (
    <div className="flex flex-col items-center justify-center py-16 rounded-2xl bg-card-surface border border-rose/30 shadow-2xl mx-auto my-12 text-center max-w-2xl px-6">
      <div className="w-16 h-16 bg-rose/10 rounded-full flex items-center justify-center mb-6 border border-rose/25">
        <AlertTriangle className="w-8 h-8 text-rose" />
      </div>
      <h3 className="text-2xl font-bold tracking-tight mb-3 text-on-surface">
        Connection Interrupted
      </h3>
      <p className="mb-8 max-w-md text-on-surface-variant">
        {error} We attempted to reconnect automatically but failed.
      </p>
      <button
        onClick={() => loadVehicles(false)}
        className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-primary to-secondary text-on-primary font-semibold rounded-md transition-opacity hover:opacity-95"
      >
        <RefreshCcw className="w-5 h-5" /> Retry Connection
      </button>
    </div>
  );

  return (
    <div className="bg-obsidian min-h-[calc(100vh-68px)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        {/* Page Title + Live Count */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-3xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
              Live Auctions Marketplace
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              {totalVehicles > 0
                ? `${totalVehicles.toLocaleString("en-IN")} verified vehicles with YOLOv8 damage scans & XGBoost market pricing.`
                : "Discover and bid on AI-verified repossessed vehicles."}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card-surface border border-outline-variant">
            <span className="w-2 h-2 rounded-full bg-emerald animate-pulse" aria-hidden="true" />
            <span className="font-mono text-xs font-medium text-on-surface tabular-nums">
              WebSocket Feed Active
            </span>
          </div>
        </div>

        <Filters
          yearFilter={yearFilter}
          mileageFilter={mileageFilter}
          sortBy={sortBy}
          fuelFilter={fuelFilter}
          goodDealOnly={goodDealOnly}
          localQuery={localQuery}
          viewMode={viewMode}
          onYearChange={setYearFilter}
          onMileageChange={setMileageFilter}
          onSortChange={setSortBy}
          onFuelChange={setFuelFilter}
          onGoodDealChange={setGoodDealOnly}
          onLocalQueryChange={setLocalQuery}
          onViewModeChange={setViewMode}
        />

        {debouncedSearch && (
          <div className="flex items-center justify-between text-sm text-on-surface-variant">
            <span>
              Search results for <strong className="text-on-surface">"{debouncedSearch}"</strong> (
              {displayedVehicles.length} shown)
            </span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error && vehicles.length === 0 ? (
          <ErrorStateUI />
        ) : displayedVehicles.length === 0 ? (
          <NoVehicles />
        ) : (
          <>
            <section
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
                  : "flex flex-col gap-5"
              }
            >
              {displayedVehicles.map((vehicle) => (
                <VehicleCard key={vehicle._id} vehicle={vehicle} viewMode={viewMode} />
              ))}
            </section>

            {error && vehicles.length > 0 && (
              <div className="bg-rose/10 border border-rose/30 text-rose p-4 rounded-xl flex justify-between items-center">
                <span>{error}</span>
                <button
                  onClick={() => loadVehicles(true)}
                  className="px-4 py-2 bg-rose/20 hover:bg-rose/30 rounded-md text-sm font-semibold transition-colors"
                >
                  Retry Load More
                </button>
              </div>
            )}

            {hasMore && !error && (
              <div className="flex justify-center pb-8">
                <button
                  onClick={() => loadVehicles(true)}
                  disabled={isFetchingMore}
                  className="px-8 py-3 font-semibold rounded-md bg-card-surface border border-outline text-on-surface hover:bg-surface-container-high transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
                >
                  {isFetchingMore ? (
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                  ) : (
                    <span className="font-mono text-base leading-none">+</span>
                  )}
                  {isFetchingMore ? "Loading..." : "Load 20 More Vehicles"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Auctions;
