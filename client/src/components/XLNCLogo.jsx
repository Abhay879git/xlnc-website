import React from 'react';

export default function XLNCLogo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={compact ? 38 : 46}
        height={compact ? 32 : 38}
        viewBox="0 0 80 54"
        fill="none"
        aria-label="XLNC Prime Developers Logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="xlncPyramidGold" x1="0" y1="0" x2="80" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F2DFB6" />
            <stop offset="50%" stopColor="#C9A96E" />
            <stop offset="100%" stopColor="#8E6C36" />
          </linearGradient>
        </defs>
        <polygon points="40,4 34,11 46,11" fill="url(#xlncPyramidGold)" />
        <polygon points="32,13 26,20 39,20 39,13" fill="url(#xlncPyramidGold)" />
        <polygon points="41,13 41,20 54,20 48,13" fill="url(#xlncPyramidGold)" />
        <polygon points="24,22 18,30 31,30 32,22" fill="url(#xlncPyramidGold)" />
        <polygon points="34,22 33,30 47,30 46,22" fill="url(#xlncPyramidGold)" />
        <polygon points="48,22 49,30 62,30 56,22" fill="url(#xlncPyramidGold)" />
        <polygon points="16,32 9,41 25,41 27,32" fill="url(#xlncPyramidGold)" />
        <polygon points="29,32 27,41 39,41 39,32" fill="url(#xlncPyramidGold)" />
        <polygon points="41,32 41,41 53,41 51,32" fill="url(#xlncPyramidGold)" />
        <polygon points="53,32 55,41 71,41 64,32" fill="url(#xlncPyramidGold)" />
        <rect x="6" y="45" width="68" height="2" fill="url(#xlncPyramidGold)" />
      </svg>
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline gap-1.5">
          <span className="font-sans text-base md:text-lg tracking-[0.16em] text-champagne font-bold">
            XLNC
          </span>
          <span className="text-[9px] md:text-[10px] tracking-[0.22em] text-gold font-semibold uppercase">
            PRIME
          </span>
        </div>
        <div className="h-[1px] w-full bg-gradient-to-r from-gold to-gold/20 my-1" />
        <span className="text-[9px] md:text-[10px] tracking-[0.34em] text-ivory/85 uppercase font-medium">
          Developers
        </span>
      </div>
    </div>
  );
}