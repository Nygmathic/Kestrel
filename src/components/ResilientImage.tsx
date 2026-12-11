import { useState } from 'react';
import { FileCode2 } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Technical Monograph',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAE7DF] via-[#F2EFE8] to-[#E2DFD5] dark:from-[#191C23] dark:via-[#161920] dark:to-[#1F242E] border border-black/[0.08] dark:border-white/[0.08] text-[#616572] dark:text-[#7D8596] p-6 text-center ${className}`}
      >
        <FileCode2 className="w-7 h-7 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-mono tracking-wide">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
