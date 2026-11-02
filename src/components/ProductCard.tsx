'use client';

import React from 'react';

export interface Product {
  id: string;
  name: string;
  code: string;
  price: number;
  image: string;
  setOf: number | null;
  hasCartonPrice: boolean;
  category: string;
}

interface ProductCardProps {
  product: Product;
}

const toyEmojis = ['🚗', '🧸', '🎲', '🪀', '🎯', '🚀', '🦖', '🎪', '🤖', '🎠'];

function getToyEmoji(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return toyEmojis[Math.abs(hash) % toyEmojis.length];
}

export default function ProductCard({ product }: ProductCardProps) {
  const emoji = getToyEmoji(product.id);
  const addLabel = product.setOf ? `+ ADD ${product.setOf}` : '+ ADD';

  return (
    <div className="relative flex rounded-2xl border-2 border-pink-500 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Set Of Badge - Top Left */}
      {product.setOf && (
        <span className="absolute top-2 left-2 z-10 rounded-full bg-pink-500 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow">
          Set of {product.setOf}
        </span>
      )}

      {/* Dot - Top Right */}
      <span className="absolute top-2.5 right-2.5 z-10 h-2.5 w-2.5 rounded-full bg-pink-500" />

      {/* Image Area - Left */}
      <div className="relative flex w-[55%] items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
        <div className="flex flex-col items-center justify-center gap-1">
          <span className="text-5xl drop-shadow-sm">{emoji}</span>
          <span className="mt-1 text-[10px] font-medium text-gray-400 text-center leading-tight line-clamp-2 max-w-[100px]">
            {product.name}
          </span>
        </div>
      </div>

      {/* Info Area - Right */}
      <div className="flex w-[45%] flex-col justify-between py-3 pr-3 pl-1">
        <div className="space-y-1.5">
          {/* Product Code */}
          <p className="text-sm font-bold text-gray-800 tracking-wide">{product.code}</p>

          {/* Price */}
          <div>
            <p className="text-2xl font-extrabold text-gray-900">₹{product.price}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
              Per Piece
            </p>
          </div>

          {/* Carton Price Note */}
          {product.hasCartonPrice && (
            <p className="text-[10px] leading-tight text-orange-500 font-medium">
              🔥 Click to see carton price
            </p>
          )}
        </div>

        {/* Add Button */}
        <button className="mt-3 w-full rounded-full bg-pink-500 px-3 py-2 text-xs font-bold text-white shadow-sm transition-colors duration-150 hover:bg-pink-600 active:bg-pink-700">
          {addLabel}
        </button>
      </div>
    </div>
  );
}
