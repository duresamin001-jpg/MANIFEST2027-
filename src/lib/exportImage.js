// Crisp Canvas PNG exporter for Manifest 2027
// Sizes:
// - post: 1080x1350 (square/portrait post)
// - story: 1080x1920 (tall story / WhatsApp status)
// - wide: 1200x628 (wide for LinkedIn)
// Never includes hidden items; optionally hides the owner's name.

const SIZES = {
  post: { width: 1080, height: 1350, label: 'Portrait Post' },
  story: { width: 1080, height: 1920, label: 'Story / WhatsApp' },
  wide: { width: 1200, height: 628, label: 'Wide LinkedIn' },
};

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawNoteSilhouette(ctx, shape, w, h) {
  const hw = w / 2;
  const hh = h / 2;
  if (shape === 'circle' || shape === 'badge') {
    const r = Math.min(hw, hh);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, hh * 0.85);
    ctx.bezierCurveTo(-hw * 0.95, hh * 0.3, -hw * 0.98, -hh * 0.65, -hw * 0.4, -hh * 0.85);
    ctx.bezierCurveTo(-hw * 0.12, -hh * 0.92, 0, -hh * 0.62, 0, -hh * 0.45);
    ctx.bezierCurveTo(0, -hh * 0.62, hw * 0.12, -hh * 0.92, hw * 0.4, -hh * 0.85);
    ctx.bezierCurveTo(hw * 0.98, -hh * 0.65, hw * 0.95, hh * 0.3, 0, hh * 0.85);
    ctx.closePath();
    return;
  }
  if (shape === 'arch' || shape === 'arch-window') {
    ctx.beginPath();
    ctx.moveTo(-hw, hh);
    ctx.lineTo(-hw, -hh * 0.1);
    ctx.arc(0, -hh * 0.1, hw, Math.PI, 0, false);
    ctx.lineTo(hw, hh);
    ctx.closePath();
    return;
  }
  if (shape === 'tag') {
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(hw, -hh * 0.55);
    ctx.lineTo(hw, hh);
    ctx.lineTo(-hw, hh);
    ctx.lineTo(-hw, -hh * 0.55);
    ctx.closePath();
    return;
  }
  if (shape === 'star' || shape === 'rising-star' || shape === 'sun') {
    const pts = shape === 'sun' ? 16 : 10;
    const outerR = Math.min(hw, hh);
    const innerR = outerR * (shape === 'sun' ? 0.78 : 0.58);
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI * 2) / pts - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }
  if (shape === 'cloud' || shape === 'crescent' || shape === 'lotus') {
    drawRoundedRect(ctx, -hw, -hh, w, h, Math.min(hw, hh) * 0.55);
    return;
  }
  if (shape === 'ribbon') {
    ctx.beginPath();
    ctx.moveTo(-hw, -hh * 0.8);
    ctx.lineTo(hw, -hh * 0.8);
    ctx.lineTo(hw * 0.86, 0);
    ctx.lineTo(hw, hh * 0.8);
    ctx.lineTo(-hw, hh * 0.8);
    ctx.lineTo(-hw * 0.86, 0);
    ctx.closePath();
    return;
  }
  drawRoundedRect(ctx, -hw, -hh, w, h, 8);
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 8) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let cy = y;
  let count = 0;

  for (let n = 0; n < words.length; n++) {
    const test = line ? `${line} ${words[n]}` : words[n];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[n];
      cy += lineHeight;
      count += 1;
      if (count >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && count < maxLines) {
    ctx.fillText(line, x, cy);
  }
}

async function drawWatermark(ctx, width, height, siteUrl) {
  const iconImg = await loadImageSafe('/favicon-32.png');
  const pad = 34;
  const boxW = 340;
  const boxH = 54;
  const x = width - boxW - pad;
  const y = height - boxH - pad;

  ctx.save();
  drawRoundedRect(ctx, x, y, boxW, boxH, 27);
  ctx.fillStyle = 'rgba(11, 5, 22, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(228, 195, 120, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (iconImg) {
    ctx.drawImage(iconImg, x + 12, y + 11, 32, 32);
  }
  ctx.fillStyle = '#f6e4b4';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('Manifest 2027', x + 54, y + 25);

  ctx.fillStyle = '#c2b8d6';
  ctx.font = '400 13px sans-serif';
  const cleanUrl = siteUrl.replace(/^https?:\/\//, '');
  ctx.fillText(cleanUrl.slice(0, 34), x + 54, y + 43);
  ctx.restore();
}

