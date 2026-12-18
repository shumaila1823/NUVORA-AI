import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface MediaFrameProps {
  src?: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  fallbackLabel?: string;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0f241c] via-[#0c1914] to-[#08120e] border border-white/5 text-[#768780]`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-6 h-6 text-emerald-400/60" />
        <span className="text-xs px-4 text-center">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} ${className} overflow-hidden bg-[#0c1914]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
