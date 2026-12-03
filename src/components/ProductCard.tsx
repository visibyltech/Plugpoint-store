import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { Product, formatNaira } from '../types/store';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    addItem(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group bg-white border border-zinc-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-[#D4AF37]/50">
      <Link to={`/product/${product.slug}`} className="block relative aspect-[4/3] bg-zinc-100 overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          category={product.category}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className={product.stock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
              {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>

          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="text-base font-semibold text-[#111113] leading-snug line-clamp-2 group-hover:text-[#9A7414] transition-colors">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-base font-semibold text-[#111113] tabular-nums">
              {formatNaira(product.price)}
            </div>
            {product.compareAtPrice && product.compareAtPrice > product.price ? (
              <div className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                {formatNaira(product.compareAtPrice)}
              </div>
            ) : (
              <div className="text-[11px] text-zinc-500">
                Save to Buy · Credably
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              justAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-[#111113] text-white hover:bg-[#D4AF37] hover:text-black'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
