function wrap(ctx, text, width) {
  const lines = []; let line = '';
  for (const char of [...text]) {
    if (char === '\n' || (line && ctx.measureText(line + char).width > width)) { lines.push(line); line = char === '\n' ? '' : char; }
    else line += char;
  }
  if (line) lines.push(line);
  return lines;
}
function image(src, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const finishLoad = fn => value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = img.onerror = null;
      fn(value);
    };
    const timer = setTimeout(() => {
      img.src = '';
      finishLoad(reject)(new Error('Image load timeout'));
    }, timeoutMs);
    img.onload = () => finishLoad(resolve)(img);
    img.onerror = finishLoad(reject);
    img.src = new URL(src, document.baseURI).href;
  });
}
function fitText(ctx, text, size, width, family = 'sans-serif', weight = '800') {
  while (size > 20) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= width) return size;
    size -= 2;
  }
  return size;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function visibleVerticalBounds(img) {
  // Sample at a compact 240px height to find exact non-transparent top & bottom in <1ms
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = 240, w = Math.max(1, Math.round(iw * (s / ih)));
  const c = document.createElement('canvas');
  c.width = w; c.height = s;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, s);
  try {
    const data = g.getImageData(0, 0, w, s).data;
    let minY = s, maxY = -1;
    for (let y = 0; y < s; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (data[row + x * 4 + 3] > 16) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxY >= minY) return { topRatio: minY / s, bottomRatio: (maxY + 1) / s };
  } catch {}
  return { topRatio: 0.15, bottomRatio: 0.95 };
}
async function drawFace(ctx, p, copy, x, y, width, height, { showLabel = true, sample = false, footerH = 128 } = {}) {
  // Unified rounded white card with subtle hairline border and embedded footer
  roundRect(ctx, x, y, width, height, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e4e7ee';
  ctx.lineWidth = 2;
  ctx.stroke();

  const cx = x + width / 2;
  const innerW = width * 0.84;
  const sans = '"PingFang SC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Microsoft YaHei", sans-serif';
  const display = '"SF Pro Display", "Helvetica Neue", Arial, sans-serif';

  // Subtle top-right pill when previewing from the gallery
  if (sample && copy.sample) {
    ctx.save();
    ctx.font = `500 22px ${sans}`;
    const tw = ctx.measureText(copy.sample).width;
    const pw = tw + 32, ph = 42;
    const px = x + width - 38 - pw;
    const py = y + 36;
    roundRect(ctx, px, py, pw, ph, 21);
    ctx.fillStyle = '#f4f5f8';
    ctx.fill();
    ctx.fillStyle = '#646b75';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(copy.sample, px + pw / 2, py + ph / 2 + 1);
    ctx.restore();
  }

  const labelSize = 32;
  const labelH = showLabel ? labelSize * 1.25 : 0;
  const gapLabelName = showLabel ? 22 : 0;

  const nameSize = fitText(ctx, p.name, 86, innerW, sans, '700');
  const nameH = nameSize * 1.18;
  const gapNameCode = 14;

  const codeSize = fitText(ctx, p.code, 66, innerW, display, '800');
  const codeH = codeSize * 1.15;

  // Load portrait & preserve natural character scale (never stretching short/baby figures)
  const artBox = 640;
  let loadedImg = null, drawW = 0, drawH = 0, visTop = 0, visHeight = 420;
  if (p.image) {
    loadedImg = p.loadedImg && p.loadedImg.complete && p.loadedImg.naturalWidth > 0
      ? p.loadedImg
      : await image(p.image);
    const iw = loadedImg.naturalWidth || loadedImg.width;
    const ih = loadedImg.naturalHeight || loadedImg.height;
    const fit = Math.min(artBox / iw, artBox / ih);
    drawW = iw * fit;
    drawH = ih * fit;
    const { topRatio, bottomRatio } = visibleVerticalBounds(loadedImg);
    visTop = drawH * topRatio;
    visHeight = Math.max(120, drawH * (bottomRatio - topRatio));
  } else {
    visHeight = 280;
  }

  // Tight, balanced gaps matching the detail card lockup
  const gapCodeArt = 34;
  const gapArtQuote = 46;

  // Generous readable quote typography
  const quote = `“${p.quote}”`;
  let quoteSize = 40, quoteLines = [];
  while (quoteSize >= 26) {
    ctx.font = `500 ${quoteSize}px ${sans}`;
    quoteLines = wrap(ctx, quote, innerW);
    if (quoteLines.length <= 3) break;
    quoteSize -= 2;
  }
  const quoteLineH = quoteSize * 1.55;
  const quoteH = quoteLines.length * quoteLineH;

  // Vertically center the entire visible lockup in the main area above the embedded footer
  const contentHeight = height - footerH;
  const totalH = labelH + gapLabelName + nameH + gapNameCode + codeH + gapCodeArt + visHeight + gapArtQuote + quoteH;
  let curY = y + 10 + Math.max(76, (contentHeight - totalH) / 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  if (showLabel) {
    ctx.fillStyle = '#646b75';
    ctx.font = `500 ${labelSize}px ${sans}`;
    ctx.fillText(copy.label, cx, curY);
    curY += labelH + gapLabelName;
  }

  ctx.fillStyle = '#181a1f';
  ctx.font = `700 ${nameSize}px ${sans}`;
  ctx.fillText(p.name, cx, curY);
  curY += nameH + gapNameCode;

  ctx.fillStyle = p.accent;
  ctx.font = `800 ${codeSize}px ${display}`;
  ctx.fillText(p.code, cx, curY);
  curY += codeH + gapCodeArt;

  if (loadedImg) {
    // Align the character's ACTUAL visible top pixel to curY so every persona sits tightly under its code
    ctx.drawImage(loadedImg, cx - drawW / 2, curY - visTop, drawW, drawH);
  } else {
    ctx.fillStyle = '#646b75';
    ctx.font = `500 32px ${sans}`;
    ctx.fillText(copy.missingArt, cx, curY + visHeight / 2 - 16);
  }
  curY += visHeight + gapArtQuote;

  ctx.fillStyle = '#181a1f';
  ctx.font = `500 ${quoteSize}px ${sans}`;
  quoteLines.forEach((line, i) => ctx.fillText(line, cx, curY + i * quoteLineH));
}
function createCanvas() {
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1560;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f4f5f8'; ctx.fillRect(0, 0, 1080, 1560);
  return { canvas, ctx };
}
function footer(ctx, copy, cardX, cardY, cardW, cardH, footerH = 128) {
  const sans = '"PingFang SC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Microsoft YaHei", sans-serif';
  const display = '"SF Pro Display", "Helvetica Neue", Arial, sans-serif';

  const padX = 48;
  const divY = cardY + cardH - footerH;
  const innerLeft = cardX + padX;
  const innerRight = cardX + cardW - padX;
  const rowY = divY + footerH / 2;

  // Hairline divider separating portrait section from embedded brand footer
  ctx.beginPath();
  ctx.moveTo(innerLeft, divY);
  ctx.lineTo(innerRight, divY);
  ctx.strokeStyle = '#e8ecf2';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textBaseline = 'middle';

  // Left: brand mark + hairline separator + tagline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#181a1f';
  ctx.font = `800 32px ${display}`;
  const brandW = ctx.measureText(copy.brand).width;
  ctx.fillText(copy.brand, innerLeft, rowY);

  ctx.fillStyle = '#d0d6e0';
  ctx.fillRect(innerLeft + brandW + 20, rowY - 12, 2, 24);

  ctx.fillStyle = '#646b75';
  ctx.font = `500 24px ${sans}`;
  ctx.fillText(copy.tagline, innerLeft + brandW + 40, rowY + 1);

  // Right: clean slate-blue website domain
  if (copy.url) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#365b7a';
    ctx.font = `600 25px ${display}`;
    ctx.fillText(copy.url, innerRight, rowY + 1);
  }
}
async function finish(canvas, filename) {
  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise(resolve => {
    if (typeof canvas.toBlob === 'function') canvas.toBlob(resolve, 'image/png');
    else resolve(null);
  });
  if (!blob && !dataUrl) throw new Error('Canvas export failed');
  const url = blob ? URL.createObjectURL(blob) : dataUrl;
  return { blob, url, dataUrl, filename };
}
export async function makeShareImage(persona, copy, sample = false) {
  await document.fonts.ready;
  const { canvas, ctx } = createCanvas();
  const cardX = 48, cardY = 48, cardW = 984, cardH = 1464, footerH = 128;
  await drawFace(ctx, persona, copy, cardX, cardY, cardW, cardH, { showLabel: !sample, sample, footerH });
  footer(ctx, copy, cardX, cardY, cardW, cardH, footerH);
  return finish(canvas, `FBTI-${persona.id}.png`);
}
