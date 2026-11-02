'use client';

import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#e91e8c]">
      {/* Polka dot pattern overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(190, 20, 110, 0.45) 1.5px, transparent 1.5px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Large yellow circle decoration */}
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-yellow-400/30 md:-bottom-32 md:-right-32 md:h-[28rem] md:w-[28rem]" />

      <div className="relative mx-auto max-w-7xl px-6 py-16 md:py-24">
        {/* Yellow badge */}
        <span className="mb-6 inline-block rounded-full bg-yellow-400 px-5 py-1.5 text-xs font-bold uppercase tracking-wide text-gray-900">
          Wholesale Only · PAN India
        </span>

        {/* Heading */}
        <h1 className="max-w-2xl font-serif text-4xl leading-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
          Stock your shop
          <br />
          with{' '}
          <span className="italic text-yellow-300">1000+ toys.</span>
        </h1>

        {/* Subtitle */}
        <div className="mt-6 max-w-xl space-y-1 text-base text-white/90 md:text-lg">
          <p>Manufacturer, importer &amp; wholesaler.</p>
          <p>Trade prices by the carton, delivered</p>
          <p>anywhere in India.</p>
        </div>

        {/* CTA button */}
        <Link
          href="/products"
          className="mt-8 inline-block rounded-full bg-[#1a1a2e] px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-[#2a2a44]"
        >
          Browse the range →
        </Link>

        {/* Bottom badges */}
        <div className="mt-10 flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-1.5 text-xs font-semibold text-white">
            🏭 Manufacturer
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-1.5 text-xs font-semibold text-white">
            🇮🇳 PAN India
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-1.5 text-xs font-semibold text-white">
            ✅ BIS Approved
          </span>
        </div>

        {/* Trade notice */}
        <p className="mt-4 text-sm font-medium text-[#1a1a2e]">
          Trade only — we don&apos;t sell 1 or 2 pieces.
        </p>
      </div>
    </section>
  );
}
