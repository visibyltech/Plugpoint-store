import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, MapPin, Phone, Search, ShieldCheck, Truck } from 'lucide-react';
import { BUSINESS_INFO, PRODUCT_CATEGORIES, formatNaira } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { products } = useCatalog();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const heroSlides = useMemo(
    () => [...activeProducts.filter((p) => p.featured), ...activeProducts.filter((p) => !p.featured)].slice(0, 6),
    [activeProducts]
  );
  const currentSlide = heroSlides[activeSlide];
  const featuredProducts = activeProducts.filter((p) => p.featured).slice(0, 10);

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % heroSlides.length), 4800);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const scrollRail = (id: string, direction: 'left' | 'right') => {
    document.getElementById(id)?.scrollBy({ left: direction === 'left' ? -620 : 620, behavior: 'smooth' });
  };

  const categoriesWithProducts = PRODUCT_CATEGORIES
    .map((category) => ({ category, items: activeProducts.filter((p) => p.category === category).slice(0, 10) }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="bg-[#FAFAFA] text-[#111113]">
      <section className="relative isolate overflow-hidden bg-[#09090B] text-white">
        {currentSlide && (
          <div
            key={currentSlide.id}
            className="absolute inset-0 -z-20 bg-cover bg-center transition-opacity duration-700"
            style={{ backgroundImage: `url("${currentSlide.imageUrl}")` }}
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#08080A] via-[#08080A]/95 to-[#08080A]/35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#08080A]/70 via-transparent to-[#08080A]/10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="min-h-[310px] sm:min-h-[350px] lg:min-h-[365px] flex items-center">
            <div className="max-w-2xl w-full space-y-5">
              <div className="flex items-center gap-3">
                <img src={BUSINESS_INFO.logoUrl} alt={BUSINESS_INFO.name} className="w-10 h-10 rounded-full object-cover border border-[#D4AF37]" />
                <div className="text-[11px] sm:text-xs text-zinc-300">
                  <div className="text-[#E4C35B] font-semibold tracking-wide">PLUGPOINTS &amp; ACCESSORIES LTD</div>
                  <div className="mt-0.5">19 Allen Avenue, Ikeja, Lagos</div>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-black/35 px-3 py-1.5 text-[10px] sm:text-xs text-[#F2D77A] font-semibold tracking-[0.12em] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" /> Quality appliances. Flexible ways to pay.
              </div>
              <h1 className="font-display text-[clamp(2rem,4.5vw,3.6rem)] font-bold leading-[1.04] tracking-tight text-white text-balance">
                Upgrade your home. <span className="text-[#E4C35B]">Pay your way.</span>
              </h1>
              <p className="max-w-xl text-sm sm:text-base text-zinc-200 leading-relaxed">
                Discover trusted electronics and home appliances, with the freedom to pay in full, save gradually, or apply for Credably Buy Now Pay Later.
              </p>
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input value={heroSearch} onChange={(e) => setHeroSearch(e.target.value)} type="search" placeholder="What are you looking for today?" className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-[#111113] text-sm placeholder:text-zinc-500 border border-white/70 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]" />
                </div>
                <button type="submit" className="px-5 py-3 rounded-xl bg-[#D4AF37] text-[#111113] text-sm font-bold hover:bg-[#E8CB68] transition-colors">Explore products</button>
              </form>
              <div className="flex flex-wrap gap-3 pt-0.5">
                <Link to="/shop" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#111113] text-xs sm:text-sm font-bold hover:bg-zinc-200 transition-colors">Shop collection <ArrowRight className="w-4 h-4" /></Link>
                <Link to="/save-to-buy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#D4AF37]/70 bg-black/30 text-[#F2D77A] text-xs sm:text-sm font-semibold hover:bg-[#D4AF37]/15 transition-colors">Explore Save to Buy</Link>
              </div>
            </div>
          </div>
          {currentSlide && (
            <div className="absolute right-5 bottom-5 sm:right-8 sm:bottom-7 flex items-center gap-2 rounded-xl border border-white/15 bg-black/45 backdrop-blur-md px-3 py-2.5 max-w-[230px] sm:max-w-[280px]">
              <div className="w-12 h-12 rounded-lg bg-white overflow-hidden shrink-0">
                <img src={currentSlide.imageUrl} alt={currentSlide.name} className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-widest text-[#E4C35B]">Featured product</div>
                <div className="text-xs font-semibold text-white truncate">{currentSlide.name}</div>
                <div className="text-xs text-zinc-200 font-mono">{formatNaira(currentSlide.price)}</div>
              </div>
              <Link to={`/product/${currentSlide.slug}`} aria-label={`View ${currentSlide.name}`} className="text-[#E4C35B]"><ArrowRight className="w-4 h-4" /></Link>
            </div>
          )}
          {heroSlides.length > 1 && (
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {heroSlides.map((slide, index) => (
                <button key={slide.id} type="button" onClick={() => setActiveSlide(index)} aria-label={`Show hero slide ${index + 1}`} className={`h-1.5 rounded-full transition-all ${index === activeSlide ? 'w-7 bg-[#E4C35B]' : 'w-1.5 bg-white/50 hover:bg-white'}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="flex items-center gap-3"><ShieldCheck className="w-5 h-5 text-[#A27A17]" /><div><div className="text-xs font-bold">Quality you can trust</div><div className="text-[11px] text-zinc-500">Carefully selected appliances</div></div></div>
          <div className="flex items-center gap-3"><Truck className="w-5 h-5 text-[#A27A17]" /><div><div className="text-xs font-bold">Delivery across Nigeria</div><div className="text-[11px] text-zinc-500">Choose delivery or Ikeja pickup</div></div></div>
          <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#A27A17]" /><div><div className="text-xs font-bold">Three ways to pay</div><div className="text-[11px] text-zinc-500">Pay now, Save to Buy or Credably</div></div></div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A7414]">Shop the collection</p><h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Find your next favourite</h2></div>
          <Link to="/shop" className="text-xs sm:text-sm font-bold text-[#80600F] inline-flex items-center gap-1 whitespace-nowrap">View all <ArrowRight className="w-4 h-4" /></Link>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {PRODUCT_CATEGORIES.map((category) => <Link key={category} to={`/shop?category=${encodeURIComponent(category)}`} className="shrink-0 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:border-[#D4AF37] hover:bg-[#FFF9E8]">{category}</Link>)}
        </div>
      </section>

      {featuredProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A7414]">Handpicked for you</p><h2 className="font-display text-xl sm:text-2xl font-bold mt-1">Featured products</h2></div>
            <div className="flex items-center gap-2"><button type="button" onClick={() => scrollRail('featured-rail', 'left')} aria-label="Scroll featured products left" className="p-2 rounded-full border border-zinc-200 bg-white hover:border-[#D4AF37]"><ChevronLeft className="w-4 h-4" /></button><button type="button" onClick={() => scrollRail('featured-rail', 'right')} aria-label="Scroll featured products right" className="p-2 rounded-full border border-zinc-200 bg-white hover:border-[#D4AF37]"><ChevronRight className="w-4 h-4" /></button></div>
          </div>
          <div id="featured-rail" className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3">
            {featuredProducts.map((product) => <div key={product.id} className="w-[245px] sm:w-[270px] shrink-0 snap-start"><ProductCard product={product} /></div>)}
          </div>
        </section>
      )}

      {categoriesWithProducts.map(({ category, items }, index) => {
        const railId = `category-rail-${index}`;
        return (
          <section key={category} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-9">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A7414]">Explore category</p><h2 className="font-display text-xl sm:text-2xl font-bold mt-1">{category}</h2></div>
              <div className="flex items-center gap-2"><Link to={`/shop?category=${encodeURIComponent(category)}`} className="text-xs font-bold text-[#80600F] mr-1">See all</Link><button type="button" onClick={() => scrollRail(railId, 'left')} aria-label={`Scroll ${category} left`} className="p-2 rounded-full border border-zinc-200 bg-white hover:border-[#D4AF37]"><ChevronLeft className="w-4 h-4" /></button><button type="button" onClick={() => scrollRail(railId, 'right')} aria-label={`Scroll ${category} right`} className="p-2 rounded-full border border-zinc-200 bg-white hover:border-[#D4AF37]"><ChevronRight className="w-4 h-4" /></button></div>
            </div>
            <div id={railId} className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3">
              {items.map((product) => <div key={product.id} className="w-[245px] sm:w-[270px] shrink-0 snap-start"><ProductCard product={product} /></div>)}
            </div>
          </section>
        );
      })}

      <section className="bg-[#101012] text-white mt-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E4C35B]">Visit our showroom</p><h2 className="font-display text-2xl font-bold mt-1">See it. Love it. Take it home.</h2><p className="text-sm text-zinc-300 mt-2">Visit Plugpoints on Allen Avenue, Ikeja, or speak with our team for product advice and delivery support.</p></div>
          <div className="flex flex-col sm:flex-row gap-4 sm:justify-end text-sm"><div className="flex items-center gap-2 text-zinc-200"><MapPin className="w-4 h-4 text-[#E4C35B]" />{BUSINESS_INFO.address}</div><a href={`tel:${BUSINESS_INFO.phone}`} className="flex items-center gap-2 text-[#E4C35B] font-semibold"><Phone className="w-4 h-4" />{BUSINESS_INFO.phone}</a></div>
        </div>
      </section>
    </div>
  );
}
