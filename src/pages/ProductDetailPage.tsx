import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, Minus, Plus, ShieldCheck, ShoppingBag, Truck, Wallet, ArrowRight } from 'lucide-react';
import { BUSINESS_INFO, formatNaira } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { ProductImage } from '../components/ProductImage';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { getProductBySlugOrId } = useCatalog();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const product = slug ? getProductBySlugOrId(slug) : undefined;

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#111113]">Product Not Found</h1>
        <p className="text-sm text-zinc-600">
          The product you requested may have been updated or moved.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    addItem(product, quantity);
    navigate('/checkout?mode=buy_now');
  };

  const handleCredably = () => {
    addItem(product, quantity);
    navigate('/checkout?mode=credably');
  };

  const handleSaveToBuy = () => {
    navigate(`/checkout?mode=save_to_buy&productId=${encodeURIComponent(product.id)}&qty=${quantity}`);
  };

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Link to="/shop" className="hover:text-[#111113] inline-flex items-center gap-1 font-medium">
            <ArrowLeft className="w-3.5 h-3.5" />
            Shop
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[#111113]">
            {product.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-800 font-medium truncate">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Product Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="aspect-[4/3] bg-zinc-100">
              <ProductImage src={product.imageUrl} alt={product.name} category={product.category} />
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2 border-b border-zinc-100 pb-5">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-[#9A7414]">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>SKU: {product.sku}</span>
                <span aria-hidden="true">·</span>
                <span className={product.stock > 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                  {product.stock > 0 ? `${product.stock} Units Available` : 'Out of Stock'}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111113] leading-tight">
                {product.name}
              </h1>

              <p className="text-sm text-zinc-600 leading-relaxed">{product.shortDescription}</p>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold text-[#111113] tabular-nums">
                {formatNaira(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="font-mono text-base text-zinc-400 line-through tabular-nums">
                  {formatNaira(product.compareAtPrice)}
                </span>
              )}
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-zinc-700">Quantity</span>
              <div className="inline-flex items-center border border-zinc-300 rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-zinc-700 hover:bg-zinc-100 rounded-l-lg cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 font-mono text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 99, q + 1))}
                  className="p-2.5 text-zinc-700 hover:bg-zinc-100 rounded-r-lg cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-xs text-zinc-500 font-mono tabular-nums">
                Total: {formatNaira(product.price * quantity)}
              </span>
            </div>

            {/* All Three Purchase Pathways */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleAddToCart}
                  className="px-3 py-3 rounded-xl bg-[#111113] text-white text-xs sm:text-sm font-bold hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  {addedFeedback ? <Check className="w-4 h-4 text-[#D4AF37]" /> : <ShoppingBag className="w-4 h-4" />}
                  {addedFeedback ? 'Added' : 'Add to Cart'}
                </button>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleBuyNow}
                  className="px-3 py-3 rounded-xl bg-[#D4AF37] text-[#0B0B0D] text-xs sm:text-sm font-bold hover:bg-[#E5C354] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  Checkout <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {product.saveToBuyEligible && (
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={handleSaveToBuy}
                    className="px-4 py-3 rounded-lg border-2 border-[#111113] text-[#111113] text-xs font-semibold hover:bg-[#111113] hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <Wallet className="w-4 h-4 text-[#9A7414]" />
                    Save to Buy (Pay Small Small)
                  </button>
                )}

                {product.credablyEligible && (
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={handleCredably}
                    className="px-4 py-3 rounded-lg border border-zinc-300 text-[#111113] text-xs font-semibold hover:border-[#D4AF37] hover:bg-zinc-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <CreditCard className="w-4 h-4 text-[#9A7414]" />
                    Pay Later with Credably BNPL
                  </button>
                )}
              </div>
              <Link to="/shop" className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:border-[#D4AF37] hover:bg-[#FFF9E8] transition-colors">
                Continue shopping and add more products <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Technical Highlights */}
            <div className="pt-5 border-t border-zinc-100 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#111113]">Key Specifications</h2>
              <ul className="space-y-2 text-sm text-zinc-700">
                {product.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#9A7414] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-zinc-100 space-y-2">
              <h2 className="font-display text-sm font-bold text-[#111113]">Overview</h2>
              <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
            </div>

            {/* Warranty & Delivery Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 text-xs text-zinc-600">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#9A7414] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#111113]">Warranty Coverage</div>
                  <div>{product.warranty}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#9A7414] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#111113]">Fulfillment &amp; Pickup</div>
                  <div>Free pickup at {BUSINESS_INFO.address}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
