import { Search, LayoutGrid, List } from 'lucide-react';

interface FiltersProps {
  yearFilter: string;
  mileageFilter: string;
  sortBy: string;
  fuelFilter?: string;
  goodDealOnly?: boolean;
  localQuery?: string;
  viewMode?: 'grid' | 'list';
  onYearChange: (year: string) => void;
  onMileageChange: (mileage: string) => void;
  onSortChange: (sort: string) => void;
  onFuelChange?: (fuel: string) => void;
  onGoodDealChange?: (checked: boolean) => void;
  onLocalQueryChange?: (q: string) => void;
  onViewModeChange?: (mode: 'grid' | 'list') => void;
}

const FUEL_PILLS = ['All', 'Petrol', 'Diesel', 'Electric', 'CNG'];

function Filters({
  yearFilter,
  mileageFilter,
  sortBy,
  fuelFilter = 'All',
  goodDealOnly = false,
  localQuery = '',
  viewMode = 'grid',
  onYearChange,
  onMileageChange,
  onSortChange,
  onFuelChange,
  onGoodDealChange,
  onLocalQueryChange,
  onViewModeChange,
}: FiltersProps) {
  return (
    <section className="rounded-2xl bg-elevated-surface border border-outline-variant p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {onLocalQueryChange && (
          <div className="relative flex items-center w-60">
            <Search className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none" />
            <input
              type="search"
              placeholder="Filter model, city, brand..."
              value={localQuery}
              onChange={(e) => onLocalQueryChange(e.target.value)}
              className="w-full rounded-md bg-card-surface border border-outline text-on-surface placeholder-on-surface-variant pl-9 pr-3 py-2 text-sm focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none"
            />
          </div>
        )}

        <select
          aria-label="Year filter"
          value={yearFilter}
          onChange={(e) => onYearChange(e.target.value)}
          className="rounded-md bg-card-surface border border-outline text-on-surface px-3 py-2 text-xs font-semibold focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none"
        >
          <option value="">All Years</option>
          <option value="2024">2024</option>
          <option value="2023">2023</option>
          <option value="2022">2022</option>
          <option value="2021">2021</option>
          <option value="2020">2020</option>
          <option value="2019">2019</option>
          <option value="2018">2018</option>
          <option value="older">2017 &amp; Older</option>
        </select>

        <select
          aria-label="Max Mileage"
          value={mileageFilter}
          onChange={(e) => onMileageChange(e.target.value)}
          className="rounded-md bg-card-surface border border-outline text-on-surface px-3 py-2 text-xs font-semibold focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none"
        >
          <option value="">All Mileage</option>
          <option value="0-50000">0 - 50,000 km</option>
          <option value="50000-100000">50,000 - 100,000 km</option>
          <option value="100000-150000">100,000 - 150,000 km</option>
          <option value="150000+">150,000+ km</option>
        </select>

        {onFuelChange && (
          <div
            className="flex items-center gap-1 p-1 rounded-md bg-card-surface border border-outline-variant"
            role="group"
            aria-label="Fuel Type"
          >
            {FUEL_PILLS.map((fuel) => {
              const active = fuelFilter === fuel;
              return (
                <button
                  key={fuel}
                  type="button"
                  onClick={() => onFuelChange(fuel)}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {fuel === 'Electric' ? 'EV' : fuel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {onGoodDealChange && (
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-card-surface border border-outline-variant cursor-pointer">
            <input
              type="checkbox"
              checked={goodDealOnly}
              onChange={(e) => onGoodDealChange(e.target.checked)}
              className="rounded bg-elevated-surface border-outline text-emerald focus:ring-emerald"
            />
            <span className="text-xs font-semibold text-emerald">Good Deal Only</span>
          </label>
        )}

        <select
          aria-label="Sort auctions"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="rounded-md bg-card-surface border border-outline text-on-surface px-3 py-2 text-xs font-semibold focus:border-electric-indigo focus:ring-1 focus:ring-electric-indigo focus:outline-none"
        >
          <option value="latest">Sort: Latest</option>
          <option value="year-desc">Year (Newest)</option>
          <option value="year-asc">Year (Oldest)</option>
          <option value="mileage-asc">Mileage (Low to High)</option>
          <option value="mileage-desc">Mileage (High to Low)</option>
        </select>

        {onViewModeChange && (
          <div className="flex items-center rounded-md bg-card-surface border border-outline-variant p-0.5">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => onViewModeChange('grid')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => onViewModeChange('list')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'list'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default Filters;
