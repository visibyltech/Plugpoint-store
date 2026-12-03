import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, MapPin, Phone, Search, ShieldCheck, Truck } from 'lucide-react';
import { BUSINESS_INFO, PRODUCT_CATEGORIES } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { products } = useCatalog();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const heroSlides = useMemo(
    () => [...activeProducts.filter((p) => p.featured), ...activeProducts.filter((p) => !p.featured)].filter((p) => p.imageUrl).slice(0, 6),
    [activeProducts]
  );
  const currentSlide = heroSlides[activeSlide];

  const newArrivals = useMemo(() => [...activeProducts].sort((a, b) => {
    const getTime = (value: unknown) => {
      if (!value) return 0;
      if (typeof value === 'string' || typeof value === 'number') return new Date(value).getTime() || 0;
      if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as {toDate: () => Date}).toDate === 'function') return (value as {toDate: () => Date}).toDate().getTime();
      return 0;
    };
    return getTime(b.createdAt) - getTime(a.createdAt);
  }).slice(0, 10), [activeProducts]);

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % heroSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const scrollRail = (id: string, direction: 'left' | 'right') => {
    document.getElementById(id)?.scrollBy({ left: direction === 'left' ? -420 : 420, behavior: 'smooth' });
  };

  const categoriesWithProducts = PRODUCT_CATEGORIES
    .map((category) => ({ category, items: activeProducts.filter((p) => p.category === category).slice(0, 12) }))
    .filter((group) => group.items.length > 0);

  return (
    <main className="bg-[#F8F8F6] text-[#171717]">
      <section className="relative isolate overflow-hidden bg-[#101012] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_45%,rgba(212,175,55,0.17),transparent_42%),linear-gradient(115deg,#101012_0%,#171719_58%,#24221a_100%)]" />
        {currentSlide && <div className="pointer-events-none absolute inset-y-0 right-0 z-0 w-[55%] sm:hidden"><img src={currentSlide.imageUrl} alt="" className="h-full w-full object-contain opacity-35" /><div className="absolute inset-0 bg-gradient-to-r from-[#101012] via-[#101012]/70 to-transparent" /></div>}
        <div className="mx-auto grid min-h-[390px] max-w-7xl grid-cols-1 items-center gap-4 px-5 py-8 sm:min-h-[420px] sm:grid-cols-[1.05fr_0.95fr] sm:px-8 sm:py-10 lg:px-10">
          <div className="relative z-10 max-w-xl">
            <div className="mb-5 flex items-center gap-3">
              <img src={BUSINESS_INFO.logoUrl} alt={BUSINESS_INFO.name} className="h-10 w-10 rounded-full border border-[#D4AF37]/70 object-cover sm:h-11 sm:w-11" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#E7C85F] sm:text-xs">Plugpoints &amp; Accessories Ltd</p>
                <p className="mt-0.5 text-[11px] text-zinc-400">Ikeja, Lagos · Delivery across Nigeria</p>
              </div>
            </div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E7C85F]">Electronics. Appliances. Flexible payments.</p>
            <h1 className="max-w-[540px] font-display text-[2.35rem] font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.65rem]">
              Better living starts <span className="text-[#E7C85F]">at home.</span>
            </h1>
            <p className="mt-4 max-w-md text-[13px] leading-6 text-zinc-300 sm:text-sm">
              Shop quality home appliances and electronics. Pay in full, save gradually, or choose Buy Now Pay Later.
            </p>
            <form onSubmit={handleSearch} className="mt-5 flex max-w-lg gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input value={heroSearch} onChange={(e) => setHeroSearch(e.target.value)} type="search" placeholder="Search products..." className="h-11 w-full rounded-lg border border-white/15 bg-white px-3 pl-9 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-[#D4AF37]" />
              </div>
              <button type="submit" className="h-11 shrink-0 rounded-lg bg-[#D9B63F] px-4 text-xs font-bold text-[#171717] transition hover:bg-[#E8CC6A] sm:px-5 sm:text-sm">Search</button>
            </form>
            <div className="mt-4 flex items-center gap-3">
              <Link to="/shop" className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-xs font-bold text-zinc-900 transition hover:bg-zinc-200">Shop all products <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/save-to-buy" className="text-xs font-semibold text-[#E7C85F] hover:text-white">Explore flexible payments</Link>
            </div>
          </div>

          <div className="relative hidden h-[290px] items-center justify-center sm:flex lg:h-[330px]">
            {currentSlide && (
              <Link to={`/product/${currentSlide.slug}`} key={currentSlide.id} className="relative flex h-[270px] w-full max-w-[440px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/30">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.12),transparent_65%)]" />
                <img src={currentSlide.imageUrl} alt={currentSlide.name} className="relative z-10 max-h-full max-w-full object-contain drop-shadow-2xl" />
                <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between rounded-xl border border-white/10 bg-black/65 px-3 py-2 backdrop-blur">
                  <div className="min-w-0"><p className="text-[9px] uppercase tracking-[0.16em] text-[#E7C85F]">Featured selection</p><p className="truncate text-xs font-semibold text-white">{currentSlide.name}</p></div>
                  <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[#E7C85F]" />
                </div>
              </Link>
            )}
            {heroSlides.length > 1 && <div className="absolute bottom-0 flex items-center gap-1.5">{heroSlides.map((slide, index) => <button key={slide.id} type="button" onClick={() => setActiveSlide(index)} aria-label={`Show product ${index + 1}`} className={`h-1.5 rounded-full transition-all ${index === activeSlide ? 'w-6 bg-[#E7C85F]' : 'w-1.5 bg-white/40'}`} />)}</div>}
          </div>
          {heroSlides.length > 1 && <div className="absolute bottom-3 right-5 flex gap-1.5 sm:hidden">{heroSlides.map((slide, index) => <button key={slide.id} type="button" onClick={() => setActiveSlide(index)} aria-label={`Show product ${index + 1}`} className={`h-1.5 rounded-full ${index === activeSlide ? 'w-6 bg-[#E7C85F]' : 'w-1.5 bg-white/40'}`} />)}</div>}
        </div>
      </section>

      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-2 px-4 py-4 sm:gap-6 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-[#A27A17]" /><div><p className="text-[10px] font-bold sm:text-xs">Quality products</p><p className="hidden text-[11px] text-zinc-500 sm:block">Carefully selected</p></div></div>
          <div className="flex items-center gap-2 sm:gap-3"><Truck className="h-5 w-5 shrink-0 text-[#A27A17]" /><div><p className="text-[10px] font-bold sm:text-xs">Nationwide delivery</p><p className="hidden text-[11px] text-zinc-500 sm:block">Across Nigeria</p></div></div>
          <div className="flex items-center gap-2 sm:gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-[#A27A17]" /><div><p className="text-[10px] font-bold sm:text-xs">Flexible payments</p><p className="hidden text-[11px] text-zinc-500 sm:block">Pay now or over time</p></div></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-5 pt-8 sm:px-8 sm:pt-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#967314]">Just landed</p><h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">New arrivals</h2></div>
          <Link to="/shop" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#80600F] sm:text-xs">View all <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div id="new-arrivals-rail" className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {newArrivals.map((product) => <div key={product.id} className="w-[158px] shrink-0 snap-start sm:w-[190px]"><ProductCard product={product} /></div>)}
        </div>
      </section>

      {categoriesWithProducts.map(({ category, items }, index) => {
        const railId = `category-rail-${index}`;
        return (
          <section key={category} className="mx-auto max-w-7xl px-4 pb-6 pt-4 sm:px-8">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#967314]">Shop by category</p><h2 className="mt-1 font-display text-lg font-bold sm:text-xl">{category}</h2></div>
              <div className="flex items-center gap-2">
                <Link to={`/shop?category=${encodeURIComponent(category)}`} className="text-[10px] font-bold text-[#80600F] sm:text-xs">See all</Link>
                <button type="button" onClick={() => scrollRail(railId, 'left')} aria-label={`Scroll ${category} left`} className="rounded-full border border-zinc-200 bg-white p-1.5 hover:border-[#D4AF37]"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => scrollRail(railId, 'right')} aria-label={`Scroll ${category} right`} className="rounded-full border border-zinc-200 bg-white p-1.5 hover:border-[#D4AF37]"><ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            <div id={railId} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {items.map((product) => <div key={product.id} className="w-[158px] shrink-0 snap-start sm:w-[190px]"><ProductCard product={product} /></div>)}
            </div>
          </section>
        );
      })}

      <section className="mt-5 bg-[#111113] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-7 sm:grid-cols-2 sm:items-center sm:px-8">
          <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#E7C85F]">Visit our showroom</p><h2 className="mt-1 font-display text-xl font-bold">See it. Love it. Take it home.</h2><p className="mt-2 text-xs text-zinc-300">Visit Plugpoints on Allen Avenue, Ikeja, for product advice and delivery support.</p></div>
          <div className="flex flex-wrap gap-4 text-xs text-zinc-200 sm:justify-end"><span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[#E7C85F]" />{BUSINESS_INFO.address}</span><a href={`tel:${BUSINESS_INFO.phone}`} className="inline-flex items-center gap-2 font-semibold text-[#E7C85F]"><Phone className="h-4 w-4" />{BUSINESS_INFO.phone}</a></div>
        </div>
      </section>
    </main>
  );
}
