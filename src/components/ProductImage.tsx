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
    case 'Televisions': return Tv;
    case 'Refrigerators': return Refrigerator;
    case 'Fans':
    case 'Air Conditioners': return Fan;
    case 'Stabilizers': return Zap;
    case 'Electronics & Accessories': return Speaker;
    default: return Cpu;
  }
}

export function ProductImage({ src, alt, category, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(category);

  if (!src || failed) {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-zinc-50 ${className}`}>
        <div className="flex flex-col items-center gap-2 text-zinc-300">
          <Icon className="h-10 w-10" strokeWidth={1.25} />
          <span className="max-w-[150px] text-center text-[10px] font-medium text-zinc-400">{alt}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-contain ${className}`}
    />
  );
}
