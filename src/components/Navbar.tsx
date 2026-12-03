import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BUSINESS_INFO } from '../types/store';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const { totalItems } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
      isActive
        ? 'text-[#D4AF37] border-[#D4AF37]'
        : 'text-zinc-300 border-transparent hover:text-white hover:border-[#D4AF37]/50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0D]/95 backdrop-blur-md border-b border-[#D4AF37]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Mark (single-line wordmark) */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
        >
          <img
            src={BUSINESS_INFO.logoUrl}
            alt={BUSINESS_INFO.name}
            className="w-9 h-9 rounded-full object-cover border border-[#D4AF37]/70"
          />
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Plugpoints
          </span>
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/save-to-buy" className={navLinkClass}>
            Save to Buy
          </NavLink>
          <NavLink to="/account" className={navLinkClass}>
            Account
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            Admin
          </NavLink>
        </nav>

        {/* Zone 3: 1 primary action (Cart) + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/cart"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold hover:bg-[#E5C354] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart ({totalItems})</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          className="md:hidden bg-[#111113] border-t border-zinc-800 px-4 py-4 flex flex-col gap-3"
          aria-label="Mobile Navigation"
        >
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Home
          </NavLink>
          <NavLink
            to="/shop"
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Shop
          </NavLink>
          <NavLink
            to="/save-to-buy"
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Save to Buy
          </NavLink>
          <NavLink
            to="/account"
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Account
          </NavLink>
          <NavLink
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Admin
          </NavLink>
        </nav>
      )}
    </header>
  );
}
