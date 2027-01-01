"use client";

import React from "react";

export type AiIconProps = { size?: number; className?: string };

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

function Grad({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>
    </defs>
  );
}

/** 1) شارة مربعة: AI كبيرة فوق، ERP أصغر تحتها (ERP تظهر من 32 بكسل وفوق). */
export function WordBadge({ size = 24, className }: AiIconProps) {
  const g = `wb${React.useId().replace(/:/g, "")}`;
  const showErp = size >= 32;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <Grad id={g} />
      <rect x="1.4" y="1.4" width="21.2" height="21.2" rx="6.4" fill={`url(#${g})`} />
      <text
        x="12"
        y={showErp ? 11.6 : 15}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={900}
        fontSize={showErp ? 8.4 : 9.6}
        fill="#fff"
        letterSpacing="0.2"
      >
        AI
      </text>
      {showErp && (
        <text x="12" y="19.2" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize="5.6" fill="#dbeafe" letterSpacing="0.6">
          ERP
        </text>
      )}
    </svg>
  );
}

/** 2) حبة أفقية: AI ERP على سطر واحد بخط عريض مضغوط. */
export function WordPill({ size = 24, className }: AiIconProps) {
  const g = `wp${React.useId().replace(/:/g, "")}`;
  return (
    <svg width={size * 1.9} height={size} viewBox="0 0 46 24" className={className} aria-hidden="true">
      <Grad id={g} />
      <rect x="1" y="2.6" width="44" height="18.8" rx="9.4" fill={`url(#${g})`} />
      <text x="23" y="16.2" textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize="10.6" fill="#fff" letterSpacing="-0.3">
        AI ERP
      </text>
    </svg>
  );
}

/** 3) AI كبيرة وERP صغيرة جنبها كتسمية، جوه درع. */
export function WordShield({ size = 24, className }: AiIconProps) {
  const g = `ws${React.useId().replace(/:/g, "")}`;
  const showErp = size >= 32;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <Grad id={g} />
      <path d="M12 1.6 21 5.5v6.4c0 4.7-3.5 8.4-9 10.5-5.5-2.1-9-5.8-9-10.5V5.5z" fill={`url(#${g})`} />
      <text
        x={showErp ? 9.2 : 12}
        y="15.4"
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={900}
        fontSize={showErp ? 8 : 9.4}
        fill="#fff"
      >
        AI
      </text>
      {showErp && (
        <text x="15.6" y="15.2" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize="4.6" fill="#dbeafe" letterSpacing="0.3">
          ERP
        </text>
      )}
    </svg>
  );
}
