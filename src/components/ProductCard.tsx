import { Link } from 'react-router-dom';
import { Product, formatNaira } from '../types/store';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/60 hover:shadow-md"
    >
      <div className="aspect-square overflow-hidden bg-white p-2 sm:p-3">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          category={product.category}
          className="transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </div>
      <div className="px-2.5 pb-3 pt-1.5 sm:px-3.5 sm:pb-4">
        <h3 className="line-clamp-2 min-h-[2.45rem] text-[11px] font-semibold leading-[1.2rem] text-zinc-800 group-hover:text-[#8B6A12] sm:text-sm sm:leading-5">
          {product.name}
        </h3>
        <p className="mt-1.5 text-[12px] font-bold tracking-tight text-[#171717] sm:text-base">
          {formatNaira(product.price)}
        </p>
      </div>
    </Link>
  );
}
