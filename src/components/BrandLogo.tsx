import React from 'react';

interface BrandLogoProps {
  variant?: 'wordmark' | 'symbol' | 'nav' | 'monochrome';
  size?: number;
  className?: string;
}

/**
 * DISCover NCCU Four-Petal Geometric Compass Emblem (Master Spec Part 3.3)
 * Top-Left: D-Type Tiger (#D95933)
 * Top-Right: I-Type Peacock (#2E73BF)
 * Bottom-Right: S-Type Koala (#33994D)
 * Bottom-Left: C-Type Owl (#8A38F5)
 * Center: Cream four-point compass star (#FAF7F2)
 */
export const CompassSymbol: React.FC<{ size?: number; monochrome?: boolean; className?: string }> = ({
  size = 40,
  monochrome = false,
  className = '',
}) => {
  const tl = monochrome ? '#1E1917' : '#D95933';
  const tr = monochrome ? '#4A433E' : '#2E73BF';
  const br = monochrome ? '#6E665E' : '#33994D';
  const bl = monochrome ? '#2F2925' : '#8A38F5';
  const star = monochrome ? '#FFFFFF' : '#FAF7F2';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top-Left Petal: Tiger Warm Orange */}
      <path
        d="M12 16C12 11.5817 15.5817 8 20 8H24C28.4183 8 32 11.5817 32 16V32H16C11.5817 32 8 28.4183 8 24V20C8 17.7909 9.79086 16 12 16Z"
        fill={tl}
        transform="rotate(-8 20 20)"
      />
      {/* Top-Right Petal: Peacock Blue */}
      <path
        d="M32 16C32 11.5817 35.5817 8 40 8H44C48.4183 8 52 11.5817 52 16V20C54.2091 20 56 21.7909 56 24V24C56 28.4183 52.4183 32 48 32H32V16Z"
        fill={tr}
        transform="rotate(8 44 20)"
      />
      {/* Bottom-Right Petal: Koala Sage Green */}
      <path
        d="M32 32H48C52.4183 32 56 35.5817 56 40V44C56 48.4183 52.4183 52 48 52H44C44 54.2091 42.2091 56 40 56H40C35.5817 56 32 52.4183 32 48V32Z"
        fill={br}
        transform="rotate(-8 44 44)"
      />
      {/* Bottom-Left Petal: Owl Lavender Purple */}
      <path
        d="M8 40C8 35.5817 11.5817 32 16 32H32V48C32 52.4183 28.4183 56 24 56H20C15.5817 56 12 52.4183 12 48V44C9.79086 44 8 42.2091 8 40Z"
        fill={bl}
        transform="rotate(8 20 44)"
      />
      {/* Central Four-Point Compass Star */}
      <path
        d="M32 18L35.4 28.6L46 32L35.4 35.4L32 46L28.6 35.4L18 32L28.6 28.6L32 18Z"
        fill={star}
      />
      <circle cx="32" cy="32" r="2.8" fill={monochrome ? '#1E1917' : '#F08B8B'} />
    </svg>
  );
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'wordmark',
  size = 38,
  className = '',
}) => {
  if (variant === 'symbol') {
    return <CompassSymbol size={size} className={className} />;
  }

  if (variant === 'monochrome') {
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        <CompassSymbol size={size} monochrome />
        <span
          className="font-brand font-normal tracking-normal text-[#1E1917] whitespace-nowrap leading-none"
          style={{ fontSize: Math.round(size * 0.68) }}
        >
          DISCover NCCU
        </span>
      </div>
    );
  }

  if (variant === 'nav') {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <CompassSymbol size={28} />
        <span className="font-brand font-normal text-[19px] tracking-normal text-[#1E1917] whitespace-nowrap leading-none">
          DISCover <span className="text-[#C05252]">NCCU</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <CompassSymbol size={size} />
      <span className="font-brand font-normal text-[30px] sm:text-[34px] tracking-normal text-[#1E1917] whitespace-nowrap leading-none">
        DISCover <span className="text-[#C05252]">NCCU</span>
      </span>
    </div>
  );
};
