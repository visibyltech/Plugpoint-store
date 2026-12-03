import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X, Search, ArrowRight } from 'lucide-react';
import { BUSINESS_INFO } from '../types/store';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const { totalItems } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(query.trim() ? `/shop?search=${encodeURIComponent(query.trim())}` : '/shop');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${isActive ? 'text-[#D4AF37] border-[#D4AF37]' : 'text-zinc-300 border-transparent hover:text-white hover:border-[#D4AF37]/50'}`;

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0D]/[0.98] backdrop-blur-md border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-3">
        <Link to="/" onClick={() => { setMobileOpen(false); setSearchOpen(false); }} className="flex items-center gap-3 whitespace-nowrap shrink-0 rounded-lg">
          <img src={BUSINESS_INFO.logoUrl} alt={BUSINESS_INFO.name} className="w-10 h-10 rounded-full object-cover border border-[#D4AF37]/70" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">Plugpoints</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          <NavLink to="/" end className={navLinkClass}>Home</NavLink>
          <NavLink to="/shop" className={navLinkClass}>Shop</NavLink>
          <NavLink to="/save-to-buy" className={navLinkClass}>Save to Buy</NavLink>
          <NavLink to="/account" className={navLinkClass}>Account</NavLink>
          <NavLink to="/admin" className={navLinkClass}>Admin</NavLink>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button type="button" onClick={() => { setSearchOpen(v => !v); setMobileOpen(false); }} aria-label={searchOpen ? 'Close search' : 'Search products'} className={`p-2.5 rounded-full transition-colors ${searchOpen ? 'bg-[#D4AF37] text-[#111113]' : 'text-zinc-200 hover:bg-white/10 hover:text-white'}`}>
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
          <Link to="/cart" onClick={() => { setMobileOpen(false); setSearchOpen(false); }} className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs sm:text-sm font-bold hover:bg-[#E5C354] transition-colors whitespace-nowrap">
            <ShoppingBag className="w-4 h-4" /><span>Cart ({totalItems})</span>
          </Link>
          <button type="button" onClick={() => { setMobileOpen(v => !v); setSearchOpen(false); }} className="md:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800" aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-white/10 bg-[#111113] px-4 py-3 sm:px-6">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-2xl items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search TVs, fridges, fans..." className="h-11 w-full rounded-lg border border-white/10 bg-white px-3 pl-9 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#D4AF37]" />
            </div>
            <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-sm font-bold text-[#111113]">Search <ArrowRight className="h-4 w-4" /></button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <nav className="md:hidden bg-[#111113] border-t border-zinc-800 px-4 py-4 flex flex-col gap-2" aria-label="Mobile Navigation">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800">Home</NavLink>
          <NavLink to="/shop" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800">Shop</NavLink>
          <NavLink to="/save-to-buy" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800">Save to Buy</NavLink>
          <NavLink to="/account" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800">Account</NavLink>
          <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800">Admin</NavLink>
        </nav>
      )}
    </header>
  );
}
