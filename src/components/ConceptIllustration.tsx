import React from 'react';
import type { DiagramType } from '../types/nuvora';

interface ConceptIllustrationProps {
  type: DiagramType;
  title: string;
  className?: string;
}

/**
 * Architectural wireframe concept illustration rendered when no generated
 * photograph is attached. Explicitly labeled as an illustrative concept preview.
 */
export const ConceptIllustration: React.FC<ConceptIllustrationProps> = ({
  type,
  title,
  className = '',
}) => {
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#0b1a14] via-[#09130f] to-[#060d0b] border border-white/10 ${className}`}
      role="img"
      aria-label={`Concept illustration for ${title}`}
    >
      <svg
        viewBox="0 0 360 220"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="grid-lines" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(52,211,153,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="360" height="220" fill="url(#grid-lines)" />

        {/* Subtle dimension corner ticks */}
        <path d="M20 34 V20 H34 M326 20 H340 V34 M340 186 V200 H326 M34 200 H20 V186" stroke="rgba(184,197,191,0.22)" strokeWidth="1" fill="none" />

        {type === 'planter' && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1="122" y1="54" x2="122" y2="178" />
            <line x1="238" y1="54" x2="238" y2="178" />
            <rect x="112" y="114" width="136" height="10" rx="2" fill="rgba(16,185,129,0.14)" />
            <rect x="118" y="152" width="124" height="8" rx="2" fill="rgba(16,185,129,0.1)" />
            <rect x="122" y="54" width="116" height="14" rx="2" />
            {/* Pots & botanical shapes */}
            <path d="M150 114 L156 90 H190 L196 114" fill="rgba(182,227,92,0.16)" stroke="#b6e35c" />
            <path d="M173 90 C162 72 150 74 146 66 C158 64 168 72 173 90 Z" fill="rgba(52,211,153,0.25)" />
            <path d="M173 90 C184 70 198 72 204 64 C190 62 179 70 173 90 Z" fill="rgba(52,211,153,0.25)" />
            <path d="M138 152 L143 136 H165 L170 152" stroke="#b6e35c" />
            <path d="M190 152 L195 134 H217 L222 152" stroke="#b6e35c" />
          </g>
        )}

        {type === 'lamp' && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="150" y="170" width="60" height="8" rx="3" fill="rgba(16,185,129,0.16)" />
            <path d="M156 170 V106 C156 88 168 82 170 72 H190 C192 82 204 88 204 106 V170" fill="rgba(16,185,129,0.1)" />
            <line x1="170" y1="104" x2="170" y2="162" strokeOpacity="0.4" />
            <line x1="180" y1="100" x2="180" y2="162" strokeOpacity="0.4" />
            <line x1="190" y1="104" x2="190" y2="162" strokeOpacity="0.4" />
            <rect x="167" y="48" width="26" height="24" rx="4" stroke="#b6e35c" fill="rgba(182,227,92,0.16)" />
            <ellipse cx="180" cy="126" rx="14" ry="20" stroke="#b6e35c" strokeDasharray="3 3" />
            <circle cx="180" cy="126" r="7" fill="rgba(182,227,92,0.35)" stroke="#b6e35c" />
          </g>
        )}

        {type === 'shelf' && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="82" y="54" width="90" height="58" rx="3" fill="rgba(16,185,129,0.1)" />
            <rect x="178" y="42" width="62" height="70" rx="3" fill="rgba(16,185,129,0.14)" />
            <rect x="108" y="118" width="132" height="54" rx="3" fill="rgba(16,185,129,0.12)" />
            <rect x="246" y="74" width="44" height="98" rx="3" fill="rgba(16,185,129,0.08)" />
            <path d="M126 172 V136 H136 V172 M140 172 V140 H150 V172" stroke="#b6e35c" />
            <circle cx="210" cy="154" r="14" stroke="#b6e35c" />
            <path d="M110 112 V88 C110 80 124 80 124 88 V112" stroke="#b6e35c" />
          </g>
        )}

        {type === 'organizer' && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="92" y="64" width="176" height="106" rx="6" fill="rgba(16,185,129,0.1)" />
            <rect x="108" y="88" width="44" height="64" rx="3" stroke="#b6e35c" />
            <rect x="160" y="88" width="44" height="64" rx="3" stroke="#b6e35c" />
            <rect x="212" y="88" width="40" height="64" rx="3" stroke="#b6e35c" />
            <line x1="126" y1="62" x2="126" y2="96" stroke="#f2f6f4" strokeWidth="2" />
            <line x1="178" y1="54" x2="178" y2="96" stroke="#f2f6f4" strokeWidth="2" />
            <line x1="230" y1="68" x2="230" y2="96" stroke="#f2f6f4" strokeWidth="2" />
          </g>
        )}

        {type === 'bag' && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M116 88 H244 L236 178 H124 L116 88 Z" fill="rgba(16,185,129,0.14)" />
            <path d="M148 88 C148 52 212 52 212 88" stroke="#b6e35c" strokeWidth="2.2" />
            <line x1="118" y1="126" x2="242" y2="126" strokeDasharray="4 4" strokeOpacity="0.6" />
            <line x1="180" y1="88" x2="180" y2="178" strokeDasharray="4 4" strokeOpacity="0.6" />
            <rect x="136" y="138" width="32" height="24" rx="2" stroke="#b6e35c" />
          </g>
        )}

        {(type === 'furniture' || type === 'art') && (
          <g stroke="#34d399" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="86" y="96" width="188" height="16" rx="3" fill="rgba(16,185,129,0.18)" />
            <path d="M104 112 L96 172 M256 112 L264 172 M116 112 L110 166 M244 112 L250 166" />
            <line x1="100" y1="146" x2="260" y2="146" stroke="#b6e35c" strokeDasharray="4 3" />
            <circle cx="180" cy="70" r="18" stroke="#b6e35c" fill="rgba(182,227,92,0.12)" />
          </g>
        )}

        <text
          x="32"
          y="36"
          fill="rgba(184,197,191,0.68)"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          CONCEPT BLUEPRINT
        </text>
      </svg>
    </div>
  );
};
