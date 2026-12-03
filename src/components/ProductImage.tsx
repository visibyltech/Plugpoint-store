import { useState } from 'react';
import { Tv, Refrigerator, Fan, Zap, Speaker, Cpu } from 'lucide-react';
import { ProductCategory } from '../types/store';

interface ProductImageProps {
  src: string;
  alt: string;
  category?: ProductCategory;
  className?: string;
}

function getCategoryIcon(category?: ProductCategory) {
  switch (category) {
    case 'Televisions':
      return Tv;
    case 'Refrigerators':
      return Refrigerator;
    case 'Fans':
    case 'Air Conditioners':
      return Fan;
    case 'Stabilizers':
      return Zap;
    case 'Electronics & Accessories':
      return Speaker;
    default:
      return Cpu;
  }
}

export function ProductImage({ src, alt, category, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(category);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#141417] via-[#1C1C21] to-[#101012] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div className="w-12 h-12 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center mb-3">
          <Icon className="w-6 h-6 text-[#D4AF37]" />
        </div>
        <span className="text-xs font-medium text-zinc-300 line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
