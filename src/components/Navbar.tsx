'use client';

import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-[#1a1a2e] shadow-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="grid grid-cols-2 gap-0.5">
            <span className="block h-3.5 w-3.5 rounded-sm bg-pink-500" />
            <span className="block h-3.5 w-3.5 rounded-sm bg-yellow-400" />
            <span className="block h-3.5 w-3.5 rounded-sm bg-blue-500" />
            <span className="block h-3.5 w-3.5 rounded-sm bg-green-500" />
          </div>
          <div className="flex items-baseline">
            <span className="text-xl font-bold text-white">TOYS</span>
            <span className="text-xl tracking-[0.25em] text-white">ZONE</span>
          </div>
        </Link>

        {/* Search Bar */}
        <div className="relative mx-6 hidden max-w-md flex-1 lg:block">
          <input
            type="text"
            placeholder="Search by item number, na..."
            className="w-full rounded-full bg-gray-700/80 py-2 pl-10 pr-4 text-sm text-gray-200 placeholder-gray-400 outline-none focus:ring-2 focus:ring-pink-500"
          />
          <svg
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
            />
          </svg>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button className="hidden items-center gap-1.5 rounded-full bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 xl:flex">
            <span>🎥</span>
            Request Video Call
          </button>

          <button className="hidden items-center gap-1.5 rounded-full bg-[#22c55e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-green-600 lg:flex">
            <span>💬</span>
            Join WhatsApp Group
          </button>

          <button className="flex items-center gap-1.5 rounded-full bg-[#22c55e] px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-600">
            <span>💬</span>
            WhatsApp
          </button>

          <button className="flex items-center gap-1.5 rounded-full border border-gray-600 bg-gray-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-gray-700">
            <span>📞</span>
            Contact
          </button>

          <button className="hidden items-center gap-1.5 rounded-full border border-gray-600 bg-gray-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-gray-700 sm:flex">
            <span>📋</span>
            Order List
          </button>
        </div>
      </div>
    </nav>
  );
}
