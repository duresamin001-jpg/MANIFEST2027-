import React, { useId } from 'react';

export function NoteShapeSvg({ shape }) {
  const gradId = useId();
  const fillUrl = `url(#${gradId})`;

  const defs = (
    <defs>
      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#faf3e7" />
        <stop offset="100%" stopColor="#efe2cc" />
      </linearGradient>
    </defs>
  );

  const stroke = 'rgba(190, 168, 134, 0.72)';

  switch (shape) {
    case 'heart':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 220 210" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M110 198 C102 192 14 136 14 68 C14 31 44 10 74 10 C92 10 104 20 110 31 C116 20 128 10 146 10 C176 10 206 31 206 68 C206 136 118 192 110 198 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
          />
        </svg>
      );

    case 'circle':
    case 'badge':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 220 220" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <circle cx="110" cy="110" r="104" fill={fillUrl} stroke={stroke} strokeWidth="2" />
          {shape === 'badge' && (
            <circle
              cx="110"
              cy="110"
              r="94"
              fill="none"
              stroke="rgba(184, 145, 72, 0.55)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          )}
        </svg>
      );

    case 'star':
    case 'rising-star':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 230 220" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M115 6 L154 62 L220 76 L176 128 L186 198 L115 172 L44 198 L54 128 L10 76 L76 62 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {shape === 'rising-star' && (
            <path
              d="M52 206 Q115 188 178 206"
              fill="none"
              stroke="rgba(196, 154, 72, 0.55)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      );

    case 'cloud':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M48 168 C22 168 10 148 10 120 C10 96 22 76 42 70 C44 38 72 18 112 18 C142 18 166 32 178 52 C184 50 190 48 198 48 C220 48 232 68 232 94 C232 102 230 110 227 116 C231 124 232 132 230 140 C225 158 208 168 186 168 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
          />
        </svg>
      );

    case 'tag':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 220 190" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M110 8 L208 42 L208 176 Q208 182 200 182 L20 182 Q12 182 12 176 L12 42 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="110" cy="24" r="5" fill="#180d2c" stroke="rgba(190, 168, 134, 0.85)" strokeWidth="1.5" />
        </svg>
      );

    case 'ribbon':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M14 26 L226 26 L210 95 L226 164 L14 164 L30 95 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="34" y="34" width="172" height="122" rx="4" fill="none" stroke="rgba(184, 145, 72, 0.35)" strokeWidth="1.2" />
        </svg>
      );

    case 'arch':
    case 'arch-window':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 220 220" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M18 210 L18 106 A92 92 0 0 1 202 106 L202 210 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {shape === 'arch-window' && (
            <path
              d="M30 198 L30 108 A80 80 0 0 1 190 108 L190 198 Z"
              fill="none"
              stroke="rgba(184, 145, 72, 0.48)"
              strokeWidth="1.4"
            />
          )}
        </svg>
      );

    case 'sun':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 230 230" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M115 6 L128 24 L151 12 L158 34 L184 30 L183 53 L208 58 L200 81 L222 94 L207 113 L222 133 L201 146 L208 169 L183 174 L184 198 L158 194 L151 217 L128 205 L115 224 L102 205 L79 217 L72 194 L46 198 L47 174 L22 169 L29 146 L8 133 L23 113 L8 94 L30 81 L22 58 L47 53 L46 30 L72 34 L79 12 L102 24 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="115" cy="115" r="88" fill="none" stroke="rgba(184, 145, 72, 0.35)" strokeWidth="1.2" />
        </svg>
      );

    case 'lantern':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 220 230" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <rect x="80" y="10" width="60" height="14" rx="5" fill="#e6cfa0" stroke={stroke} strokeWidth="1.5" />
          <path
            d="M66 24 L154 24 Q194 74 194 122 Q194 176 154 202 L66 202 Q26 176 26 122 Q26 74 66 24 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
          />
          <rect x="74" y="202" width="72" height="14" rx="5" fill="#e6cfa0" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );

    case 'crescent':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 230 220" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <circle cx="115" cy="110" r="104" fill={fillUrl} stroke={stroke} strokeWidth="2" />
          <path
            d="M174 34 A78 78 0 0 1 174 186 A62 62 0 0 0 174 34 Z"
            fill="rgba(212, 174, 94, 0.25)"
          />
          <circle cx="182" cy="46" r="4" fill="#c59a45" opacity="0.7" />
        </svg>
      );

    case 'lotus':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 230 215" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <path
            d="M42 156 Q16 124 22 86 Q56 98 70 134"
            fill="#f2e4cd"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M188 156 Q214 124 208 86 Q174 98 160 134"
            fill="#f2e4cd"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path
            d="M115 10 C166 28 200 72 200 128 C200 176 164 204 115 204 C66 204 30 176 30 128 C30 72 64 28 115 10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
          />
        </svg>
      );

    case 'envelope':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <rect x="8" y="16" width="224" height="164" rx="8" fill={fillUrl} stroke={stroke} strokeWidth="2" />
          <path d="M10 20 L120 96 L230 20" fill="none" stroke="rgba(184, 145, 72, 0.55)" strokeWidth="1.8" />
          <circle cx="120" cy="96" r="10" fill="#c89d4c" opacity="0.85" />
        </svg>
      );

    case 'scroll':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 240 200" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <rect x="24" y="24" width="192" height="152" rx="6" fill={fillUrl} stroke={stroke} strokeWidth="2" />
          <rect x="12" y="14" width="216" height="18" rx="9" fill="#eadbc2" stroke={stroke} strokeWidth="1.8" />
          <rect x="12" y="168" width="216" height="18" rx="9" fill="#eadbc2" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );

    case 'postcard':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 240 185" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <rect x="8" y="10" width="224" height="165" rx="4" fill={fillUrl} stroke={stroke} strokeWidth="2" />
          <rect x="192" y="20" width="28" height="32" rx="2" fill="none" stroke="rgba(184, 145, 72, 0.6)" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="16" y1="22" x2="80" y2="22" stroke="rgba(184, 145, 72, 0.45)" strokeWidth="1.4" />
        </svg>
      );

    case 'bottle':
      return (
        <svg className="shape-svg-bg" viewBox="0 0 210 240" preserveAspectRatio="none" aria-hidden="true">
          {defs}
          <rect x="84" y="6" width="42" height="12" rx="4" fill="#c89d4c" opacity="0.85" />
          <path
            d="M86 18 L124 18 L124 44 L176 82 Q196 98 196 124 L196 216 Q196 230 180 230 L30 230 Q14 230 14 216 L14 124 Q14 98 34 82 L86 44 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="2"
          />
        </svg>
      );

    default:
      return null;
  }
}
