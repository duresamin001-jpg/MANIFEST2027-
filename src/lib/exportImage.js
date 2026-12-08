// Crisp full-board Canvas PNG exporter for Manifest 2027
// Sizes:
// - post:   1080 x 1350 (Instagram post 4:5)
// - story:  1080 x 1920 (Instagram story / WhatsApp status 9:16)
// - wide:   1200 x 627  (LinkedIn wide)
// - square: 1080 x 1080 (Square 1:1)
// Captures EVERY visible item (!item.hidden) in its real position, shape, scale & tilt,
// plus shared-dream strings, board title, velvet backdrop and non-overlapping corner watermark.

import { DREAMS_INSPIRATIONS } from '../data/ideaPrompts';

export const EXPORT_SIZES = {
  post: { width: 1080, height: 1350, label: 'Portrait Post (4:5)', shortLabel: '4:5 Post' },
  story: { width: 1080, height: 1920, label: 'Story / WhatsApp (9:16)', shortLabel: '9:16 Story' },
  wide: { width: 1200, height: 627, label: 'Wide LinkedIn (1200×627)', shortLabel: 'LinkedIn' },
  square: { width: 1080, height: 1080, label: 'Square (1:1)', shortLabel: '1:1 Square' },
};

const VIRTUAL_BOARD_W = 1040;
const VIRTUAL_BOARD_H = 660;

const FONT_TITLE = '"Cormorant Garamond", "Noto Sans Arabic", "Noto Sans Devanagari", Georgia, serif';
const FONT_BODY = '"DM Sans", "Noto Sans Arabic", "Noto Sans Devanagari", "Nirmala UI", system-ui, sans-serif';
const FONT_TYPE = '"Special Elite", "Courier New", monospace';
const FONT_HAND = '"La Belle Aurore", "Cormorant Garamond", cursive, serif';
const FONT_CASSETTE = '"Homemade Apple", "La Belle Aurore", cursive, serif';

function hasNonLatin(str) {
  return /[^\u0000-\u024F\s\p{P}\p{S}]/u.test(str || '');
}

function hasRtl(str) {
  return /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(str || '');
}

export async function ensureExportFontsLoaded() {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.ready;
  } catch {
    // Ignore readiness errors and proceed with explicit loads
  }
  const descriptors = [
    '500 24px "Cormorant Garamond"',
    'italic 500 24px "Cormorant Garamond"',
    '600 44px "Cormorant Garamond"',
    '700 32px "Cormorant Garamond"',
    '400 18px "DM Sans"',
    '600 18px "DM Sans"',
    '400 18px "Special Elite"',
    '400 18px "La Belle Aurore"',
    '400 16px "Homemade Apple"',
  ];
  await Promise.allSettled(descriptors.map((d) => document.fonts.load(d)));
}

