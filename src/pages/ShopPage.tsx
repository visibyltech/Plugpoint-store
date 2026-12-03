import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/ProductCard';

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';

export function ShopPage() {
  const { products, loading } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get('category') || 'All';
  const urlSearch = searchParams.get('search') || '';

  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [searchQuery, setSearchQuery] = useState<string>(urlSearch);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [saveToBuyOnly, setSaveToBuyOnly] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(urlCategory);
  }, [urlCategory]);

  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(products.filter((p) => p.active).map((p) => p.brand)));
    return ['All', ...unique.sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => (selectedCategory === 'All' ? true : p.category === selectedCategory))
      .filter((p) => (selectedBrand === 'All' ? true : p.brand === selectedBrand))
      .filter((p) => (inStockOnly ? p.stock > 0 : true))
      .filter((p) => (saveToBuyOnly ? p.saveToBuyEligible : true))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [products, selectedCategory, selectedBrand, inStockOnly, saveToBuyOnly, searchQuery, sortBy]);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    const next = new URLSearchParams(searchParams);
    if (category === 'All') next.delete('category');
    else next.set('category', category);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSelectedCategory('All');
    setSelectedBrand('All');
    setSearchQuery('');
    setInStockOnly(false);
    setSaveToBuyOnly(false);
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#9A7414]">Plugpoints Catalog</p>
            <h1 className="font-display text-3xl font-bold text-[#111113] mt-1">
              Shop Electronics &amp; Appliances
            </h1>
          </div>
          <p className="text-sm text-zinc-600 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product, brand, or SKU..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-zinc-300 text-sm text-[#111113] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                aria-label="Filter by Brand"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm text-[#111113] bg-white focus:outline-none focus:border-[#D4AF37]"
              >
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand === 'All' ? 'All Brands' : brand}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort Products"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm text-[#111113] bg-white focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Interactive Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => handleCategoryChange('All')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#111113] text-[#D4AF37]'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              All Categories
            </button>
            {PRODUCT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#111113] text-[#D4AF37]'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Additional Quick Toggles */}
          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-700 pt-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-500">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Options:
            </span>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-zinc-300 accent-[#D4AF37]"
              />
              In Stock Only
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToBuyOnly}
                onChange={(e) => setSaveToBuyOnly(e.target.checked)}
                className="rounded border-zinc-300 accent-[#D4AF37]"
              />
              Save to Buy Eligible
            </label>
          </div>
        </div>

        {/* Product Grid */}
        {loading && products.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-zinc-200 rounded-xl h-96 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#111113]">
              No matching appliances found
            </h2>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Try clearing your search or selecting another appliance category.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="px-5 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
