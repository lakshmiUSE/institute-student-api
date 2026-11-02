'use client';

import React from 'react';

interface Category {
  id: string;
  label: string;
  slug: string;
}

interface SidebarProps {
  categories: Category[];
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
  minPrice: string;
  maxPrice: string;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  sortBy: string;
  onSortByChange: (value: string) => void;
}

const categoryEmojis: Record<string, string> = {
  all: '🎯',
  'remote-control': '🚗',
  dolls: '🎎',
  'action-figures': '🦸',
  'board-games': '🎲',
  puzzles: '🧩',
  'soft-toys': '🧸',
  vehicles: '🚙',
  educational: '📚',
  outdoor: '⚽',
  musical: '🎵',
};

export default function Sidebar({
  categories,
  activeCategory,
  onCategoryChange,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  sortBy,
  onSortByChange,
}: SidebarProps) {
  return (
    <aside className="w-full rounded-xl border border-gray-200 bg-white p-4 space-y-4">
      {/* Categories Section */}
      <div className="rounded-lg border border-gray-100 p-3">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
            Categories
          </h3>
          <svg
            className="h-4 w-4 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        <ul className="space-y-1">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.slug;
            const emoji = categoryEmojis[cat.slug] || '•';
            return (
              <li key={cat.id}>
                <button
                  onClick={() => onCategoryChange(cat.slug)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-green-500 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="mr-2 text-xs">{isActive ? emoji : '•'}</span>
                  {cat.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Price Section */}
      <div className="rounded-lg border border-gray-100 p-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-3">
          Price (₹/Piece)
        </h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400"
          />
          <span className="text-gray-400 font-medium">–</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400"
          />
        </div>
      </div>

      {/* Sort By Section */}
      <div className="rounded-lg border border-gray-100 p-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-3">
          Sort By
        </h3>
        <select
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400 cursor-pointer"
        >
          <option value="featured">Featured</option>
          <option value="price-low-high">Price Low to High</option>
          <option value="price-high-low">Price High to Low</option>
          <option value="newest">Newest</option>
        </select>
      </div>
    </aside>
  );
}