function decodeHtmlImage(src, { useCors = false } = {}) {
  return new Promise((resolve) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const timer = window.setTimeout(() => done(null), 9000);
    img.onload = async () => {
      window.clearTimeout(timer);
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch {
        // Proceed if already loaded
      }
      if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
        done(img);
      } else {
        done(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    img.src = src;
  });
}

async function loadImageSafe(src) {
  if (!src || typeof src !== 'string') return { img: null, failed: false };
  const trimmed = src.trim();
  const isDataOrBlob = trimmed.startsWith('data:') || trimmed.startsWith('blob:');

  // 1. Direct decode (without crossOrigin for data:/blob: to avoid Safari quirks; with anonymous for URLs)
  const direct = await decodeHtmlImage(trimmed, { useCors: !isDataOrBlob });
  if (direct) return { img: direct, failed: false };

  // 2. Fallback via CORS fetch -> object URL (never taints canvas)
  if (!isDataOrBlob && typeof fetch === 'function') {
    try {
      const res = await fetch(trimmed, { mode: 'cors', credentials: 'omit' });
      if (res.ok) {
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        try {
          const fromBlob = await decodeHtmlImage(objUrl, { useCors: false });
          if (fromBlob) {
            return { img: fromBlob, failed: false, revokeUrl: objUrl };
          }
        } catch {
          // ignore
        }
        URL.revokeObjectURL(objUrl);
      }
    } catch {
      // Blocked by CORS or network error -> return soft placeholder flag
    }
  }

  return { img: null, failed: true };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function strokeAndFillSvgPath(ctx, pathStr, fillStyle, strokeStyle, lineWidth = 2) {
  if (typeof Path2D !== 'undefined') {
    const p = new Path2D(pathStr);
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill(p);
    }
    if (strokeStyle && lineWidth > 0) {
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.stroke(p);
    }
  }
}

// Mirrors src/components/NoteShapeSvg.jsx geometry faithfully inside [-w/2..w/2, -h/2..h/2]
function drawNoteSilhouette(ctx, shape, w, h, isDark) {
  if (!shape || shape === 'classic') {
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 4);
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (isDark === 'word') {
      g.addColorStop(0, '#281548');
      g.addColorStop(1, '#1c0f33');
    } else if (isDark) {
      g.addColorStop(0, '#251542');
      g.addColorStop(1, '#1a0d30');
    } else {
      g.addColorStop(0, '#faf3e7');
      g.addColorStop(1, '#efe2cc');
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = isDark ? 'rgba(228, 195, 120, 0.52)' : 'rgba(190, 168, 134, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    return;
  }

  const viewBoxes = {
    heart: [220, 210],
    circle: [220, 220],
    badge: [220, 220],
    star: [230, 220],
    'rising-star': [230, 220],
    cloud: [240, 190],
    tag: [220, 190],
    ribbon: [240, 190],
    arch: [220, 220],
    'arch-window': [220, 220],
    sun: [230, 230],
    lantern: [220, 230],
    crescent: [230, 220],
    lotus: [230, 215],
    envelope: [240, 190],
    scroll: [240, 200],
    postcard: [240, 185],
    bottle: [210, 240],
  };

  const [vw, vh] = viewBoxes[shape] || [220, 220];
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  ctx.scale(w / vw, h / vh);

  const grad = ctx.createLinearGradient(0, 0, 0, vh);
  if (isDark && shape !== 'classic') {
    // Only quotes or word-dark would pass true; keep shaped word cream like theme.css
    grad.addColorStop(0, '#251542');
    grad.addColorStop(1, '#1a0d30');
  } else {
    grad.addColorStop(0, '#faf3e7');
    grad.addColorStop(1, '#efe2cc');
  }
  const stroke = isDark ? 'rgba(228, 195, 120, 0.58)' : 'rgba(190, 168, 134, 0.78)';

  if (shape === 'heart') {
    strokeAndFillSvgPath(
      ctx,
      'M110 198 C102 192 14 136 14 68 C14 31 44 10 74 10 C92 10 104 20 110 31 C116 20 128 10 146 10 C176 10 206 31 206 68 C206 136 118 192 110 198 Z',
      grad,
      stroke,
      2
    );
  } else if (shape === 'circle' || shape === 'badge') {
    ctx.beginPath();
    ctx.arc(110, 110, 104, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (shape === 'badge') {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(110, 110, 94, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(184, 145, 72, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  } else if (shape === 'star' || shape === 'rising-star') {
    strokeAndFillSvgPath(
      ctx,
      'M115 6 L154 62 L220 76 L176 128 L186 198 L115 172 L44 198 L54 128 L10 76 L76 62 Z',
      grad,
      stroke,
      2
    );
    if (shape === 'rising-star') {
      strokeAndFillSvgPath(ctx, 'M52 206 Q115 188 178 206', null, 'rgba(196, 154, 72, 0.55)', 2);
    }
  } else if (shape === 'cloud') {
    strokeAndFillSvgPath(
      ctx,
      'M48 168 C22 168 10 148 10 120 C10 96 22 76 42 70 C44 38 72 18 112 18 C142 18 166 32 178 52 C184 50 190 48 198 48 C220 48 232 68 232 94 C232 102 230 110 227 116 C231 124 232 132 230 140 C225 158 208 168 186 168 Z',
      grad,
      stroke,
      2
    );
  } else if (shape === 'tag') {
    strokeAndFillSvgPath(
      ctx,
      'M110 8 L208 42 L208 176 Q208 182 200 182 L20 182 Q12 182 12 176 L12 42 Z',
      grad,
      stroke,
      2
    );
    ctx.beginPath();
    ctx.arc(110, 24, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#180d2c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 168, 134, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (shape === 'ribbon') {
    strokeAndFillSvgPath(
      ctx,
      'M14 26 L226 26 L210 95 L226 164 L14 164 L30 95 Z',
      grad,
      stroke,
      2
    );
    drawRoundedRect(ctx, 34, 34, 172, 122, 4);
    ctx.strokeStyle = 'rgba(184, 145, 72, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (shape === 'arch' || shape === 'arch-window') {
    strokeAndFillSvgPath(
      ctx,
      'M18 210 L18 106 A92 92 0 0 1 202 106 L202 210 Z',
      grad,
      stroke,
      2
    );
    if (shape === 'arch-window') {
      strokeAndFillSvgPath(
        ctx,
        'M30 198 L30 108 A80 80 0 0 1 190 108 L190 198 Z',
        null,
        'rgba(184, 145, 72, 0.48)',
        1.4
      );
    }
  } else if (shape === 'sun') {
    strokeAndFillSvgPath(
      ctx,
      'M115 6 L128 24 L151 12 L158 34 L184 30 L183 53 L208 58 L200 81 L222 94 L207 113 L222 133 L201 146 L208 169 L183 174 L184 198 L158 194 L151 217 L128 205 L115 224 L102 205 L79 217 L72 194 L46 198 L47 174 L22 169 L29 146 L8 133 L23 113 L8 94 L30 81 L22 58 L47 53 L46 30 L72 34 L79 12 L102 24 Z',
      grad,
      stroke,
      1.8
    );
    ctx.beginPath();
    ctx.arc(115, 115, 88, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(184, 145, 72, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (shape === 'lantern') {
    strokeAndFillSvgPath(
      ctx,
      'M66 24 L154 24 Q194 74 194 122 Q194 176 154 202 L66 202 Q26 176 26 122 Q26 74 66 24 Z',
      grad,
      stroke,
      2
    );
    ctx.shadowColor = 'transparent';
    drawRoundedRect(ctx, 80, 10, 60, 14, 5);
    ctx.fillStyle = '#e6cfa0';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawRoundedRect(ctx, 74, 202, 72, 14, 5);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'crescent') {
    ctx.beginPath();
    ctx.arc(115, 110, 104, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(115, 110, 102, 0, Math.PI * 2);
    ctx.clip();
    strokeAndFillSvgPath(
      ctx,
      'M174 34 A78 78 0 0 1 174 186 A62 62 0 0 0 174 34 Z',
      'rgba(212, 174, 94, 0.25)',
      null,
      0
    );
    ctx.restore();
    ctx.beginPath();
    ctx.arc(182, 46, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(197, 154, 69, 0.72)';
    ctx.fill();
  } else if (shape === 'lotus') {
    strokeAndFillSvgPath(ctx, 'M42 156 Q16 124 22 86 Q56 98 70 134', '#f2e4cd', stroke, 1.6);
    strokeAndFillSvgPath(ctx, 'M188 156 Q214 124 208 86 Q174 98 160 134', '#f2e4cd', stroke, 1.6);
    strokeAndFillSvgPath(
      ctx,
      'M115 10 C166 28 200 72 200 128 C200 176 164 204 115 204 C66 204 30 176 30 128 C30 72 64 28 115 10 Z',
      grad,
      stroke,
      2
    );
  } else if (shape === 'envelope') {
    drawRoundedRect(ctx, 8, 16, 224, 164, 8);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    strokeAndFillSvgPath(ctx, 'M10 20 L120 96 L230 20', null, 'rgba(184, 145, 72, 0.34)', 1.6);
    ctx.beginPath();
    ctx.arc(120, 96, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(200, 157, 76, 0.28)';
    ctx.fill();
  } else if (shape === 'scroll') {
    drawRoundedRect(ctx, 24, 24, 192, 152, 6);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, 12, 14, 216, 18, 9);
    ctx.fillStyle = '#eadbc2';
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 12, 168, 216, 18, 9);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'postcard') {
    drawRoundedRect(ctx, 8, 10, 224, 165, 4);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([3, 2]);
    drawRoundedRect(ctx, 192, 20, 28, 32, 2);
    ctx.strokeStyle = 'rgba(184, 145, 72, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(16, 22);
    ctx.lineTo(80, 22);
    ctx.strokeStyle = 'rgba(184, 145, 72, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (shape === 'bottle') {
    strokeAndFillSvgPath(
      ctx,
      'M86 18 L124 18 L124 44 L176 82 Q196 98 196 124 L196 216 Q196 230 180 230 L30 230 Q14 230 14 216 L14 124 Q14 98 34 82 L86 44 Z',
      grad,
      stroke,
      2
    );
    ctx.shadowColor = 'transparent';
    drawRoundedRect(ctx, 84, 6, 42, 12, 4);
    ctx.fillStyle = 'rgba(200, 157, 76, 0.88)';
    ctx.fill();
  }

  ctx.restore();
}

function getShapeLayoutSpec(shape, textLen = 0) {
  const specs = {
    heart: { w: 236, h: 218, pt: 46, pr: 48, pb: 52, pl: 48, centered: true, centerFooter: true, pinDy: 0.09 },
    circle: { w: 222, h: 222, pt: 44, pr: 42, pb: 44, pl: 42, centered: true, centerFooter: true, pinDy: 0.03 },
    badge: { w: 226, h: 226, pt: 46, pr: 42, pb: 42, pl: 42, centered: true, centerFooter: true, pinDy: 0.03 },
    star: { w: 270, h: 264, pt: 82, pr: 70, pb: 64, pl: 70, centered: true, centerFooter: true, pinDy: 0.04 },
    'rising-star': { w: 256, h: 246, pt: 72, pr: 62, pb: 58, pl: 62, centered: true, centerFooter: true, pinDy: 0.04 },
    sun: { w: 252, h: 252, pt: 54, pr: 52, pb: 52, pl: 52, centered: true, centerFooter: true, pinDy: 0.04 },
    cloud: { w: 268, h: 218, pt: 64, pr: 54, pb: 38, pl: 58, centered: false, pinDy: 0.1 },
    tag: { w: 226, h: 198, pt: 42, pr: 22, pb: 18, pl: 22, centered: false, pinDy: 0.04 },
    ribbon: { w: 246, h: 188, pt: 34, pr: 40, pb: 30, pl: 40, centered: true, pinDy: 0.14 },
    arch: { w: 224, h: 224, pt: 52, pr: 30, pb: 18, pl: 30, centered: true, pinDy: 0.06 },
    'arch-window': { w: 224, h: 224, pt: 52, pr: 30, pb: 18, pl: 30, centered: true, pinDy: 0.06 },
    lantern: { w: 234, h: 242, pt: 44, pr: 38, pb: 36, pl: 38, centered: false, pinDy: 0.05 },
    crescent: { w: 252, h: 244, pt: 48, pr: 60, pb: 46, pl: 48, centered: false, pinDy: 0.03 },
    lotus: { w: 242, h: 228, pt: 54, pr: 48, pb: 40, pl: 48, centered: true, centerFooter: true, pinDy: 0.05 },
    envelope: { w: 244, h: 192, pt: 34, pr: 22, pb: 18, pl: 22, centered: false, pinDy: 0.09 },
    scroll: { w: 246, h: 206, pt: 38, pr: 34, pb: 36, pl: 34, centered: false, pinDy: 0.08 },
    postcard: { w: 246, h: 186, pt: 30, pr: 36, pb: 18, pl: 20, centered: false, pinDy: 0.06 },
    bottle: { w: 226, h: 266, pt: 112, pr: 26, pb: 24, pl: 28, centered: false, pinDy: 0.03 },
  };
  if (shape && specs[shape]) {
    const base = { ...specs[shape] };
    if (textLen > 140) {
      base.w = Math.round(base.w * 1.1);
      base.h = Math.round(base.h * 1.12);
    }
    return base;
  }
  return { w: textLen > 140 ? 250 : 216, h: 158, pt: 18, pr: 15, pb: 14, pl: 15, centered: false, flexibleH: true };
}

function wrapTextLines(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else if (!current) {
        // Hard-break an extra-long single word cleanly by character
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        lines.push(current);
        current = word;
        // Handle single oversized word after pushing previous line
        if (ctx.measureText(current).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(current)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawTextLines(ctx, lines, xLeft, xCenter, xRight, startY, lineHeight, centered, color, font) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textBaseline = 'top';

  let cy = startY;
  for (const line of lines) {
    if (!line) {
      cy += lineHeight * 0.65;
      continue;
    }
    const rtl = hasRtl(line);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    if (centered) {
      ctx.textAlign = 'center';
      ctx.fillText(line, xCenter, cy);
    } else if (rtl) {
      ctx.textAlign = 'right';
      ctx.fillText(line, xRight, cy);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(line, xLeft, cy);
    }
    cy += lineHeight;
  }
  ctx.restore();
  return cy;
}

function buildBodyFont(item, fontSizePx) {
  if (item.kind === 'quote') {
    return `italic 500 ${fontSizePx}px ${FONT_TITLE}`;
  }
  if (item.specialType === 'dua' || hasNonLatin(item.text)) {
    return `500 ${fontSizePx}px ${FONT_BODY}`;
  }
  return `400 ${fontSizePx}px ${FONT_TYPE}`;
}

function getCardDisplayBody(item, idx) {
  if (item.specialType === 'revival' && item.revival) {
    const parts = [];
    const dream = item.revival.lovedDream || item.revival.delayed || '';
    const mindset = item.revival.newMindset || item.revival.newApproach || '';
    const step = item.revival.firstStep || '';
    if (dream) parts.push(`Dream I love: ${dream}`);
    if (mindset) parts.push(`2027 mindset: ${mindset}`);
    if (step) parts.push(`First step: ${step}`);
    const insp = DREAMS_INSPIRATIONS[idx % DREAMS_INSPIRATIONS.length];
    if (insp?.text) parts.push(`“${insp.text}”`);
    return parts.join('\n');
  }
  if (item.kind === 'quote') {
    return `“${item.text || ''}”`;
  }
  return item.text || '';
}

function measureCardLayout(ctx, item, idx) {
  if (item.kind === 'photo') {
    const cardW = 196;
    const imgSize = cardW - 20;
    let captionLines = [];
    if (item.caption) {
      ctx.save();
      const capFont = hasNonLatin(item.caption) ? `500 13px ${FONT_BODY}` : `400 15px ${FONT_HAND}`;
      ctx.font = capFont;
      captionLines = wrapTextLines(ctx, item.caption, cardW - 20).slice(0, 4);
      ctx.restore();
    }
    const captionH = captionLines.length > 0 ? captionLines.length * 17 + 8 : 0;
    const footerH = 22;
    const cardH = 10 + imgSize + captionH + footerH + 10;
    return { kind: 'photo', w: cardW, h: cardH, imgSize, captionLines };
  }

  if (item.kind === 'voice') {
    return { kind: 'voice', w: 214, h: 132 };
  }

  const shape = item.kind === 'message' ? item.noteShape || 'classic' : 'classic';
  const bodyText = getCardDisplayBody(item, idx);
  const spec = getShapeLayoutSpec(shape, bodyText.length);
  const innerW = Math.max(76, spec.w - spec.pl - spec.pr);

  const hasLabel =
    item.specialType === 'revival' ||
    item.specialType === 'future' ||
    item.specialType === 'word' ||
    item.specialType === 'dua';

  const headerH =
    item.specialType === 'dua'
      ? 42
      : item.specialType === 'word'
        ? 46
        : hasLabel
          ? 20
          : 0;
  const futureDateH = item.specialType === 'future' ? 16 : 0;
  const footerH = 22;

  let startFont = bodyText.length > 190 ? 11.5 : bodyText.length > 120 ? 12.5 : bodyText.length > 70 ? 13.5 : 14.5;
  if (item.kind === 'quote') startFont += 2;
  if (shape === 'star' || shape === 'rising-star' || shape === 'heart' || shape === 'crescent') {
    startFont = Math.min(startFont, 12.5);
  }

  let fontSize = startFont;
  let lines = [];
  let lineH = fontSize * 1.38;

  if (spec.flexibleH) {
    ctx.save();
    ctx.font = buildBodyFont(item, fontSize);
    lines = wrapTextLines(ctx, bodyText, innerW);
    // Step down slightly if super long
    if (lines.length > 12) {
      fontSize = Math.max(10.5, fontSize - 2);
      ctx.font = buildBodyFont(item, fontSize);
      lines = wrapTextLines(ctx, bodyText, innerW);
    }
    ctx.restore();
    lineH = fontSize * 1.4;
    const neededH = spec.pt + headerH + lines.length * lineH + futureDateH + footerH + spec.pb;
    return {
      kind: 'note',
      shape,
      w: spec.w,
      h: Math.max(spec.h, Math.min(340, Math.ceil(neededH))),
      spec,
      innerW,
      headerH,
      futureDateH,
      footerH,
      fontSize,
      lineH,
      lines,
      bodyText,
    };
  }

  const maxBodyH = Math.max(36, spec.h - spec.pt - spec.pb - headerH - futureDateH - footerH);
  ctx.save();
  while (fontSize >= 8.2) {
    ctx.font = buildBodyFont(item, fontSize);
    lines = wrapTextLines(ctx, bodyText, innerW);
    lineH = fontSize * 1.32;
    if (lines.length * lineH <= maxBodyH) break;
    fontSize -= 0.7;
  }
  ctx.restore();

  return {
    kind: 'note',
    shape,
    w: spec.w,
    h: spec.h,
    spec,
    innerW,
    headerH,
    futureDateH,
    footerH,
    fontSize: Math.max(8, fontSize),
    lineH: Math.max(8, fontSize) * 1.32,
    lines,
    bodyText,
  };
}

function drawFastener(ctx, style, cardTopY) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  if (style === 'pin') {
    const py = cardTopY - 1;
    const g = ctx.createRadialGradient(-2, py - 2, 1, 0, py, 7.5);
    g.addColorStop(0, '#fff5d6');
    g.addColorStop(0.6, '#d4aa57');
    g.addColorStop(1, '#8c6623');
    ctx.beginPath();
    ctx.arc(0, py, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 245, 214, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (style === 'clip') {
    const cy = cardTopY - 10;
    ctx.strokeStyle = '#e4c378';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, cy + 4, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, cy + 8);
    ctx.lineTo(9, cy + 8);
    ctx.lineTo(7, cy + 20);
    ctx.lineTo(-7, cy + 20);
    ctx.closePath();
    const g = ctx.createLinearGradient(-9, cy, 9, cy + 20);
    g.addColorStop(0, '#fff2c9');
    g.addColorStop(0.55, '#d8b05d');
    g.addColorStop(1, '#946e28');
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    // Translucent paper masking tape
    ctx.save();
    ctx.translate(0, cardTopY - 1);
    ctx.rotate((-3 * Math.PI) / 180);
    const g = ctx.createLinearGradient(-32, 0, 32, 0);
    g.addColorStop(0, 'rgba(238, 224, 195, 0.56)');
    g.addColorStop(0.5, 'rgba(250, 242, 224, 0.78)');
    g.addColorStop(1, 'rgba(235, 219, 188, 0.54)');
    ctx.fillStyle = g;
    ctx.fillRect(-32, -8, 64, 16);
    ctx.restore();
  }
  ctx.restore();
}

function drawFooterPill(ctx, item, leftX, rightX, footerY, isDarkText, cardW, centerSingle = false) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.direction = 'ltr';

  const stamp = `${item.dateStamp || '2027'}${item.edited ? ' · edited' : ''}`;
  const hasShared = (item.taggedFriends || []).length > 0;
  const hasCheers = (item.cheers || 0) > 0;

  let badgeLabel = '';
  if (hasShared) {
    const names = item.isSharedCopy
      ? item.ownerName
      : item.taggedFriends.map((t) => t.name).join(', ');
    badgeLabel = `together · ${names}`;
  }
  if (hasCheers && !badgeLabel) {
    badgeLabel = `♥ ${item.cheers}`;
  } else if (hasCheers && badgeLabel) {
    badgeLabel = `♥ ${item.cheers} · ${badgeLabel}`;
  }

  if (centerSingle && !badgeLabel) {
    ctx.fillStyle = isDarkText ? 'rgba(217, 222, 235, 0.72)' : 'rgba(138, 74, 85, 0.88)';
    ctx.font = `400 10px ${FONT_TYPE}`;
    ctx.textAlign = 'center';
    ctx.fillText(stamp, (leftX + rightX) / 2, footerY);
    ctx.restore();
    return;
  }

  ctx.fillStyle = isDarkText ? 'rgba(217, 222, 235, 0.72)' : 'rgba(138, 74, 85, 0.88)';
  ctx.font = `400 10px ${FONT_TYPE}`;
  ctx.textAlign = 'left';
  ctx.fillText(stamp, leftX, footerY);

  if (badgeLabel) {
    ctx.font = `600 9.5px ${FONT_BODY}`;
    const maxW = Math.max(60, cardW - 88);
    let label = badgeLabel;
    while (ctx.measureText(label).width > maxW && label.length > 8) {
      label = `${label.slice(0, -2)}…`;
    }
    const textW = ctx.measureText(label).width;
    const pillW = textW + 12;
    const pillH = 16;
    const px = rightX - pillW;
    const py = footerY - 11.5;

    if (hasShared) {
      drawRoundedRect(ctx, px, py, pillW, pillH, 8);
      ctx.fillStyle = isDarkText ? 'rgba(228, 195, 120, 0.16)' : 'rgba(228, 195, 120, 0.24)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 154, 72, 0.48)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = isDarkText ? '#f6e4b4' : '#7c5617';
    ctx.textAlign = 'right';
    ctx.fillText(label, rightX - (hasShared ? 6 : 0), footerY);
  }
  ctx.restore();
}

function drawDuaAccent(ctx, centerX, topY) {
  ctx.save();
  ctx.translate(centerX - 32, topY);
  ctx.strokeStyle = 'rgba(197, 154, 69, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, 19);
  ctx.bezierCurveTo(18, 5, 46, 5, 54, 19);
  ctx.stroke();

  if (typeof Path2D !== 'undefined') {
    const moon = new Path2D('M33 4 A6.8 6.8 0 1 0 38.2 15.6 A5.4 5.4 0 1 1 33 4 Z');
    ctx.fillStyle = '#c59a45';
    ctx.fill(moon);
  }
  ctx.beginPath();
  ctx.arc(39.5, 8, 1.2, 0, Math.PI * 2);
  ctx.fillStyle = '#c59a45';
  ctx.fill();
  ctx.restore();
}

function drawCardAtVirtual(ctx, entry, photoMap) {
  const { item, layout, centerX, centerY, rotRad, scale } = entry;
  const { w, h } = layout;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotRad);
  ctx.scale(scale, scale);

  // Drop shadow anchored per card
  ctx.shadowColor = 'rgba(4, 1, 10, 0.56)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 9;

  if (item.kind === 'photo') {
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fillStyle = '#faf6ef';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const pad = 10;
    const imgSize = layout.imgSize;
    const photoEntry = item.imageUrl ? photoMap.get(item.imageUrl) : null;
    const img = photoEntry?.img || null;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2 + pad, -h / 2 + pad, imgSize, imgSize);
    ctx.clip();

    if (img) {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const fitScale = Math.max(imgSize / iw, imgSize / ih);
      const dw = iw * fitScale;
      const dh = ih * fitScale;
      ctx.drawImage(img, -dw / 2, -h / 2 + pad + (imgSize - dh) / 2, dw, dh);
    } else {
      // Soft midnight-purple placeholder with gold star accent
      const pg = ctx.createLinearGradient(-w / 2 + pad, -h / 2 + pad, w / 2 - pad, -h / 2 + pad + imgSize);
      pg.addColorStop(0, '#241342');
      pg.addColorStop(1, '#140928');
      ctx.fillStyle = pg;
      ctx.fillRect(-w / 2 + pad, -h / 2 + pad, imgSize, imgSize);

      ctx.fillStyle = '#f6e4b4';
      ctx.textAlign = 'center';
      ctx.font = `600 13px ${FONT_BODY}`;
      ctx.fillText('Photo unavailable', 0, -h / 2 + pad + imgSize / 2 + 4);
    }
    ctx.restore();

    let nextY = -h / 2 + pad + imgSize + 6;
    if (layout.captionLines.length > 0) {
      const capFont = hasNonLatin(item.caption) ? `500 13px ${FONT_BODY}` : `400 15px ${FONT_HAND}`;
      nextY = drawTextLines(
        ctx,
        layout.captionLines,
        -w / 2 + pad,
        0,
        w / 2 - pad,
        nextY,
        17,
        false,
        '#2b1f38',
        capFont
      );
    }

    drawFooterPill(ctx, item, -w / 2 + pad, w / 2 - pad, h / 2 - 8, false, w);
  } else if (item.kind === 'voice') {
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 10);
    const vg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    vg.addColorStop(0, '#2d1b42');
    vg.addColorStop(1, '#1c102b');
    ctx.fillStyle = vg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Cream cassette label strip
    const lx = -w / 2 + 11;
    const ly = -h / 2 + 10;
    const lw = w - 22;
    drawRoundedRect(ctx, lx, ly, lw, 38, 6);
    ctx.fillStyle = '#f5ecdc';
    ctx.fill();

    ctx.fillStyle = '#2b1d39';
    const titleStr = item.title || item.text || 'Voice Note';
    ctx.font = hasNonLatin(titleStr) ? `600 11px ${FONT_BODY}` : `400 11px ${FONT_CASSETTE}`;
    ctx.textBaseline = 'top';
    let shownTitle = titleStr;
    while (ctx.measureText(shownTitle).width > lw - 16 && shownTitle.length > 4) {
      shownTitle = `${shownTitle.slice(0, -2)}…`;
    }
    ctx.direction = hasRtl(shownTitle) ? 'rtl' : 'ltr';
    ctx.textAlign = hasRtl(shownTitle) ? 'right' : 'left';
    ctx.fillText(shownTitle, hasRtl(shownTitle) ? lx + lw - 8 : lx + 8, ly + 6);
    ctx.direction = 'ltr';

    ctx.fillStyle = '#745b7e';
    ctx.font = `500 9.5px ${FONT_BODY}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${item.dateStamp || '2027'}${item.edited ? ' · edited' : ''}`, lx + 8, ly + 23);

    const sec = Number(item.durationSec) || 0;
    const mins = Math.floor(sec / 60);
    const rem = Math.floor(sec % 60);
    const durLabel = `${mins}:${String(rem).padStart(2, '0')}`;
    ctx.textAlign = 'right';
    ctx.fillText(durLabel, lx + lw - 8, ly + 23);

    // Dark cassette tape window
    const wy = ly + 46;
    drawRoundedRect(ctx, lx, wy, lw, 40, 7);
    ctx.fillStyle = 'rgba(12, 6, 24, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Play circle
    ctx.beginPath();
    ctx.arc(lx + 21, wy + 20, 13, 0, Math.PI * 2);
    const pg = ctx.createLinearGradient(lx + 8, wy + 7, lx + 34, wy + 33);
    pg.addColorStop(0, '#f0d394');
    pg.addColorStop(1, '#cda14c');
    ctx.fillStyle = pg;
    ctx.fill();

    // Play triangle
    ctx.beginPath();
    ctx.moveTo(lx + 18, wy + 14);
    ctx.lineTo(lx + 18, wy + 26);
    ctx.lineTo(lx + 27, wy + 20);
    ctx.closePath();
    ctx.fillStyle = '#20122f';
    ctx.fill();

    // Waveform bars
    const bars = [7, 13, 10, 16, 9, 14, 18, 11, 15, 8, 12];
    const barStartX = lx + 44;
    const barGap = 8;
    ctx.fillStyle = 'rgba(228, 195, 120, 0.65)';
    for (let i = 0; i < bars.length; i++) {
      const bh = bars[i];
      drawRoundedRect(ctx, barStartX + i * barGap, wy + 20 - bh / 2, 3, bh, 1.5);
      ctx.fill();
    }

    // Reel dot
    ctx.save();
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.arc(lx + lw - 16, wy + 20, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Footer
    ctx.fillStyle = '#f6e4b4';
    ctx.font = `600 9.5px ${FONT_BODY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('VOICE NOTE', lx, h / 2 - 10);

    if ((item.cheers || 0) > 0 || (item.taggedFriends || []).length > 0) {
      ctx.fillStyle = '#e4c378';
      ctx.textAlign = 'right';
      const rightTag = (item.taggedFriends || []).length > 0 ? 'together' : `♥ ${item.cheers}`;
      ctx.fillText(rightTag, lx + lw, h / 2 - 10);
    }
  } else {
    const { shape, spec, lines, fontSize, lineH, headerH } = layout;
    const isClassicDarkWord = item.specialType === 'word' && shape === 'classic';
    const isDark = item.kind === 'quote' || isClassicDarkWord;

    drawNoteSilhouette(ctx, shape, w, h, isClassicDarkWord ? 'word' : isDark);
    ctx.shadowColor = 'transparent';

    const leftX = -w / 2 + spec.pl;
    const rightX = w / 2 - spec.pr;
    const centerXBox = (leftX + rightX) / 2;
    let cy = -h / 2 + spec.pt;

    // Special headings / accents
    if (item.specialType === 'dua') {
      drawDuaAccent(ctx, centerXBox, cy);
      cy += 22;
      ctx.fillStyle = '#8f6b29';
      let labelSize = 9.5;
      const duaHead = `DUA / PRAYER${item.duaFor ? ` · FOR ${item.duaFor.toUpperCase()}` : ''}`;
      let shownHead = duaHead;
      ctx.font = `700 ${labelSize}px ${FONT_BODY}`;
      while (ctx.measureText(shownHead).width > layout.innerW && labelSize > 7) {
        labelSize -= 0.5;
        ctx.font = `700 ${labelSize}px ${FONT_BODY}`;
      }
      while (ctx.measureText(shownHead).width > layout.innerW && shownHead.length > 10) {
        shownHead = `${shownHead.slice(0, -2)}…`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(shownHead, centerXBox, cy);
      cy += 18;
    } else if (item.specialType === 'word') {
      ctx.fillStyle = isDark ? '#e4c378' : '#8f6b29';
      ctx.font = `700 9.5px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('WORD OF 2027', centerXBox, cy);
      cy += 14;

      const headline = (item.text || '').split(/[\s—-]+/)[0]?.toUpperCase() || '2027';
      ctx.fillStyle = isDark ? '#f6e4b4' : '#6b4714';
      ctx.font = `700 22px ${FONT_TITLE}`;
      ctx.fillText(headline.slice(0, 16), centerXBox, cy);
      cy += 28;
    } else if (item.specialType === 'revival') {
      ctx.fillStyle = '#8f6b29';
      ctx.font = `700 8.5px ${FONT_BODY}`;
      ctx.textAlign = spec.centered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('DREAMS I NEVER GAVE UP ON', spec.centered ? centerXBox : leftX, cy);
      cy += 16;
    } else if (item.specialType === 'future') {
      ctx.fillStyle = '#8f6b29';
      ctx.font = `700 8.5px ${FONT_BODY}`;
      ctx.textAlign = spec.centered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('MESSAGE TO FUTURE ME', spec.centered ? centerXBox : leftX, cy);
      cy += 16;
    }

    const bodyColor = isClassicDarkWord ? '#f8f2ff' : isDark ? '#f6e4b4' : '#241b2e';
    const bodyFont = buildBodyFont(item, fontSize);
    const bodyEndY = drawTextLines(
      ctx,
      lines,
      leftX,
      centerXBox,
      rightX,
      cy,
      lineH,
      spec.centered || item.specialType === 'word',
      bodyColor,
      bodyFont
    );

    if (item.specialType === 'future') {
      ctx.fillStyle = '#7e5a2b';
      ctx.font = `italic 10px ${FONT_BODY}`;
      ctx.textAlign = spec.centered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Opens Dec 31, 2027', spec.centered ? centerXBox : leftX, Math.min(h / 2 - spec.pb - 18, bodyEndY + 2));
    }

    // Divider line & footer inside safe bounds
    const footerY = h / 2 - spec.pb + 2;
    ctx.strokeStyle = isDark ? 'rgba(228, 195, 120, 0.25)' : 'rgba(120, 98, 72, 0.24)';
    ctx.lineWidth = 1;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(leftX, footerY - 14);
    ctx.lineTo(rightX, footerY - 14);
    ctx.stroke();
    ctx.restore();

    drawFooterPill(ctx, item, leftX, rightX, footerY, isDark, layout.innerW, Boolean(spec.centerFooter));
  }

  // Fastener sits cleanly at card's top paper edge
  const pinYOffset = layout.spec?.pinDy ? h * layout.spec.pinDy : 0;
  drawFastener(ctx, item.pinStyle || 'tape', -h / 2 + pinYOffset);

  ctx.restore();
}

function drawCosmicBackdrop(ctx, width, height) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#120824');
  bg.addColorStop(0.5, '#1d1038');
  bg.addColorStop(1, '#0b0516');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const g1 = ctx.createRadialGradient(width * 0.2, height * 0.2, 10, width * 0.2, height * 0.2, width * 0.55);
  g1.addColorStop(0, 'rgba(167, 139, 250, 0.22)');
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(width * 0.84, height * 0.78, 10, width * 0.84, height * 0.78, width * 0.48);
  g2.addColorStop(0, 'rgba(214, 131, 165, 0.18)');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Subtle stars across midnight purple space
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 211 + 37) % (width - 44)) + 22;
    const sy = ((i * 307 + 53) % (height - 44)) + 22;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 228, 180, 0.72)' : 'rgba(235, 232, 245, 0.42)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.4 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function drawWatermark(ctx, width, height, siteUrl, compact = false) {
  const { img: iconImg } = await loadImageSafe('/favicon-32.png');
  const pad = compact ? 24 : 32;
  const boxH = compact ? 44 : 52;
  const cleanUrl = String(siteUrl || '').replace(/^https?:\/\//, '').slice(0, 38);

  ctx.save();
  ctx.font = `400 ${compact ? 12 : 13}px ${FONT_BODY}`;
  const urlW = ctx.measureText(cleanUrl).width;
  ctx.font = `600 ${compact ? 16 : 18}px ${FONT_TITLE}`;
  const titleW = ctx.measureText('Manifest 2027').width;

  const boxW = Math.max(250, Math.min(390, Math.ceil(Math.max(urlW, titleW)) + 72));
  const x = width - boxW - pad;
  const y = height - boxH - pad;

  drawRoundedRect(ctx, x, y, boxW, boxH, boxH / 2);
  ctx.fillStyle = 'rgba(11, 5, 22, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(228, 195, 120, 0.52)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (iconImg) {
    const iconSize = compact ? 26 : 30;
    ctx.drawImage(iconImg, x + 12, y + (boxH - iconSize) / 2, iconSize, iconSize);
  }
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f6e4b4';
  ctx.font = `600 ${compact ? 16 : 18}px ${FONT_TITLE}`;
  ctx.fillText('Manifest 2027', x + 48, y + (compact ? 20 : 24));

  ctx.fillStyle = '#c2b8d6';
  ctx.font = `400 ${compact ? 11.5 : 12.5}px ${FONT_BODY}`;
  ctx.fillText(cleanUrl, x + 48, y + (compact ? 36 : 41));
  ctx.restore();
}

function getRotatedScaledBounds(cx, cy, w, h, rotRad, scale, topExtra = 14) {
  const hw = (w / 2) * scale;
  const hhTop = (h / 2 + topExtra) * scale;
  const hhBot = (h / 2) * scale;
  const corners = [
    [-hw, -hhTop],
    [hw, -hhTop],
    [hw, hhBot],
    [-hw, hhBot],
  ];
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [px, py] of corners) {
    const rx = cx + px * cos - py * sin;
    const ry = cy + px * sin + py * cos;
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;
  }
  return { minX, maxX, minY, maxY };
}

export async function exportBoardAsPng({
  boardName = '',
  items = [],
  sizeKey = 'post',
  hideName = false,
  siteUrl = typeof window !== 'undefined' ? window.location.origin : 'https://manifest2027-ttpv.netlify.app',
}) {
  await ensureExportFontsLoaded();

  const dim = EXPORT_SIZES[sizeKey] || EXPORT_SIZES.post;
  const isWide = sizeKey === 'wide';

  const canvas = document.createElement('canvas');
  canvas.width = dim.width;
  canvas.height = dim.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  // Strictly exclude hidden items
  const visibleItems = (items || [])
    .filter((i) => i && !i.hidden)
    .slice()
    .sort((a, b) => (a.zIndex || 3) - (b.zIndex || 3));

  // Preload ALL visible photos before drawing anything
  const photoEntries = new Map();
  let failedPhotoCount = 0;
  const revokeUrls = [];

  const uniquePhotoUrls = Array.from(
    new Set(visibleItems.filter((i) => i.kind === 'photo' && i.imageUrl).map((i) => i.imageUrl))
  );

  await Promise.all(
    uniquePhotoUrls.map(async (url) => {
      const res = await loadImageSafe(url);
      if (res.failed) failedPhotoCount += 1;
      if (res.revokeUrl) revokeUrls.push(res.revokeUrl);
      photoEntries.set(url, res);
    })
  );

  try {
    drawCosmicBackdrop(ctx, dim.width, dim.height);

    // Outer gold velvet frame
    const framePad = isWide ? 18 : 26;
    drawRoundedRect(ctx, framePad, framePad, dim.width - framePad * 2, dim.height - framePad * 2, isWide ? 22 : 28);
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header title (auto-fits width cleanly; handles English, Hindi, Urdu, Arabic)
    const headerX = isWide ? 44 : 56;
    const maxTitleW = dim.width - headerX * 2;
    const cleanName = String(boardName || '').trim();
    const titleText = hideName || !cleanName ? 'Manifest 2027' : `${cleanName}'s Manifest 2027`;
    const titleRtl = hasRtl(titleText);

    let titleFontSize = isWide ? 36 : 48;
    ctx.save();
    while (titleFontSize > 24) {
      ctx.font = `600 ${titleFontSize}px ${FONT_TITLE}`;
      if (ctx.measureText(titleText).width <= maxTitleW) break;
      titleFontSize -= 2;
    }
    ctx.fillStyle = '#f6e4b4';
    ctx.direction = titleRtl ? 'rtl' : 'ltr';
    ctx.textAlign = titleRtl ? 'right' : 'left';
    ctx.fillText(titleText, titleRtl ? dim.width - headerX : headerX, isWide ? 60 : 86);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#c2b8d6';
    ctx.font = `400 ${isWide ? 15 : 19}px ${FONT_BODY}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillText('Your dreams. Your goals. Your year.', headerX, isWide ? 82 : 116);
    ctx.restore();

    // Safe velvet pinboard frame strictly between header and bottom watermark
    const headerBottom = isWide ? 96 : 138;
    const footerReserve = isWide ? 74 : 96;
    const boardPadX = isWide ? 32 : 44;
    const boardBox = {
      x: boardPadX,
      y: headerBottom,
      w: dim.width - boardPadX * 2,
      h: Math.max(220, dim.height - headerBottom - footerReserve),
    };

    // Draw velvet board container panel
    ctx.save();
    drawRoundedRect(ctx, boardBox.x, boardBox.y, boardBox.w, boardBox.h, 20);
    const vBg = ctx.createLinearGradient(boardBox.x, boardBox.y, boardBox.x + boardBox.w, boardBox.y + boardBox.h);
    vBg.addColorStop(0, '#21113c');
    vBg.addColorStop(0.55, '#160b2b');
    vBg.addColorStop(1, '#100720');
    ctx.fillStyle = vBg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Ambient velvet sparkles inside leftover board margins
    for (let i = 0; i < 36; i++) {
      const sx = boardBox.x + 18 + ((i * 193 + 29) % Math.max(40, Math.floor(boardBox.w - 36)));
      const sy = boardBox.y + 18 + ((i * 251 + 47) % Math.max(40, Math.floor(boardBox.h - 36)));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 228, 180, 0.42)' : 'rgba(235, 232, 245, 0.22)';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (visibleItems.length === 0) {
      ctx.save();
      ctx.fillStyle = '#f6e4b4';
      ctx.font = `600 32px ${FONT_TITLE}`;
      ctx.textAlign = 'center';
      ctx.fillText('Your 2027 vision board awaits', boardBox.x + boardBox.w / 2, boardBox.y + boardBox.h / 2 - 6);
      ctx.fillStyle = '#c2b8d6';
      ctx.font = `400 17px ${FONT_BODY}`;
      ctx.fillText('Pin a photo, message, prayer, or voice note to share.', boardBox.x + boardBox.w / 2, boardBox.y + boardBox.h / 2 + 24);
      ctx.restore();
    } else {
      // Lay out EVERY visible item in virtual board coordinates matching Pinboard.jsx
      const placed = visibleItems.map((item, idx) => {
        const layout = measureCardLayout(ctx, item, idx);
        const posX = Math.max(0, Math.min(78, Number(item.x) || 12));
        const posY = Math.max(0, Math.min(78, Number(item.y) || 12));
        const left = Math.max(20, Math.min(VIRTUAL_BOARD_W - 186, (posX / 100) * VIRTUAL_BOARD_W));
        const top = (posY / 100) * VIRTUAL_BOARD_H;
        const scale = Math.max(0.7, Math.min(1.45, Number(item.scale) || 1));
        const rotRad = ((Number(item.rotation) || 0) * Math.PI) / 180;
        const centerX = left + (layout.w * scale) / 2;
        const centerY = top + (layout.h * scale) / 2;

        // Top fastener pin point after rotation (origin at card center)
        const pinOffsetY = (-layout.h / 2 + 2) * scale;
        const pinX = centerX - pinOffsetY * Math.sin(rotRad);
        const pinY = centerY + pinOffsetY * Math.cos(rotRad);

        const bounds = getRotatedScaledBounds(centerX, centerY, layout.w, layout.h, rotRad, scale, 16);
        return { item, layout, centerX, centerY, pinX, pinY, rotRad, scale, bounds };
      });

      // Shared dream strings linking tagged items (mirrors Pinboard.jsx)
      const tagged = placed.filter((p) => (p.item.taggedFriends || []).length > 0);
      const stringPaths = [];
      for (let i = 0; i < tagged.length; i++) {
        const a = tagged[i];
        const b = tagged[i + 1];
        if (b) {
          const mx = (a.pinX + b.pinX) / 2;
          const my = Math.max(a.pinY, b.pinY) + 48;
          stringPaths.push({ x1: a.pinX, y1: a.pinY, cx: mx, cy: my, x2: b.pinX, y2: b.pinY });
        } else {
          const anchorX = VIRTUAL_BOARD_W * 0.92;
          const anchorY = VIRTUAL_BOARD_H * 0.06;
          const mx = (a.pinX + anchorX) / 2;
          const my = Math.max(a.pinY, anchorY) + 48;
          stringPaths.push({ x1: a.pinX, y1: a.pinY, cx: mx, cy: my, x2: anchorX, y2: anchorY });
        }
      }

      // Compute tight overall bounding box of ALL items + ALL string control points
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const p of placed) {
        if (p.bounds.minX < minX) minX = p.bounds.minX;
        if (p.bounds.maxX > maxX) maxX = p.bounds.maxX;
        if (p.bounds.minY < minY) minY = p.bounds.minY;
        if (p.bounds.maxY > maxY) maxY = p.bounds.maxY;
      }
      for (const s of stringPaths) {
        minX = Math.min(minX, s.x1, s.x2, s.cx);
        maxX = Math.max(maxX, s.x1, s.x2, s.cx);
        minY = Math.min(minY, s.y1, s.y2);
        maxY = Math.max(maxY, s.y1, s.y2, s.cy * 0.55 + Math.max(s.y1, s.y2) * 0.45);
      }

      const contentW = Math.max(200, maxX - minX);
      const contentH = Math.max(200, maxY - minY);
      const innerPad = isWide ? 16 : 22;
      const availW = Math.max(120, boardBox.w - innerPad * 2);
      const availH = Math.max(120, boardBox.h - innerPad * 2);

      // Uniform scale fits 100% of items inside boardBox with zero clipping
      const fitScale = Math.min(availW / contentW, availH / contentH, 1.38);
      const drawnW = contentW * fitScale;
      const drawnH = contentH * fitScale;
      const offsetX = boardBox.x + (boardBox.w - drawnW) / 2 - minX * fitScale;
      const offsetY = boardBox.y + (boardBox.h - drawnH) / 2 - minY * fitScale;

      ctx.save();
      drawRoundedRect(ctx, boardBox.x + 2, boardBox.y + 2, boardBox.w - 4, boardBox.h - 4, 18);
      ctx.clip();
      ctx.translate(offsetX, offsetY);
      ctx.scale(fitScale, fitScale);

      // Draw thin dashed gold/silver strings underneath the pinned cards
      if (stringPaths.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(228, 195, 120, 0.68)';
        ctx.lineWidth = Math.max(2, 2.2 / fitScale);
        ctx.setLineDash([7, 5]);
        for (const s of stringPaths) {
          ctx.beginPath();
          ctx.moveTo(s.x1, s.y1);
          ctx.quadraticCurveTo(s.cx, s.cy, s.x2, s.y2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        for (const s of stringPaths) {
          ctx.beginPath();
          ctx.arc(s.x2, s.y2, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#e4c378';
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw every visible item in stacking order
      for (const entry of placed) {
        drawCardAtVirtual(ctx, entry, photoEntries);
      }

      ctx.restore();
    }

    await drawWatermark(ctx, dim.width, dim.height, siteUrl, isWide);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Could not generate PNG image.'))),
        'image/png'
      );
    });

    return {
      blob,
      failedPhotoCount,
      totalItems: visibleItems.length,
      width: dim.width,
      height: dim.height,
    };
  } finally {
    for (const u of revokeUrls) {
      URL.revokeObjectURL(u);
    }
  }
}

export async function exportDeadlineSummaryAsPng({
  stats,
  sharedDreams = [],
  groups = [],
  siteUrl = window.location.origin,
}) {
  await ensureExportFontsLoaded();
  const width = 1080;
  const height = Math.max(1350, 420 + groups.length * 220 + (sharedDreams.length > 0 ? 220 : 0));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  drawCosmicBackdrop(ctx, width, height);

  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.strokeStyle = 'rgba(228, 195, 120, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#f6e4b4';
  ctx.font = `600 58px ${FONT_TITLE}`;
  ctx.fillText('Our 2027 Dreams', 68, 112);

  ctx.fillStyle = '#d9deeb';
  ctx.font = `500 22px ${FONT_BODY}`;
  ctx.fillText(
    `${stats.friendsCount} friends, ${stats.dreamsCount} dreams, ${stats.sharedDreamsCount} shared dreams`,
    68,
    154
  );

  let y = 216;
  if (sharedDreams.length > 0) {
    ctx.fillStyle = '#e4c378';
    ctx.font = `600 26px ${FONT_TITLE}`;
    ctx.fillText('Shared Dreams Together', 68, y);
    y += 34;

    for (const sd of sharedDreams.slice(0, 4)) {
      ctx.font = `18px ${FONT_BODY}`;
      const line = `• ${sd.participants.join(' & ')}: ${sd.text || sd.caption || 'Shared photo'}`;
      const lines = wrapTextLines(ctx, line, width - 148).slice(0, 2);
      drawTextLines(ctx, lines, 74, width / 2, width - 74, y, 25, false, '#f5f1fa', `18px ${FONT_BODY}`);
      y += 52;
    }
    y += 18;
  }

  for (const g of groups) {
    drawRoundedRect(ctx, 64, y, width - 128, 178, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(228, 195, 120, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f6e4b4';
    ctx.font = `600 28px ${FONT_TITLE}`;
    ctx.fillText(g.theme, 88, y + 44);

    ctx.font = `19px ${FONT_BODY}`;
    const sumLines = wrapTextLines(ctx, g.summary, width - 176).slice(0, 3);
    drawTextLines(ctx, sumLines, 88, width / 2, width - 88, y + 66, 26, false, '#d9deeb', `19px ${FONT_BODY}`);

    const sampleNames = g.items.map((i) => i.ownerName).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
    ctx.fillStyle = '#c2b8d6';
    ctx.font = `15px ${FONT_BODY}`;
    ctx.fillText(`${g.items.length} dreams · ${sampleNames.join(', ')}`, 88, y + 154);

    y += 200;
  }

  await drawWatermark(ctx, width, height, siteUrl, false);
  return new Promise((r) => canvas.toBlob(r, 'image/png'));
}
