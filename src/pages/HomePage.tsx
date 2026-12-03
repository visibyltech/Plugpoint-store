import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import { BUSINESS_INFO, PRODUCT_CATEGORIES } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { products } = useCatalog();
  const [activeSlide, setActiveSlide] = useState(0);
  const activeProducts = useMemo(() => products.filter(p => p.active), [products]);
  const heroSlides = useMemo(() => [...activeProducts.filter(p => p.featured), ...activeProducts.filter(p => !p.featured)].filter(p => p.imageUrl).slice(0, 6), [activeProducts]);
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
    const timer = window.setInterval(() => setActiveSlide(current => (current + 1) % heroSlides.length), 4500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const scrollRail = (id: string, direction: 'left' | 'right') => {
    document.getElementById(id)?.scrollBy({ left: direction === 'left' ? -360 : 360, behavior: 'smooth' });
  };

  const categoriesWithProducts = PRODUCT_CATEGORIES.map(category => ({
    category,
    items: activeProducts.filter(p => p.category === category).slice(0, 12),
  })).filter(group => group.items.length > 0);

  return (
    <main className="bg-[#F8F8F6] text-[#171717]">
      <section className="relative isolate overflow-hidden bg-[#101012] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_45%,rgba(212,175,55,0.14),transparent_38%),linear-gradient(115deg,#101012_0%,#171719_62%,#24221a_100%)]" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-5 px-5 py-7 sm:min-h-[370px] sm:grid-cols-[1.05fr_0.95fr] sm:gap-8 sm:px-8 sm:py-9 lg:px-10">
          <div className="relative z-10 max-w-xl">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.22em] text-[#E7C85F] sm:text-[11px]">Plugpoints &amp; Accessories Ltd · Ikeja, Lagos</p>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-300 sm:text-xs">Electronics · Home appliances · Flexible payments</p>
            <h1 className="max-w-[440px] font-display text-[2rem] font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.45rem]">
              Bring home <span className="text-[#E7C85F]">better living.</span>
            </h1>
            <p className="mt-3 max-w-[350px] text-[12px] leading-5 text-zinc-300 sm:mt-4 sm:text-sm sm:leading-6">
              Shop quality appliances and electronics. Pay in full, save little by little, or choose Credably Buy Now Pay Later.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link to="/shop" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D9B63F] px-4 text-xs font-bold text-[#171717] transition hover:bg-[#E8CC6A] sm:h-11 sm:px-5 sm:text-sm">Explore the store <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/save-to-buy" className="inline-flex h-10 items-center rounded-lg border border-white/25 bg-white/5 px-3.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:h-11 sm:px-4 sm:text-sm">Save to Buy</Link>
            </div>
          </div>
          <div className="relative z-0 flex min-h-[175px] w-full flex-col items-center justify-center sm:min-h-[270px]">
            {currentSlide && (
              <Link to={`/product/${currentSlide.slug}`} key={currentSlide.id} aria-label={`View ${currentSlide.name}`} className="flex h-[175px] w-full items-center justify-center sm:h-[270px]">
                <img src={currentSlide.imageUrl} alt={currentSlide.name} className="h-full w-full object-contain object-center" />
              </Link>
            )}
            {heroSlides.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-2" aria-label="Featured product slideshow">
                {heroSlides.map((slide, index) => (
                  <button key={slide.id} type="button" onClick={() => setActiveSlide(index)} aria-label={`Show featured product ${index + 1}`} aria-current={index === activeSlide ? 'true' : undefined} className={`h-1.5 rounded-full transition-all ${index === activeSlide ? 'w-6 bg-[#E7C85F]' : 'w-1.5 bg-white/40 hover:bg-white/70'}`} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-2 px-4 py-3.5 sm:gap-6 sm:px-8 sm:py-4">
          <div className="flex items-center gap-2 sm:gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-[#A27A17]" /><p className="text-[9px] font-bold sm:text-xs">Quality products</p></div>
          <div className="flex items-center gap-2 sm:gap-3"><Truck className="h-5 w-5 shrink-0 text-[#A27A17]" /><p className="text-[9px] font-bold sm:text-xs">Nationwide delivery</p></div>
          <div className="flex items-center gap-2 sm:gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-[#A27A17]" /><p className="text-[9px] font-bold sm:text-xs">Flexible payments</p></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-4 pt-7 sm:px-8 sm:pt-9">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div><p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#967314]">Fresh picks</p><h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">New arrivals</h2></div>
          <Link to="/shop" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#80600F] sm:text-xs">View all <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div id="new-arrivals-rail" className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {newArrivals.map(product => <div key={product.id} className="w-[116px] shrink-0 snap-start sm:w-[158px]"><ProductCard product={product} /></div>)}
        </div>
      </section>

      {categoriesWithProducts.map(({category, items}, index) => {
        const railId = `category-rail-${index}`;
        return (
          <section key={category} className="mx-auto max-w-7xl px-4 pb-5 pt-3 sm:px-8">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#967314]">Shop by category</p><h2 className="mt-1 font-display text-lg font-bold sm:text-xl">{category}</h2></div>
              <div className="flex items-center gap-1.5">
                <Link to={`/shop?category=${encodeURIComponent(category)}`} className="mr-1 text-[10px] font-bold text-[#80600F] sm:text-xs">See all</Link>
                <button type="button" onClick={() => scrollRail(railId, 'left')} aria-label={`Scroll ${category} left`} className="rounded-full border border-zinc-200 bg-white p-1.5 hover:border-[#D4AF37]"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => scrollRail(railId, 'right')} aria-label={`Scroll ${category} right`} className="rounded-full border border-zinc-200 bg-white p-1.5 hover:border-[#D4AF37]"><ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            <div id={railId} className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {items.map(product => <div key={product.id} className="w-[116px] shrink-0 snap-start sm:w-[158px]"><ProductCard product={product} /></div>)}
            </div>
          </section>
        );
      })}

      <section className="mt-4 bg-[#111113] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-7 sm:grid-cols-2 sm:items-center sm:px-8">
          <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#E7C85F]">Visit our showroom</p><h2 className="mt-1 font-display text-xl font-bold">See it. Love it. Take it home.</h2><p className="mt-2 text-xs text-zinc-300">Visit Plugpoints on Allen Avenue, Ikeja, for product advice and delivery support.</p></div>
          <div className="flex flex-wrap gap-4 text-xs text-zinc-200 sm:justify-end"><span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[#E7C85F]" />{BUSINESS_INFO.address}</span><a href={`tel:${BUSINESS_INFO.phone}`} className="inline-flex items-center gap-2 font-semibold text-[#E7C85F]"><Phone className="h-4 w-4" />{BUSINESS_INFO.phone}</a></div>
        </div>
      </section>
    </main>
  );
}
