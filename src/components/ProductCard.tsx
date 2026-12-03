import { Link } from 'react-router-dom';
import { Product, formatNaira } from '../types/store';
import { ProductImage } from './ProductImage';

interface ProductCardProps { product: Product; }

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link to={`/product/${product.slug}`} className="group block min-w-0 overflow-hidden rounded-xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/60 hover:shadow-md">
      <div className="aspect-square overflow-hidden bg-white p-1.5 sm:p-2">
        <ProductImage src={product.imageUrl} alt={product.name} category={product.category} className="transition-transform duration-300 group-hover:scale-[1.035]" />
      </div>
      <div className="px-2 pb-2.5 pt-1 sm:px-2.5 sm:pb-3">
        <h3 className="line-clamp-2 min-h-[2rem] text-[10px] font-semibold leading-4 text-zinc-800 group-hover:text-[#8B6A12] sm:text-xs sm:leading-[1.1rem]">{product.name}</h3>
        <p className="mt-1 text-[11px] font-bold tracking-tight text-[#171717] sm:text-sm">{formatNaira(product.price)}</p>
      </div>
    </Link>
  );
}
