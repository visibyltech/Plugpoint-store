import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, Phone, Search, ShieldCheck, Truck } from 'lucide-react';
import { BUSINESS_INFO, PRODUCT_CATEGORIES, formatNaira } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';

export function HomePage() {
  const { products } = useCatalog();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');

  const featuredProducts = products.filter((p) => p.active && p.featured).slice(0, 6);
  const flagship = featuredProducts[0] || products[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div className="bg-[#FAFAFA] text-[#111113]">
      {/* Section 1: Storefront Hero */}
      <section className="bg-[#0B0B0D] text-white border-b border-[#D4AF37]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Split: Value Proposition & Quick Search */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <img
                    src={BUSINESS_INFO.logoUrl}
                    alt={BUSINESS_INFO.name}
                    className="w-12 h-12 rounded-full object-cover border border-[#D4AF37]"
                  />
                  <div className="text-xs text-zinc-400">
                    <span className="text-[#D4AF37] font-semibold">Plugpoints and Accessories Ltd</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>19 Allen Avenue, Ikeja, Lagos</span>
                  </div>
                </div>

                <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-white text-balance">
                  Authentic Electronics &amp; Home Appliances Built for Nigerian Homes.
                </h1>

                <p className="text-base text-zinc-300 max-w-2xl leading-relaxed">
                  Shop original televisions, inverter refrigerators, air conditioners, stabilizers, blenders, and washing machines with genuine manufacturer warranties. Choose <strong className="text-white">Save to Buy</strong> installments, <strong className="text-white">Credably BNPL</strong> financing, or instant bank transfer.
                </p>

                {/* Hero Search & Primary CTAs */}
                <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 pt-1 max-w-xl">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Search TVs, fridges, AC, blenders, stabilizers..."
                      className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#16161A] border border-zinc-700 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Search Catalog
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-[#0B0B0D] text-sm font-semibold hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    Shop All Appliances
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/save-to-buy"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#D4AF37]/60 text-[#D4AF37] text-sm font-semibold hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    Start Save to Buy
                  </Link>
                  <Link
                    to="/checkout?mode=credably"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-300 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Pay Later with Credably
                  </Link>
                </div>
              </div>

              {/* Trust Summary Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-zinc-800/90 text-xs text-zinc-300">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-white">Verified Originals</div>
                    <div className="text-zinc-400">Official warranty on every unit</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-white">Lagos &amp; Nationwide</div>
                    <div className="text-zinc-400">Same-day dispatch or Ikeja pickup</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-white">3 Purchase Pathways</div>
                    <div className="text-zinc-400">Save to Buy, Credably &amp; Transfer</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Split: Flagship Showcase Card */}
            {flagship && (
              <div className="lg:col-span-5 flex">
                <Link
                  to={`/product/${flagship.slug}`}
                  className="group w-full bg-[#141417] border border-zinc-800 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#D4AF37]/60 transition-colors"
                >
                  <div className="aspect-[4/3] lg:flex-1 relative overflow-hidden bg-zinc-900">
                    <ProductImage
                      src={flagship.imageUrl}
                      alt={flagship.name}
                      category={flagship.category}
                      className="lg:h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#141417] via-[#141417]/50 to-transparent" />
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="text-xs text-[#D4AF37] font-medium">
                      Featured Flagship · {flagship.category}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white leading-snug">
                      {flagship.name}
                    </h2>
                    <div className="flex items-center justify-between pt-2">
                      <span className="font-mono text-lg font-semibold text-white tabular-nums">
                        {formatNaira(flagship.price)}
                      </span>
                      <span className="text-xs font-semibold text-[#D4AF37] inline-flex items-center gap-1">
                        View Specs
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Three Flexible Ways to Buy */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-zinc-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#9A7414]">Flexible Payment Options</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111113] mt-1">
              Three Transparent Ways to Own Your Appliances
            </h2>
          </div>
          <Link
            to="/save-to-buy"
            className="text-sm font-semibold text-[#111113] hover:text-[#9A7414] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Configure Save to Buy
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#9A7414]">01. Pay Small Small</div>
              <h3 className="font-display text-lg font-bold text-[#111113]">
                Save to Buy Installments
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Lock in any appliance and pay gradually via daily, weekly, or monthly bank transfers. Upload each receipt and track every kobo toward completion in your dashboard.
              </p>
            </div>
            <Link
              to="/save-to-buy"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors"
            >
              Start a Save to Buy Plan
            </Link>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#9A7414]">02. Instant Credit Financing</div>
              <h3 className="font-display text-lg font-bold text-[#111113]">
                Buy Now, Pay Later — Credably
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Apply seamlessly through Credably BNPL at checkout for 3, 6, or 12-month repayment plans. Instant eligibility review and direct Credably settlement without delays.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-[#111113] text-[#111113] text-xs font-semibold hover:bg-[#111113] hover:text-white transition-colors"
            >
              Shop for Credably BNPL
            </Link>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#9A7414]">03. Instant Full Payment</div>
              <h3 className="font-display text-lg font-bold text-[#111113]">
                Buy Now, Pay Now (Bank Transfer)
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Pay immediately into our verified Moniepoint MFB or Globus Bank accounts, upload your transfer receipt, and receive rapid verification and dispatch.
              </p>
            </div>
            <Link
              to="/cart"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-zinc-300 text-zinc-800 text-xs font-semibold hover:border-[#111113] transition-colors"
            >
              Go to Cart &amp; Checkout
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3: Featured Products + Category Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#9A7414]">Curated Inventory</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111113] mt-1">
              Featured Electronics &amp; Appliances
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-[#111113] hover:text-[#9A7414] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Browse All {products.length} Products
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Filter Jump Links */}
        <div className="flex flex-wrap items-center gap-2">
          {PRODUCT_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/shop?category=${encodeURIComponent(category)}`}
              className="px-3.5 py-2 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-[#D4AF37] hover:text-[#111113] transition-colors whitespace-nowrap shrink-0"
            >
              {category}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Section 4: Ikeja Showroom & Direct Support */}
      <section className="bg-[#111113] text-white border-t border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-semibold text-[#D4AF37]">Visit Our Lagos Showroom</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Inspect, Pick Up &amp; Verify in Person at Ikeja
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Every appliance sold online is backed by our physical retail showroom and service desk on Allen Avenue. Call our team for bulk corporate quotes, voltage stabilizer sizing, or AC installation guidance.
            </p>
          </div>
          <div className="lg:col-span-5 bg-[#18181C] border border-zinc-800 rounded-xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">Showroom Address</div>
                <div className="text-zinc-300">{BUSINESS_INFO.address}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white">Customer Care &amp; Sales</div>
                <a href={`tel:${BUSINESS_INFO.phone}`} className="text-[#D4AF37] font-mono">
                  {BUSINESS_INFO.phone}
                </a>
                <div className="text-xs text-zinc-400 mt-0.5">{BUSINESS_INFO.email}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
