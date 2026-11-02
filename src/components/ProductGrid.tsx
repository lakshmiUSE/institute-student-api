'use client';

import React from 'react';
import ProductCard, { Product } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  categoryTitle: string;
  totalItems: number;
}

export default function ProductGrid({ products, categoryTitle, totalItems }: ProductGridProps) {
  return (
    <section className="w-full">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold uppercase tracking-wide text-gray-800">
          {categoryTitle}
        </h2>
        <span className="rounded-full border border-gray-300 bg-white px-3.5 py-1 text-xs font-semibold text-gray-600 shadow-sm">
          {totalItems} Items
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 py-16 text-center">
          <span className="text-4xl mb-3">🧸</span>
          <p className="text-sm font-medium text-gray-400">No products found</p>
        </div>
      )}
    </section>
  );
}
