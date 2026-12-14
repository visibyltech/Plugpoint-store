import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BANK_ACCOUNTS, BUSINESS_INFO, PRODUCT_CATEGORIES } from '../types/store';

export function Footer() {
  return (
    <footer className="bg-[#0B0B0D] text-zinc-300 border-t border-[#D4AF37]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Showroom */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={BUSINESS_INFO.logoUrl}
              alt={BUSINESS_INFO.name}
              className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]/70"
            />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                {BUSINESS_INFO.name}
              </h3>
              <p className="text-xs text-[#D4AF37]">Powering Your Everyday Needs</p>
            </div>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Authorized Nigerian retail destination for genuine televisions, refrigerators, air conditioners, stabilizers, blenders, and home appliances.
          </p>
          <div className="space-y-2 text-xs text-zinc-300 pt-1">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <span>{BUSINESS_INFO.address}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <a href={`tel:${BUSINESS_INFO.phone}`} className="hover:text-[#D4AF37] transition-colors">
                {BUSINESS_INFO.phone}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="hover:text-[#D4AF37] transition-colors break-all"
              >
                {BUSINESS_INFO.email}
              </a>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-white">Product Categories</h4>
          <ul className="grid grid-cols-1 gap-2 text-xs text-zinc-400">
            {PRODUCT_CATEGORIES.map((category) => (
              <li key={category}>
                <Link
                  to={`/shop?category=${encodeURIComponent(category)}`}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Navigation & Purchase Modes */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-white">Customer &amp; Checkout</h4>
          <ul className="space-y-2 text-xs text-zinc-400">
            <li>
              <Link to="/shop" className="hover:text-[#D4AF37] transition-colors">
                All Electronics &amp; Appliances
              </Link>
            </li>
            <li>
              <Link to="/save-to-buy" className="hover:text-[#D4AF37] transition-colors">
                Save to Buy (Pay Small Small)
              </Link>
            </li>
            <li>
              <Link to="/checkout?mode=credably" className="hover:text-[#D4AF37] transition-colors">
                Buy Now, Pay Later
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-[#D4AF37] transition-colors">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/account" className="hover:text-[#D4AF37] transition-colors">
                Customer Dashboard &amp; Order Tracking
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-[#D4AF37] transition-colors">
                Merchant Admin Portal
              </Link>
            </li>
          </ul>
        </div>

        {/* Official Bank Accounts */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-white">Official Business Accounts</h4>
          <div className="space-y-3">
            {BANK_ACCOUNTS.map((acct) => (
              <div
                key={acct.id}
                className="p-3 rounded-lg bg-[#141417] border border-zinc-800 space-y-1 text-xs"
              >
                <div className="text-[#D4AF37] font-semibold">{acct.bankName}</div>
                <div className="text-white font-medium">{acct.accountName}</div>
                <div className="font-mono text-sm text-zinc-200 tabular-nums">
                  {acct.accountNumber}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800/80 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} {BUSINESS_INFO.name}. All rights reserved.</span>
          <span>19 Allen Avenue, Ikeja, Lagos, Nigeria</span>
        </div>
      </div>
    
      <div className="mt-6 border-t border-white/10 pt-4 text-center text-[11px] text-slate-500">Proudly developed by <a href="https://visibyltechnologies.biz" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-400 transition-colors hover:text-white">Visibyl Technologies</a></div>
</footer>
  );
}
