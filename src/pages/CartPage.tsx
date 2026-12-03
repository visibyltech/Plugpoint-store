import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CreditCard, Minus, Plus, ShoppingBag, Trash2, Wallet } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { BUSINESS_INFO, formatNaira } from '../types/store';
import { ProductImage } from '../components/ProductImage';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="bg-[#FAFAFA] min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-full bg-zinc-100 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6 text-zinc-500" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#111113]">Your Cart is Empty</h1>
            <p className="text-sm text-zinc-600">
              Explore authentic televisions, refrigerators, fans, blenders, air conditioners, and stabilizers in our catalog.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors"
          >
            Browse Appliances
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#9A7414]">Shopping Bag</p>
            <h1 className="font-display text-3xl font-bold text-[#111113] mt-1">
              Review Your Selected Appliances
            </h1>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-zinc-500 hover:text-red-600 transition-colors cursor-pointer self-start sm:self-auto"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Line Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <Link
                    to={`/product/${product.slug}`}
                    className="w-24 h-20 rounded-lg overflow-hidden bg-zinc-100 shrink-0"
                  >
                    <ProductImage src={product.imageUrl} alt={product.name} category={product.category} />
                  </Link>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-zinc-500">
                      {product.brand} · {product.category}
                    </div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="font-display text-base font-semibold text-[#111113] hover:text-[#9A7414] block truncate"
                    >
                      {product.name}
                    </Link>
                    <div className="font-mono text-sm text-zinc-700 tabular-nums">
                      {formatNaira(product.price)} each
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      className="p-2 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                      aria-label="Decrease item quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3.5 font-mono text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      className="p-2 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                      aria-label="Increase item quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="font-mono text-base font-bold text-[#111113] tabular-nums min-w-[100px] text-right">
                    {formatNaira(product.price * quantity)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="p-2 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary & Purchase Pathways */}
          <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold text-[#111113]">Order Summary</h2>

            <div className="space-y-3 text-sm border-b border-zinc-100 pb-4">
              <div className="flex justify-between">
                <span className="text-zinc-600">Subtotal</span>
                <span className="font-mono font-semibold text-[#111113] tabular-nums">
                  {formatNaira(subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">Lagos Dispatch (from)</span>
                <span className="font-mono text-zinc-800 tabular-nums">
                  {formatNaira(BUSINESS_INFO.lagosDeliveryFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">Ikeja Showroom Pickup</span>
                <span className="font-medium text-emerald-700">Free</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/checkout?mode=buy_now')}
                className="w-full py-3 px-4 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Checkout — Buy Now, Pay Now
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/checkout?mode=credably')}
                className="w-full py-3 px-4 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-[#D4AF37]" />
                Apply with Credably BNPL
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/checkout?mode=save_to_buy&productId=${encodeURIComponent(items[0].product.id)}&qty=${items[0].quantity}`
                  )
                }
                className="w-full py-3 px-4 rounded-lg border border-zinc-300 text-[#111113] text-xs font-semibold hover:border-[#111113] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wallet className="w-4 h-4 text-[#9A7414]" />
                Save to Buy ({items[0].product.name.slice(0, 22)}...)
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
