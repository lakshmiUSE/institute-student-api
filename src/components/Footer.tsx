'use client';

import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-[#1a1a2e]">
      {/* Golden accent line */}
      <div className="h-1 w-full bg-gradient-to-r from-yellow-500 via-yellow-400 to-yellow-500" />

      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-2">
          {/* Left Column */}
          <div>
            {/* Logo */}
            <Link href="/" className="mb-5 inline-flex items-center gap-3">
              <div className="grid grid-cols-2 gap-1">
                <span className="block h-5 w-5 rounded-sm bg-pink-500" />
                <span className="block h-5 w-5 rounded-sm bg-yellow-400" />
                <span className="block h-5 w-5 rounded-sm bg-blue-500" />
                <span className="block h-5 w-5 rounded-sm bg-green-500" />
              </div>
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-white">TOYS</span>
                <span className="text-2xl tracking-[0.3em] text-white">ZONE</span>
              </div>
            </Link>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-400">
              India&apos;s trusted manufacturer, importer &amp; wholesaler of Toys &amp;
              Stationery.
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-400">
              We deal only with wholesalers and shopkeepers.
            </p>

            {/* Badges */}
            <div className="mt-5 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-800 px-4 py-2 text-xs font-semibold text-gray-300">
                🇮🇳 PAN India Supply
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-800 px-4 py-2 text-xs font-semibold text-gray-300">
                ✅ BIS Approved
              </span>
            </div>
          </div>

          {/* Right Column — Contact */}
          <div>
            <h3 className="mb-5 text-lg font-bold text-white">Contact Us</h3>

            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-2 text-gray-300">
                <span className="mt-0.5">📍</span>
                <span>
                  96-98, Ground Floor, Sarang Street, Near Crawford Market, Mumbai,
                  Maharashtra - 400003
                </span>
              </li>

              <li className="flex items-center gap-2">
                <span>📱</span>
                <a
                  href="tel:+917304470676"
                  className="text-green-400 transition hover:text-green-300"
                >
                  +91 73044 70676
                </a>
              </li>

              <li className="flex items-center gap-2">
                <span>📧</span>
                <a
                  href="mailto:toyszone1296@gmail.com"
                  className="text-green-400 transition hover:text-green-300"
                >
                  toyszone1296@gmail.com
                </a>
              </li>

              <li className="flex items-center gap-2">
                <span>📷</span>
                <a
                  href="https://instagram.com/toys.zone.76"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-400 transition hover:text-green-300"
                >
                  @toys.zone.76
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom copyright bar */}
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © 2026 TOYSZONE — Toys &amp; Stationery Wholesaler, Mumbai, Maharashtra. All
        rights reserved.
      </div>
    </footer>
  );
}
