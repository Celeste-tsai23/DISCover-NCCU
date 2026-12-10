import React from 'react';
import { DISCType } from '../types';
import { DISC_ARCHETYPES } from '../data/discQuestions';

interface MascotProps {
  type: DISCType;
  size?: number;
  withLetter?: boolean;
  className?: string;
}

/**
 * Natural warm flat-illustration SVG artwork for all 4 DISC animals
 * Inspired by Figma Prototype PDF pages 5 & 10 with consistent warm campus styling.
 */
export const MascotArtwork: React.FC<MascotProps> = ({
  type,
  size = 132,
  withLetter = true,
  className = '',
}) => {
  if (type === 'D') {
    // Tiger — D-Type Warm Orange
    return (
      <svg width={size} height={size} viewBox="0 0 160 160" fill="none" className={className} aria-label="D-Type Tiger">
        {withLetter && (
          <text
            x="82"
            y="122"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontWeight="800"
            fontSize="116"
            fill="#FDE0B8"
          >
            D
          </text>
        )}
        {/* Tail */}
        <path d="M40 108C25 104 20 88 28 74" stroke="#E57A2E" strokeWidth="10" strokeLinecap="round" />
        <path d="M25 89L31 92M24 79L30 82" stroke="#2D221D" strokeWidth="3" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="78" cy="105" rx="34" ry="22" fill="#EC8134" />
        <ellipse cx="78" cy="112" rx="22" ry="12" fill="#FFF3E4" />
        {/* Body Stripes */}
        <path d="M62 86L66 96M74 84L76 95M88 86L85 96" stroke="#2D221D" strokeWidth="4" strokeLinecap="round" />
        {/* Paws */}
        <rect x="52" y="114" width="12" height="18" rx="6" fill="#EC8134" />
        <rect x="52" y="125" width="12" height="7" rx="3.5" fill="#FFF3E4" />
        <rect x="92" y="114" width="12" height="18" rx="6" fill="#EC8134" />
        <rect x="92" y="125" width="12" height="7" rx="3.5" fill="#FFF3E4" />
        {/* Ears */}
        <circle cx="56" cy="54" r="10" fill="#EC8134" />
        <circle cx="56" cy="54" r="5" fill="#FCE2CC" />
        <circle cx="104" cy="54" r="10" fill="#EC8134" />
        <circle cx="104" cy="54" r="5" fill="#FCE2CC" />
        {/* Head */}
        <ellipse cx="80" cy="72" rx="30" ry="25" fill="#F28C3C" />
        {/* Forehead Stripes */}
        <path d="M74 49L76 58M80 48V58M86 49L84 58" stroke="#2D221D" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M52 70L61 72M53 78L62 78M108 70L99 72M107 78L98 78" stroke="#2D221D" strokeWidth="3" strokeLinecap="round" />
        {/* Muzzle */}
        <ellipse cx="80" cy="82" rx="15" ry="10" fill="#FFF4E6" />
        <path d="M75 78H85L80 84Z" fill="#C75C4A" />
        <path d="M80 84V88M75 88C77 90 83 90 85 88" stroke="#2D221D" strokeWidth="2.2" strokeLinecap="round" />
        {/* Eyes */}
        <circle cx="69" cy="69" r="3.5" fill="#1E1917" />
        <circle cx="91" cy="69" r="3.5" fill="#1E1917" />
        <circle cx="70" cy="68" r="1.1" fill="#FFFFFF" />
        <circle cx="92" cy="68" r="1.1" fill="#FFFFFF" />
      </svg>
    );
  }

  if (type === 'I') {
    // Peacock — I-Type Cerulean Blue
    return (
      <svg width={size} height={size} viewBox="0 0 160 160" fill="none" className={className} aria-label="I-Type Peacock">
        {withLetter && (
          <text
            x="64"
            y="124"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontWeight="800"
            fontSize="116"
            fill="#D8EEFA"
          >
            I
          </text>
        )}
        {/* Tail Feathers Fan */}
        <ellipse cx="105" cy="94" rx="34" ry="30" fill="#35A989" />
        <circle cx="118" cy="76" r="8" fill="#1E7B6A" />
        <circle cx="118" cy="76" r="4.2" fill="#F4CE65" />
        <circle cx="118" cy="76" r="2.1" fill="#2E73BF" />
        <circle cx="127" cy="96" r="8" fill="#1E7B6A" />
        <circle cx="127" cy="96" r="4.2" fill="#F4CE65" />
        <circle cx="127" cy="96" r="2.1" fill="#2E73BF" />
        <circle cx="112" cy="112" r="8" fill="#1E7B6A" />
        <circle cx="112" cy="112" r="4.2" fill="#F4CE65" />
        <circle cx="112" cy="112" r="2.1" fill="#2E73BF" />
        {/* Legs */}
        <path d="M72 118V134M67 134H77M84 118V134M79 134H89" stroke="#E09443" strokeWidth="3.2" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="78" cy="100" rx="22" ry="24" fill="#4BA5D6" />
        <ellipse cx="83" cy="102" rx="14" ry="16" fill="#7AC8EC" />
        {/* Neck & Head */}
        <path d="M68 88C62 72 60 56 68 48" stroke="#4BA5D6" strokeWidth="14" strokeLinecap="round" />
        <circle cx="68" cy="48" r="14" fill="#4BA5D6" />
        {/* Crown Plumes */}
        <path d="M66 35L62 24M71 34L72 22M76 36L82 26" stroke="#2E73BF" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="62" cy="23" r="2.8" fill="#F08B8B" />
        <circle cx="72" cy="21" r="2.8" fill="#F4CE65" />
        <circle cx="82" cy="25" r="2.8" fill="#35A989" />
        {/* Beak & Eye */}
        <path d="M55 48L46 52L56 55Z" fill="#E89C45" />
        <circle cx="64" cy="46" r="3" fill="#1E1917" />
        <circle cx="65" cy="45" r="1" fill="#FFFFFF" />
        <circle cx="70" cy="52" r="3.5" fill="#F7B3B3" opacity="0.65" />
      </svg>
    );
  }

  if (type === 'S') {
    // Koala — S-Type Sage Green
    return (
      <svg width={size} height={size} viewBox="0 0 160 160" fill="none" className={className} aria-label="S-Type Koala">
        {withLetter && (
          <text
            x="80"
            y="124"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontWeight="800"
            fontSize="116"
            fill="#D8F0DF"
          >
            S
          </text>
        )}
        {/* Eucalyptus Branch */}
        <path d="M22 118L138 92" stroke="#8C6B4F" strokeWidth="9" strokeLinecap="round" />
        <ellipse cx="36" cy="103" rx="11" ry="6" transform="rotate(-24 36 103)" fill="#4DA965" />
        <ellipse cx="128" cy="82" rx="11" ry="6" transform="rotate(-18 128 82)" fill="#4DA965" />
        {/* Body */}
        <ellipse cx="86" cy="96" rx="28" ry="20" fill="#A9B0B6" />
        <ellipse cx="88" cy="102" rx="18" ry="11" fill="#E9ECEF" />
        {/* Arms hugging branch */}
        <ellipse cx="69" cy="108" rx="9" ry="13" transform="rotate(15 69 108)" fill="#969EA4" />
        <ellipse cx="104" cy="101" rx="9" ry="13" transform="rotate(-12 104 101)" fill="#969EA4" />
        {/* Big Fluffy Ears */}
        <circle cx="48" cy="64" r="16" fill="#A9B0B6" />
        <circle cx="49" cy="65" r="9.5" fill="#F2F4F6" />
        <circle cx="102" cy="58" r="16" fill="#A9B0B6" />
        <circle cx="101" cy="59" r="9.5" fill="#F2F4F6" />
        {/* Head */}
        <ellipse cx="75" cy="70" rx="26" ry="23" fill="#B6BDC2" />
        {/* Koala Nose */}
        <ellipse cx="75" cy="74" rx="7.5" ry="10" fill="#474B50" />
        {/* Gentle Eyes */}
        <circle cx="62" cy="68" r="3" fill="#1E1917" />
        <circle cx="88" cy="66" r="3" fill="#1E1917" />
        <circle cx="63" cy="67" r="1" fill="#FFFFFF" />
        <circle cx="89" cy="65" r="1" fill="#FFFFFF" />
        {/* Soft Blush */}
        <ellipse cx="56" cy="74" rx="4.5" ry="2.6" fill="#F08B8B" opacity="0.45" />
        <ellipse cx="93" cy="72" rx="4.5" ry="2.6" fill="#F08B8B" opacity="0.45" />
      </svg>
    );
  }

  // Owl — C-Type Lavender Purple (matches warm tawny owl from Figma page 10)
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" fill="none" className={className} aria-label="C-Type Owl">
      {withLetter && (
        <text
          x="84"
          y="124"
          textAnchor="middle"
          fontFamily="Inter, sans-serif"
          fontWeight="800"
          fontSize="116"
          fill="#E8D8FC"
        >
          C
        </text>
      )}
      {/* Feet */}
      <path d="M68 124V135M63 135L68 131L73 135M90 124V135M85 135L90 131L95 135" stroke="#533D2E" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Tail feathers */}
      <path d="M56 108L34 126L50 129L68 118Z" fill="#C48F64" />
      {/* Body */}
      <ellipse cx="80" cy="96" rx="28" ry="33" fill="#C79267" />
      {/* Belly */}
      <ellipse cx="84" cy="100" rx="20" ry="24" fill="#F8ECE1" />
      {/* Belly Feather U-marks */}
      <path d="M74 90C76 93 79 93 81 90M85 90C87 93 90 93 92 90M71 101C73 104 76 104 78 101M82 101C84 104 87 104 89 101M92 101C94 104 97 104 99 101M76 112C78 115 81 115 83 112M87 112C89 115 92 115 94 112" stroke="#D5A67E" strokeWidth="2.2" strokeLinecap="round" />
      {/* Wing */}
      <path d="M54 78C44 92 48 112 64 116C66 102 66 88 54 78Z" fill="#B17B51" />
      {/* Head */}
      <ellipse cx="82" cy="56" rx="24" ry="21" fill="#C79267" />
      {/* Heart-shaped Owl Facial Disc */}
      <path d="M82 74C67 74 61 64 62 54C63 45 73 43 82 50C91 43 101 45 102 54C103 64 97 74 82 74Z" fill="#FFF5EB" />
      {/* Eyes */}
      <circle cx="73" cy="56" r="3.6" fill="#1E1917" />
      <circle cx="91" cy="56" r="3.6" fill="#1E1917" />
      <circle cx="74" cy="55" r="1.2" fill="#FFFFFF" />
      <circle cx="92" cy="55" r="1.2" fill="#FFFFFF" />
      {/* Beak */}
      <path d="M79 60H85L82 67Z" fill="#7D5A3F" />
    </svg>
  );
};

