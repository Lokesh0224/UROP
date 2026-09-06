import React from 'react';
import { PlusCircle, Filter, ArrowUpDown, XCircle, MapPin } from 'lucide-react';
import { LocationFilters } from '../types';

interface LeftSidebarProps {
  onOpenAddModal: () => void;
  filters: LocationFilters;
  onFilterChange: (filters: LocationFilters) => void;
  sortBy: 'upvotes' | 'newest';
  onSortChange: (sortBy: 'upvotes' | 'newest') => void;
  locationTree: Record<string, Record<string, Record<string, Record<string, string[]>>>>;
}

export const DashboardFiltersSidebar: React.FC<LeftSidebarProps> = ({
  onOpenAddModal,
  filters,
  onFilterChange,
  sortBy,
  onSortChange,
  locationTree,
}) => {
  // Cascading options derived from locationTree
  const countries = Object.keys(locationTree || {});
  
  const states = filters.country && locationTree[filters.country]
    ? Object.keys(locationTree[filters.country])
    : [];

  const districts = filters.country && filters.state && locationTree[filters.country]?.[filters.state]
    ? Object.keys(locationTree[filters.country][filters.state])
    : [];

  const cities = filters.country && filters.state && filters.district && locationTree[filters.country]?.[filters.state]?.[filters.district]
    ? Object.keys(locationTree[filters.country][filters.state][filters.district])
    : [];

  const localities = filters.country && filters.state && filters.district && filters.city && locationTree[filters.country]?.[filters.state]?.[filters.district]?.[filters.city]
    ? locationTree[filters.country][filters.state][filters.district][filters.city]
    : [];

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = e.target.value;
    onFilterChange({
      country,
      state: '',
      district: '',
      city: '',
      locality: '',
    });
  };

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const state = e.target.value;
    onFilterChange({
      ...filters,
      state,
      district: '',
      city: '',
      locality: '',
    });
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const district = e.target.value;
    onFilterChange({
      ...filters,
      district,
      city: '',
      locality: '',
    });
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const city = e.target.value;
    onFilterChange({
      ...filters,
      city,
      locality: '',
    });
  };

  const handleLocalityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      locality: e.target.value,
    });
  };

  const clearFilters = () => {
    onFilterChange({
      country: '',
      state: '',
      district: '',
      city: '',
      locality: '',
    });
  };

  const hasActiveFilter = !!(filters.country || filters.state || filters.district || filters.city || filters.locality);

  return (
    <aside className="w-full lg:w-72 space-y-6">
      {/* 1. Add Issue Button */}
      <button
        onClick={onOpenAddModal}
        className="w-full py-3.5 px-4 bg-[#5D866C] hover:bg-[#4A6E57] text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center space-x-2 border border-[#4A6E57] transform hover:-translate-y-0.5 active:translate-y-0"
      >
        <PlusCircle className="w-5 h-5" />
        <span>Add Issue</span>
      </button>

      {/* 2. Cascading Location Dropdown Filters */}
      <div className="bg-[#E6D8C3] p-5 rounded-2xl border border-[#C2A68C] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#C2A68C]">
          <div className="flex items-center space-x-2 text-[#2B2B28] font-bold text-sm">
            <Filter className="w-4 h-4 text-[#5D866C]" />
            <span>Location Filters</span>
          </div>
          {hasActiveFilter && (
            <button
              onClick={clearFilters}
              className="text-xs text-[#5D866C] hover:text-[#4A6E57] flex items-center gap-1 font-semibold"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {/* Country */}
          <div>
            <label className="block text-xs font-semibold text-[#6B6B65] mb-1">Country</label>
            <select
              value={filters.country}
              onChange={handleCountryChange}
              className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-3 py-2 text-sm text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C]"
            >
              <option value="">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* State */}
          <div>
            <label className="block text-xs font-semibold text-[#6B6B65] mb-1">State / Region</label>
            <select
              value={filters.state}
              onChange={handleStateChange}
              disabled={!filters.country}
              className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-3 py-2 text-sm text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">All States</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-xs font-semibold text-[#6B6B65] mb-1">District</label>
            <select
              value={filters.district}
              onChange={handleDistrictChange}
              disabled={!filters.state}
              className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-3 py-2 text-sm text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* City */}
          <div>
            <label className="block text-xs font-semibold text-[#6B6B65] mb-1">City</label>
            <select
              value={filters.city}
              onChange={handleCityChange}
              disabled={!filters.district}
              className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-3 py-2 text-sm text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">All Cities</option>
              {cities.map((ci) => (
                <option key={ci} value={ci}>
                  {ci}
                </option>
              ))}
            </select>
          </div>

          {/* Locality */}
          <div>
            <label className="block text-xs font-semibold text-[#6B6B65] mb-1">Locality</label>
            <select
              value={filters.locality}
              onChange={handleLocalityChange}
              disabled={!filters.city}
              className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-3 py-2 text-sm text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">All Localities</option>
              {localities.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 3. Sorting Section */}
      <div className="bg-[#E6D8C3] p-5 rounded-2xl border border-[#C2A68C] shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-[#2B2B28] font-bold text-sm border-b border-[#C2A68C] pb-2">
          <ArrowUpDown className="w-4 h-4 text-[#5D866C]" />
          <span>Sort Issues</span>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#F5F5F0] p-1 rounded-xl border border-[#C2A68C]">
          <button
            onClick={() => onSortChange('upvotes')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              sortBy === 'upvotes'
                ? 'bg-[#5D866C] text-white shadow-sm'
                : 'text-[#6B6B65] hover:text-[#2B2B28]'
            }`}
          >
            Most Upvoted
          </button>

          <button
            onClick={() => onSortChange('newest')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              sortBy === 'newest'
                ? 'bg-[#5D866C] text-white shadow-sm'
                : 'text-[#6B6B65] hover:text-[#2B2B28]'
            }`}
          >
            Newest Date
          </button>
        </div>
      </div>
    </aside>
  );
};
