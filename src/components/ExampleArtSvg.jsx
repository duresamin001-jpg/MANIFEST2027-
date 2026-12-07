// Original inline SVG illustrations encoded as lightweight data URIs for Example boards.
// Zero real people's photos and zero external/copyrighted images.

function svgToDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const EXAMPLE_ART = {
  sunrise: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2a174a"/>
          <stop offset="52%" stop-color="#8b4d7c"/>
          <stop offset="100%" stop-color="#f3be7a"/>
        </linearGradient>
        <radialGradient id="sun" cx="50%" cy="64%" r="34%">
          <stop offset="0%" stop-color="#fff4cc"/>
          <stop offset="65%" stop-color="#f5c96f"/>
          <stop offset="100%" stop-color="#f5c96f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="320" height="320" fill="url(#sky)"/>
      <circle cx="160" cy="204" r="96" fill="url(#sun)"/>
      <circle cx="160" cy="204" r="38" fill="#ffe9a6"/>
      <path d="M0 220 Q90 198 180 218 T320 210 L320 320 L0 320 Z" fill="#23123f"/>
      <path d="M0 248 Q110 228 210 250 T320 242 L320 320 L0 320 Z" fill="#140926"/>
    </svg>
  `),
  mountains: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#190e33"/>
          <stop offset="65%" stop-color="#53326e"/>
          <stop offset="100%" stop-color="#d594a3"/>
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill="url(#msky)"/>
      <circle cx="242" cy="76" r="24" fill="#f7e2aa" opacity="0.9"/>
      <circle cx="72" cy="54" r="2" fill="#fff"/>
      <circle cx="136" cy="40" r="1.8" fill="#fff"/>
      <path d="M0 245 L88 128 L166 226 L232 142 L320 245 L320 320 L0 320 Z" fill="#2b174b"/>
      <path d="M88 128 L112 162 L94 156 L78 166 Z" fill="#f6e9d5" opacity="0.75"/>
      <path d="M232 142 L254 172 L235 166 L218 176 Z" fill="#f6e9d5" opacity="0.7"/>
      <path d="M0 264 L120 196 L214 260 L320 212 L320 320 L0 320 Z" fill="#140926"/>
    </svg>
  `),
  sea: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="seasky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1a1036"/>
          <stop offset="55%" stop-color="#69427c"/>
          <stop offset="100%" stop-color="#eab69f"/>
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#37245e"/>
          <stop offset="100%" stop-color="#110824"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#seasky)"/>
      <circle cx="160" cy="176" r="34" fill="#ffe7ad"/>
      <rect y="190" width="320" height="130" fill="url(#water)"/>
      <path d="M116 206 L204 206 M128 224 L192 224 M140 242 L180 242" stroke="#f7d694" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      <path d="M0 256 Q80 246 160 256 T320 256" fill="none" stroke="#9984c4" stroke-width="2" opacity="0.5"/>
      <path d="M0 282 Q90 272 180 282 T320 282" fill="none" stroke="#9984c4" stroke-width="2" opacity="0.35"/>
    </svg>
  `),
  books: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <rect width="320" height="320" fill="#1a0e32"/>
      <circle cx="250" cy="68" r="46" fill="#e4c378" opacity="0.16"/>
      <rect x="44" y="236" width="232" height="14" rx="4" fill="#c79e54"/>
      <rect x="66" y="196" width="176" height="38" rx="6" fill="#4f2c6f" stroke="#e4c378" stroke-width="2"/>
      <rect x="78" y="160" width="152" height="34" rx="6" fill="#8f4f73" stroke="#f6e4b4" stroke-width="2"/>
      <rect x="96" y="126" width="122" height="32" rx="6" fill="#f4ead8" stroke="#c79e54" stroke-width="2"/>
      <path d="M214 96 C214 78 242 78 242 96 L242 126 L214 126 Z" fill="#f4ead8"/>
      <path d="M242 100 C254 100 254 118 242 118" fill="none" stroke="#f4ead8" stroke-width="4"/>
      <path d="M222 72 Q226 60 222 50 M234 72 Q238 60 234 50" fill="none" stroke="#e4c378" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `),
  garden: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <rect width="320" height="320" fill="#180e30"/>
      <path d="M60 280 L60 120 A100 100 0 0 1 260 120 L260 280 Z" fill="#2b194d" stroke="#e4c378" stroke-width="3"/>
      <path d="M160 268 L160 132" stroke="#8cb89b" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="132" cy="202" rx="22" ry="10" transform="rotate(-24 132 202)" fill="#7ca88b"/>
      <ellipse cx="188" cy="184" rx="22" ry="10" transform="rotate(24 188 184)" fill="#7ca88b"/>
      <circle cx="160" cy="118" r="22" fill="#e69ab5"/>
      <circle cx="160" cy="118" r="9" fill="#f7e2aa"/>
      <circle cx="104" cy="142" r="14" fill="#d9b468" opacity="0.85"/>
      <circle cx="216" cy="146" r="14" fill="#c79ee6" opacity="0.85"/>
    </svg>
  `),
  nightSky: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="ns" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b0517"/>
          <stop offset="100%" stop-color="#2a164c"/>
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill="url(#ns)"/>
      <path d="M174 58 A42 42 0 1 0 212 126 A34 34 0 1 1 174 58 Z" fill="#f7e2aa"/>
      <circle cx="74" cy="74" r="3" fill="#fff3ce"/>
      <circle cx="118" cy="112" r="2.2" fill="#fff"/>
      <circle cx="246" cy="158" r="2.8" fill="#fff3ce"/>
      <circle cx="88" cy="182" r="2" fill="#fff"/>
      <path d="M110 72 L113 82 L123 85 L113 88 L110 98 L107 88 L97 85 L107 82 Z" fill="#f7e2aa"/>
      <path d="M0 264 Q80 232 165 256 T320 248 L320 320 L0 320 Z" fill="#120822"/>
    </svg>
  `),
  travel: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="tr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#211240"/>
          <stop offset="100%" stop-color="#61376d"/>
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill="url(#tr)"/>
      <circle cx="160" cy="160" r="96" fill="none" stroke="#e4c378" stroke-width="2.5" stroke-dasharray="6 5"/>
      <path d="M72 198 Q160 110 248 134" fill="none" stroke="#f7e2aa" stroke-width="2.5" stroke-dasharray="5 5"/>
      <polygon points="244,124 268,136 242,148 250,136" fill="#f7e2aa"/>
      <circle cx="72" cy="198" r="8" fill="#e69ab5"/>
      <rect x="118" y="214" width="84" height="54" rx="8" fill="#f5ede0" stroke="#c79e54" stroke-width="2.5"/>
      <path d="M144 214 L144 202 L176 202 L176 214" fill="none" stroke="#c79e54" stroke-width="3"/>
    </svg>
  `),
};
