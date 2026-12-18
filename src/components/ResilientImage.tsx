import { useState } from 'react';
import { FileCode2 } from 'lucide-react';
import { resolveMediaAsset } from '../utils/mediaAssets';

export type ImageVariant = 'hero' | 'card' | 'thumb' | 'prose' | 'portrait';

interface ResilientImageProps {
  src?: string;
  alt: string;
  variant?: ImageVariant;
  priority?: boolean;
  sizes?: string;
  className?: string;
  fallbackLabel?: string;
}

const SLOT_DIMENSIONS: Record<ImageVariant, { width: number; height: number; defaultSizes: string }> = {
  hero: {
    width: 1120,
    height: 630,
    defaultSizes: '(max-width: 768px) 100vw, 760px',
  },
  card: {
    width: 760,
    height: 475,
    defaultSizes: '(max-width: 768px) 100vw, 520px',
  },
  thumb: {
    width: 320,
    height: 200,
    defaultSizes: '140px',
  },
  prose: {
    width: 760,
    height: 475,
    defaultSizes: '(max-width: 768px) 100vw, 680px',
  },
  portrait: {
    width: 320,
    height: 320,
    defaultSizes: '(max-width: 768px) 96px, 176px',
  },
};

export function ResilientImage({
  src,
  alt,
  variant = 'card',
  priority = false,
  sizes,
  className = '',
  fallbackLabel = 'Technical Study',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#5C5E66] dark:text-[#93A6C6] p-8 text-center ${className}`}
      >
        <FileCode2 className="w-7 h-7 mb-2.5 opacity-55" strokeWidth={1.5} />
        <span className="text-xs font-mono tracking-wide">{fallbackLabel}</span>
      </div>
    );
  }

  const asset = resolveMediaAsset(src);
  const dims = SLOT_DIMENSIONS[variant];
  const resolvedSizes = sizes || dims.defaultSizes;

  if (asset) {
    const webpCandidates: string[] = [];
    if (variant === 'thumb') {
      if (asset.thumb) webpCandidates.push(`${asset.thumb} 320w`);
    } else if (variant === 'portrait') {
      if (asset.thumb) webpCandidates.push(`${asset.thumb} 320w`);
      if (asset.card) webpCandidates.push(`${asset.card} 640w`);
    } else if (variant === 'hero') {
      if (asset.card) webpCandidates.push(`${asset.card} 760w`);
      if (asset.hero) webpCandidates.push(`${asset.hero} 1120w`);
    } else if (variant === 'prose') {
      if (asset.card) webpCandidates.push(`${asset.card} 760w`);
      if (asset.hero) webpCandidates.push(`${asset.hero} 1120w`);
    } else {
      if (asset.thumb) webpCandidates.push(`${asset.thumb} 320w`);
      if (asset.card) webpCandidates.push(`${asset.card} 760w`);
    }

    const imgFallback =
      asset.fallback ||
      (variant === 'hero' ? asset.hero : undefined) ||
      asset.card ||
      asset.thumb ||
      src;

    return (
      <picture className={variant === 'prose' ? 'block w-full' : 'block w-full h-full'}>
        {webpCandidates.length > 0 && (
          <source type="image/webp" srcSet={webpCandidates.join(', ')} sizes={resolvedSizes} />
        )}
        <img
          src={imgFallback}
          alt={alt}
          width={dims.width}
          height={dims.height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setFailed(true)}
          className={className}
        />
      </picture>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