export async function exportBoardAsPng({
  boardName,
  items = [],
  sizeKey = 'post',
  hideName = false,
  siteUrl = window.location.origin,
}) {
  const dim = SIZES[sizeKey] || SIZES.post;
  const canvas = document.createElement('canvas');
  canvas.width = dim.width;
  canvas.height = dim.height;
  const ctx = canvas.getContext('2d');

  // Deep midnight-purple velvet background
  const bg = ctx.createLinearGradient(0, 0, dim.width, dim.height);
  bg.addColorStop(0, '#120824');
  bg.addColorStop(0.5, '#1d1038');
  bg.addColorStop(1, '#0b0516');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, dim.width, dim.height);

  // Soft lavender & rose glows
  const g1 = ctx.createRadialGradient(
    dim.width * 0.2,
    dim.height * 0.2,
    10,
    dim.width * 0.2,
    dim.height * 0.2,
    dim.width * 0.5
  );
  g1.addColorStop(0, 'rgba(167, 139, 250, 0.22)');
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, dim.width, dim.height);

  const g2 = ctx.createRadialGradient(
    dim.width * 0.85,
    dim.height * 0.78,
    10,
    dim.width * 0.85,
    dim.height * 0.78,
    dim.width * 0.45
  );
  g2.addColorStop(0, 'rgba(214, 131, 165, 0.18)');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, dim.width, dim.height);

  // Twinkling stars
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197 + 41) % (dim.width - 40)) + 20;
    const sy = ((i * 263 + 29) % (dim.height - 40)) + 20;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 228, 180, 0.75)' : 'rgba(235, 232, 245, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.4 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Velvet frame
  drawRoundedRect(ctx, 26, 26, dim.width - 52, dim.height - 52, 28);
  ctx.strokeStyle = 'rgba(228, 195, 120, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Header title
  const titleText = hideName ? 'Manifest 2027' : `${boardName}'s Manifest 2027`;
  ctx.fillStyle = '#f6e4b4';
  ctx.font = `600 ${sizeKey === 'wide' ? 40 : 52}px Georgia, serif`;
  ctx.fillText(titleText, 64, sizeKey === 'wide' ? 84 : 100);

  ctx.fillStyle = '#c2b8d6';
  ctx.font = '400 20px sans-serif';
  ctx.fillText('Your dreams. Your goals. Your year.', 64, sizeKey === 'wide' ? 114 : 134);

  // Filter out hidden items strictly
  const visibleItems = items.filter((i) => !i.hidden);

  // Lay out cards neatly in a tilted pinboard grid
  const cols = sizeKey === 'wide' ? 4 : sizeKey === 'story' ? 2 : 3;
  const maxShow = sizeKey === 'wide' ? 4 : sizeKey === 'story' ? 8 : 6;
  const shown = visibleItems.slice(0, maxShow);

  const areaX = 64;
  const areaY = sizeKey === 'wide' ? 148 : 176;
  const areaW = dim.width - 128;
  const areaH = dim.height - areaY - 110;
  const cellW = areaW / cols;
  const rows = Math.max(1, Math.ceil(shown.length / cols));
  const cellH = areaH / rows;

  for (let idx = 0; idx < shown.length; idx++) {
    const item = shown[idx];
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = areaX + col * cellW + cellW / 2;
    const cy = areaY + row * cellH + cellH / 2;
    const cardW = Math.min(270, cellW - 26);
    const cardH = Math.min(sizeKey === 'wide' ? 290 : 300, cellH - 24);
    const tilt = (((idx % 5) - 2) * 2.5 * Math.PI) / 180;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    let pinTop = -cardH / 2 + 6;
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    if (item.kind === 'photo' && item.imageUrl) {
      drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 6);
      ctx.fillStyle = '#faf6ef';
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const img = await loadImageSafe(item.imageUrl);
      const pad = 12;
      const imgH = cardH - 64;
      if (img) {
        const scale = Math.max((cardW - pad * 2) / img.width, imgH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-cardW / 2 + pad, -cardH / 2 + pad, cardW - pad * 2, imgH);
        ctx.clip();
        ctx.drawImage(img, -dw / 2, -cardH / 2 + pad + (imgH - dh) / 2, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = '#251542';
        ctx.fillRect(-cardW / 2 + pad, -cardH / 2 + pad, cardW - pad * 2, imgH);
      }

      if (item.caption) {
        ctx.fillStyle = '#2b1f38';
        ctx.font = 'italic 18px Georgia, serif';
        drawWrappedText(ctx, item.caption, -cardW / 2 + 14, cardH / 2 - 30, cardW - 28, 20, 2);
      }
    } else if (item.kind === 'voice') {
      // Compact cassette tape icon only on exported board image
      const cw = Math.min(220, cardW);
      const ch = 142;
      pinTop = -ch / 2 + 6;
      drawRoundedRect(ctx, -cw / 2, -ch / 2, cw, ch, 12);
      ctx.fillStyle = '#26163c';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(228, 195, 120, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cream label strip
      drawRoundedRect(ctx, -cw / 2 + 14, -ch / 2 + 14, cw - 28, 42, 6);
      ctx.fillStyle = '#f5ecdc';
      ctx.fill();

      ctx.fillStyle = '#2b1d39';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText('CASSETTE VOICE NOTE', -cw / 2 + 24, -ch / 2 + 39);

      // Dark tape window + two tape reels
      drawRoundedRect(ctx, -cw / 2 + 18, 4, cw - 36, 40, 8);
      ctx.fillStyle = '#120820';
      ctx.fill();
      ctx.strokeStyle = 'rgba(228, 195, 120, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (const rx of [-36, 36]) {
        ctx.beginPath();
        ctx.arc(rx, 24, 12, 0, Math.PI * 2);
        ctx.strokeStyle = '#e4c378';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = '#c2b8d6';
      ctx.font = '11px "Courier New", monospace';
      ctx.fillText(`${item.dateStamp || '2027'}`, -cw / 2 + 18, ch / 2 - 12);
    } else {
      const isDark = item.kind === 'quote' || (item.specialType === 'word' && (!item.noteShape || item.noteShape === 'classic'));
      const shape = item.kind === 'message' ? item.noteShape || 'classic' : 'classic';
      drawNoteSilhouette(ctx, shape, cardW, cardH);
      ctx.fillStyle = isDark ? '#21123d' : '#f5ede0';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = isDark ? 'rgba(228, 195, 120, 0.55)' : 'rgba(190, 168, 134, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const bodyText =
        item.specialType === 'future'
          ? 'Message to future me (Opens Dec 31, 2027)'
          : item.specialType === 'dua'
            ? `${item.duaFor ? `Dua / Prayer for ${item.duaFor}: ` : 'Dua / Prayer: '}${item.text || ''}`
            : item.revival
              ? `Dream I never gave up on: ${item.revival.lovedDream || item.revival.delayed} — ${item.revival.firstStep || item.revival.newApproach}`
              : item.text || '';

      const fontSize = bodyText.length > 160 ? 14 : bodyText.length > 90 ? 16 : 18;
      const lineH = fontSize + 5;
      const insetX = shape === 'classic' || shape === 'envelope' || shape === 'postcard' ? 20 : 38;
      const insetTop = shape === 'star' || shape === 'heart' || shape === 'sun' ? 54 : 42;

      ctx.fillStyle = isDark ? '#f6e4b4' : '#241b2e';
      ctx.font = item.kind === 'quote' ? `italic ${fontSize + 2}px Georgia, serif` : `${fontSize}px "Courier New", monospace`;
      drawWrappedText(ctx, bodyText, -cardW / 2 + insetX, -cardH / 2 + insetTop, cardW - insetX * 2, lineH, 8);

      ctx.fillStyle = isDark ? '#c2b8d6' : '#8a4a55';
      ctx.font = '12px "Courier New", monospace';
      ctx.fillText(
        `${item.dateStamp || '2027'}${item.edited ? ' · edited' : ''}`,
        -cardW / 2 + insetX,
        cardH / 2 - 22
      );
    }

    // Gold pin dot at top
    ctx.fillStyle = '#e4c378';
    ctx.beginPath();
    ctx.arc(0, pinTop, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  await drawWatermark(ctx, dim.width, dim.height, siteUrl);

  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  return blob;
}

export async function exportDeadlineSummaryAsPng({
  stats,
  sharedDreams = [],
  groups = [],
  siteUrl = window.location.origin,
}) {
  const width = 1080;
  const height = Math.max(1350, 420 + groups.length * 220 + (sharedDreams.length > 0 ? 220 : 0));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0f061d');
  bg.addColorStop(0.5, '#1b0e33');
  bg.addColorStop(1, '#0b0516');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.strokeStyle = 'rgba(228, 195, 120, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#f6e4b4';
  ctx.font = '600 58px Georgia, serif';
  ctx.fillText('Our 2027 Dreams', 68, 112);

  ctx.fillStyle = '#d9deeb';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(
    `${stats.friendsCount} friends, ${stats.dreamsCount} dreams, ${stats.sharedDreamsCount} shared dreams`,
    68,
    154
  );

  let y = 216;
  if (sharedDreams.length > 0) {
    ctx.fillStyle = '#e4c378';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText('Shared Dreams Together', 68, y);
    y += 34;

    for (const sd of sharedDreams.slice(0, 4)) {
      ctx.fillStyle = '#f5f1fa';
      ctx.font = '18px sans-serif';
      const line = `• ${sd.participants.join(' & ')}: ${sd.text || sd.caption || 'Shared photo'}`;
      drawWrappedText(ctx, line, 74, y, width - 148, 25, 2);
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
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText(g.theme, 88, y + 44);

    ctx.fillStyle = '#d9deeb';
    ctx.font = '19px sans-serif';
    drawWrappedText(ctx, g.summary, 88, y + 80, width - 176, 26, 3);

    const sampleNames = g.items.map((i) => i.ownerName).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
    ctx.fillStyle = '#c2b8d6';
    ctx.font = '15px sans-serif';
    ctx.fillText(`${g.items.length} dreams · ${sampleNames.join(', ')}`, 88, y + 154);

    y += 200;
  }

  await drawWatermark(ctx, width, height, siteUrl);
  return new Promise((r) => canvas.toBlob(r, 'image/png'));
}
