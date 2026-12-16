import { useEffect, useState } from 'react';
import { CakeSlice, Cookie, Croissant, Donut, Sparkles } from 'lucide-react';
import { ImageCrop } from '../types/menu';

interface DishImageProps {
  src: string;
  alt: string;
  category: string;
  isReady: boolean;
  crop?: ImageCrop;
  className?: string;
  compact?: boolean;
}

const cropCache = new Map<string, string>();

function useCroppedImage(src: string, crop?: ImageCrop): string {
  const trimmedSrc = src.trim();
  const cacheKey = crop
    ? `${trimmedSrc}|${crop.x},${crop.y},${crop.w},${crop.h}`
    : trimmedSrc;

  const [resolvedSrc, setResolvedSrc] = useState<string>(() => {
    if (!trimmedSrc) return '';
    if (!crop) return trimmedSrc;
    return cropCache.get(cacheKey) ?? trimmedSrc;
  });

  useEffect(() => {
    if (!trimmedSrc) {
      setResolvedSrc('');
      return;
    }

    if (!crop) {
      setResolvedSrc(trimmedSrc);
      return;
    }

    const cached = cropCache.get(cacheKey);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
        const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
        const sw = Math.max(1, Math.round(crop.w * img.naturalWidth));
        const sh = Math.max(1, Math.round(crop.h * img.naturalHeight));

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        cropCache.set(cacheKey, dataUrl);
        if (!cancelled) {
          setResolvedSrc(dataUrl);
        }
      } catch {
        if (!cancelled) {
          setResolvedSrc(trimmedSrc);
        }
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setResolvedSrc(trimmedSrc);
      }
    };
    img.src = trimmedSrc;

    return () => {
      cancelled = true;
    };
  }, [trimmedSrc, crop, cacheKey]);

  return resolvedSrc;
}

function CategoryEmblem({ category, compact }: { category: string; compact?: boolean }) {
  const iconClass = compact ? 'w-5 h-5 text-[#5B56A3]' : 'w-6 h-6 sm:w-8 sm:h-8 text-[#5B56A3]';
  const lower = category.toLowerCase();
  if (lower.includes('cookie')) {
    return <Cookie className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (lower.includes('bread')) {
    return <Croissant className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (lower.includes('donut')) {
    return <Donut className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (lower.includes('cake')) {
    return <CakeSlice className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
  }
  return <Sparkles className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
}

export function DishImage({
  src,
  alt,
  category,
  isReady,
  crop,
  className = '',
  compact = false,
}: DishImageProps) {
  const [hasError, setHasError] = useState(false);
  const displaySrc = useCroppedImage(src, crop);
  const showFallback = !displaySrc || hasError;

  if (showFallback) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#FAF8FE] via-[#F3EFFA] to-[#E7DFF7] text-center ${
          !isReady ? 'grayscale opacity-65' : ''
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-2 sm:gap-2.5 px-3">
          <div
            className={`flex items-center justify-center rounded-full border border-[#5B56A3]/12 bg-white/95 shadow-[0_2px_10px_rgba(91,86,163,0.06)] ${
              compact ? 'h-9 w-9' : 'h-12 w-12 sm:h-16 sm:w-16'
            }`}
          >
            <CategoryEmblem category={category} compact={compact} />
          </div>
          {!compact && (
            <span className="font-mono text-[8px] sm:text-[10px] uppercase tracking-[0.14em] text-[#5C5675]">
              {category}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover transition-transform duration-300 ease-out ${
        !isReady ? 'grayscale opacity-65' : 'group-hover:scale-[1.03]'
      } ${className}`}
    />
  );
}
