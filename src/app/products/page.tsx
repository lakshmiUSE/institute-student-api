'use client';

import { useState, useMemo } from 'react';
import Sidebar from '@/components/Sidebar';
import ProductGrid from '@/components/ProductGrid';
import { categories, products } from '@/data/products';

export default function ProductsPage() {
  const [activeCategory, setActiveCategory] = useState('all-products');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Filter by category
    if (activeCategory !== 'all-products') {
      filtered = filtered.filter((p) => p.category === activeCategory);
    }

    // Filter by price range
    if (minPrice) {
      filtered = filtered.filter((p) => p.price >= Number(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter((p) => p.price <= Number(maxPrice));
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      );
    }

    // Sort
    switch (sortBy) {
      case 'price-low-high':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-high-low':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        filtered.sort((a, b) => Number(b.id.replace('prod-', '')) - Number(a.id.replace('prod-', '')));
        break;
      default:
        // featured — keep original order
        break;
    }

    return filtered;
  }, [activeCategory, minPrice, maxPrice, sortBy, searchQuery]);

  const activeCategoryLabel = useMemo(() => {
    const cat = categories.find((c) => c.slug === activeCategory);
    return cat ? cat.label : 'All Products';
  }, [activeCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <div className="w-full shrink-0 lg:w-64">
          <Sidebar
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onMinPriceChange={setMinPrice}
            onMaxPriceChange={setMaxPrice}
            sortBy={sortBy}
            onSortByChange={setSortBy}
          />
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          <ProductGrid
            products={filteredProducts}
            categoryTitle={activeCategoryLabel}
            totalItems={filteredProducts.length}
          />
        </div>
      </div>
    </div>
  );
}