interface MascotAvatarProps {
  type: DISCType | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 28, art: 24 },
  sm: { box: 38, art: 34 },
  md: { box: 48, art: 42 },
  lg: { box: 64, art: 56 },
};

export const MascotAvatar: React.FC<MascotAvatarProps> = ({ type, size = 'md', className = '' }) => {
  const { box, art } = SIZE_MAP[size];
  const meta = type ? DISC_ARCHETYPES[type] : null;

  return (
    <div
      style={{
        width: box,
        height: box,
        backgroundColor: meta ? meta.lightBg : '#F6EEE0',
        borderColor: meta ? `${meta.color}33` : '#E8E2D8',
      }}
      className={`rounded-full border flex items-center justify-center shrink-0 overflow-hidden ${className}`}
    >
      {type ? (
        <MascotArtwork type={type} size={art} withLetter={false} />
      ) : (
        <span className="text-xs font-bold text-[#736B63]">?</span>
      )}
    </div>
  );
};

/**
 * 4-Quadrant DISC Wheel Illustration for B2 Assessment Intro (inspired by Figma page 5)
 */
export const DISCQuadrantHero: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FFFDF9] border border-[#E8E2D8] ${className}`}>
      {(['D', 'I', 'C', 'S'] as DISCType[]).map((type) => {
        const meta = DISC_ARCHETYPES[type];
        return (
          <div
            key={type}
            style={{ backgroundColor: meta.lightBg }}
            className="rounded-xl p-3 flex flex-col items-center justify-center relative"
          >
            <span
              style={{ color: meta.color }}
              className="absolute top-2.5 left-3 text-xs font-bold tracking-wide"
            >
              {type}
            </span>
            <MascotArtwork type={type} size={86} withLetter={false} />
          </div>
        );
      })}
    </div>
  );
};
