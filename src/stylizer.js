const CONTENT_INPUT_SIZE = 256;

let resizeCanvas = null;
let resizeCtx = null;
let filterCanvas = null;
let filterCtx = null;

export function init() {
  resizeCanvas = document.createElement('canvas');
  resizeCanvas.width = CONTENT_INPUT_SIZE;
  resizeCanvas.height = CONTENT_INPUT_SIZE;
  resizeCtx = resizeCanvas.getContext('2d');
  filterCanvas = document.createElement('canvas');
  filterCtx = filterCanvas.getContext('2d');
}

export function stylizeRegion(imageData, styleIndex) {
  const w = imageData.width;
  const h = imageData.height;

  filterCanvas.width = w;
  filterCanvas.height = h;
  filterCtx.putImageData(imageData, 0, 0);

  resizeCtx.drawImage(filterCanvas, 0, 0, CONTENT_INPUT_SIZE, CONTENT_INPUT_SIZE);
  const small = resizeCtx.getImageData(0, 0, CONTENT_INPUT_SIZE, CONTENT_INPUT_SIZE);

  applyStyle(small, styleIndex);

  resizeCtx.putImageData(small, 0, 0);
  filterCtx.drawImage(resizeCanvas, 0, 0, w, h);
  return filterCtx.getImageData(0, 0, w, h);
}

function applyStyle(imageData, styleIndex) {
  const w = imageData.width;
  const h = imageData.height;
  const src = new Uint8ClampedArray(imageData.data);
  const dst = imageData.data;
  const len = dst.length;

  switch (styleIndex) {
    case 0:  vanGogh(src, dst, w, h, len); break;
    case 1:  neon(src, dst, w, h, len); break;
    case 2:  anime(src, dst, w, h, len); break;
    case 3:  popArt(src, dst, w, h, len); break;
    case 4:  graffiti(src, dst, w, h, len); break;
    case 5:  oilPainting(src, dst, w, h, len); break;
    case 6:  watercolor(src, dst, w, h, len); break;
    case 7:  sketch(src, dst, w, h, len); break;
    case 8:  mosaic(src, dst, w, h, len); break;
    case 9:  cubism(src, dst, w, h, len); break;
    case 10: impressionism(src, dst, w, h, len); break;
    case 11: pixelArt(src, dst, w, h, len); break;
    case 12: steampunk(src, dst, w, h, len); break;
    case 13: glitch(src, dst, w, h, len); break;
    case 14: inkWash(src, dst, w, h, len); break;
    case 15: retroComic(src, dst, w, h, len); break;
  }
}

export function dispose() {
  resizeCanvas = null;
  resizeCtx = null;
  filterCanvas = null;
  filterCtx = null;
}

function grayscale(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function clamp(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function vanGogh(src, dst, w, h, len) {
  const tmp = new Uint8ClampedArray(len);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const gy = ((y) * w + (x - 1)) * 4;
      const gx = ((y) * w + (x + 1)) * 4;
      const dy = ((y - 1) * w + x) * 4;
      const dx = ((y + 1) * w + x) * 4;
      const edge = Math.abs(src[gx] - src[gy]) + Math.abs(src[dx] - src[dy]);
      const swirl = Math.sin(x * 0.05 + y * 0.05 + edge * 0.01) * 6;
      const sx = Math.round(x + Math.sin(y * 0.08) * 3 + swirl);
      const sy = Math.round(y + Math.cos(x * 0.08) * 3 + swirl);
      const si = (Math.min(sy, h - 1) * w + Math.min(sx, w - 1)) * 4;
      tmp[i] = src[si]; tmp[i + 1] = src[si + 1]; tmp[i + 2] = src[si + 2]; tmp[i + 3] = 255;
    }
  }
  for (let i = 3; i < len; i += 4) {
    const r = tmp[i - 3], g = tmp[i - 2], b = tmp[i - 1];
    dst[i - 3] = clamp(r * 0.8 + g * 0.4 + 10);
    dst[i - 2] = clamp(g * 0.7 + b * 0.3 + 30);
    dst[i - 1] = clamp(b * 0.6 + 20);
    dst[i] = 255;
  }
}

function neon(src, dst, w, h, len) {
  for (let i = 3; i < len; i += 4) {
    const r = src[i - 3], g = src[i - 2], b = src[i - 1];
    const gray = grayscale(r, g, b);
    dst[i - 3] = clamp((r - gray) * 3 + 128);
    dst[i - 2] = clamp((g - gray) * 3 + 128);
    dst[i - 1] = clamp((b - gray) * 3 + 255);
    dst[i] = 255;
  }
  const tmp = new Uint8ClampedArray(dst);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      let mr = 0, mg = 0, mb = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ni = ((y + dy) * w + (x + dx)) * 4;
          mr += tmp[ni]; mg += tmp[ni + 1]; mb += tmp[ni + 2]; n++;
        }
      }
      dst[i] = clamp(tmp[i] + (tmp[i] - mr / n) * 1.5);
      dst[i + 1] = clamp(tmp[i + 1] + (tmp[i + 1] - mg / n) * 1.5);
      dst[i + 2] = clamp(tmp[i + 2] + (tmp[i + 2] - mb / n) * 1.5);
    }
  }
}

function anime(src, dst, w, h, len) {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < len; i += 4) gray[i >> 2] = grayscale(src[i], src[i + 1], src[i + 2]);
  const levels = [60, 120, 180, 255];
  for (let i = 3; i < len; i += 4) {
    const idx = i >> 2;
    const g = gray[idx];
    let nearest = levels[0], nearDist = 999;
    for (let li = 0; li < levels.length; li++) {
      const d = Math.abs(g - levels[li]);
      if (d < nearDist) { nearDist = d; nearest = levels[li]; }
    }
    const scale = nearest / (g || 1);
    dst[i - 3] = clamp(src[i - 3] * scale);
    dst[i - 2] = clamp(src[i - 2] * scale * 0.9);
    dst[i - 1] = clamp(src[i - 1] * scale * 0.85);
    dst[i] = 255;
  }
  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = gray[y * w + (x + 1)] - gray[y * w + (x - 1)];
      const gy = gray[(y + 1) * w + x] - gray[(y - 1) * w + x];
      edges[i] = Math.sqrt(gx * gx + gy * gy) > 30 ? 255 : 0;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (edges[i] > 128) { const di = i * 4;
      dst[di] *= 0.4; dst[di + 1] *= 0.4; dst[di + 2] *= 0.4; }
  }
}

function popArt(src, dst, w, h, len) {
  const pal = [[255,50,50],[255,255,50],[50,50,255],[255,255,255],[50,255,50],[0,0,0]];
  for (let i = 3; i < len; i += 4) {
    const r = src[i-3], g = src[i-2], b = src[i-1];
    let best = 0, bestD = Infinity;
    for (let pi = 0; pi < pal.length; pi++) {
      const d = Math.abs(r - pal[pi][0]) + Math.abs(g - pal[pi][1]) + Math.abs(b - pal[pi][2]);
      if (d < bestD) { bestD = d; best = pi; }
    }
    dst[i-3] = pal[best][0]; dst[i-2] = pal[best][1]; dst[i-1] = pal[best][2]; dst[i] = 255;
  }
  for (let x = 0; x < w; x += 6) {
    for (let y = 0; y < h; y += 6) {
      const gray = grayscale(dst[(y * w + x) * 4], dst[(y * w + x) * 4 + 1], dst[(y * w + x) * 4 + 2]);
      if (gray > 140) {
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          if (dx * dx + dy * dy <= 9) {
            const pi = ((y + dy) * w + (x + dx)) * 4;
            if (pi >= 0 && pi + 2 < len) { dst[pi] = dst[pi] * 0.7 + 30; dst[pi+1] = dst[pi+1] * 0.7 + 30; dst[pi+2] = dst[pi+2] * 0.7 + 30; }
          }
        }
      }
    }
  }
}

function graffiti(src, dst, w, h, len) {
  for (let i = 3; i < len; i += 4) {
    const r = src[i-3], g = src[i-2], b = src[i-1];
    const gray = grayscale(r, g, b);
    dst[i-3] = clamp((r - gray) * 2 + 128 + Math.sin(gray * 0.05) * 40);
    dst[i-2] = clamp((g - gray) * 2 + 64 + Math.cos(gray * 0.03) * 30);
    dst[i-1] = clamp((b - gray) * 2 + 200 + Math.sin(gray * 0.07) * 50);
    dst[i] = 255;
  }
}

function oilPainting(src, dst, w, h, len) {
  const pal = [60, 90, 120, 150, 180, 210];
  for (let i = 3; i < len; i += 4) {
    const r = src[i-3], g = src[i-2], b = src[i-1];
    const gray = grayscale(r, g, b);
    let nearest = 0, nearDist = 999;
    for (let pi = 0; pi < pal.length; pi++) {
      const d = Math.abs(gray - pal[pi]);
      if (d < nearDist) { nearDist = d; nearest = pal[pi]; }
    }
    const scale = nearest / (gray || 1);
    dst[i-3] = clamp(r * scale * 1.15);
    dst[i-2] = clamp(g * scale * 1.15 * 0.9);
    dst[i-1] = clamp(b * scale * 1.15 * 0.7);
    dst[i] = 255;
  }
  const tmp = new Uint8ClampedArray(dst);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = (y * w + x) * 4;
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const ni = ((y + dy) * w + (x + dx)) * 4;
      mr += tmp[ni]; mg += tmp[ni+1]; mb += tmp[ni+2]; n++;
    }
    dst[i] = mr / n; dst[i+1] = mg / n; dst[i+2] = mb / n;
  }
}

function watercolor(src, dst, w, h, len) {
  const tmp = new Uint8ClampedArray(len);
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const i = (y * w + x) * 4;
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const ni = ((y + dy) * w + (x + dx)) * 4;
      mr += src[ni]; mg += src[ni+1]; mb += src[ni+2]; n++;
    }
    tmp[i] = mr / n; tmp[i+1] = mg / n; tmp[i+2] = mb / n; tmp[i+3] = 255;
  }
  for (let i = 3; i < len; i += 4) {
    dst[i-3] = clamp(tmp[i-3] + (255 - tmp[i-3]) * 0.3);
    dst[i-2] = clamp(tmp[i-2] + (240 - tmp[i-2]) * 0.3);
    dst[i-1] = clamp(tmp[i-1] + (220 - tmp[i-1]) * 0.3 * 1.2);
    dst[i] = 255;
  }
}

function sketch(src, dst, w, h, len) {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < len; i += 4) gray[i >> 2] = grayscale(src[i], src[i+1], src[i+2]);
  const edges = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = -gray[(y-1)*w+(x-1)] + gray[(y-1)*w+(x+1)] -2*gray[y*w+(x-1)] + 2*gray[y*w+(x+1)] -gray[(y+1)*w+(x-1)] + gray[(y+1)*w+(x+1)];
    const gy = -gray[(y-1)*w+(x-1)] -2*gray[(y-1)*w+x] - gray[(y-1)*w+(x+1)] + gray[(y+1)*w+(x-1)] + 2*gray[(y+1)*w+x] + gray[(y+1)*w+(x+1)];
    edges[i] = Math.sqrt(gx * gx + gy * gy);
  }
  for (let i = 0; i < w * h; i++) {
    const e = clamp(255 - edges[i] * 0.7);
    dst[i*4] = e; dst[i*4+1] = e; dst[i*4+2] = e; dst[i*4+3] = 255;
  }
}

function mosaic(src, dst, w, h, len) {
  const colors = [[230,57,70],[69,123,157],[244,162,97],[42,157,143],[233,196,106],[106,76,147]];
  const block = 16;
  for (let by = 0; by < h; by += block) for (let bx = 0; bx < w; bx += block) {
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let y = by; y < Math.min(by + block, h); y++) for (let x = bx; x < Math.min(bx + block, w); x++) {
      const i = (y * w + x) * 4; mr += src[i]; mg += src[i+1]; mb += src[i+2]; n++;
    }
    let best = 0, bestD = Infinity;
    for (let ci = 0; ci < colors.length; ci++) {
      const d = Math.abs(mr/n - colors[ci][0]) + Math.abs(mg/n - colors[ci][1]) + Math.abs(mb/n - colors[ci][2]);
      if (d < bestD) { bestD = d; best = ci; }
    }
    for (let y = by; y < Math.min(by + block, h); y++) for (let x = bx; x < Math.min(bx + block, w); x++) {
      const i = (y * w + x) * 4;
      if (x === bx || x === Math.min(bx + block, w) - 1 || y === by || y === Math.min(by + block, h) - 1)
        { dst[i] = 40; dst[i+1] = 40; dst[i+2] = 40; }
      else { dst[i] = colors[best][0]; dst[i+1] = colors[best][1]; dst[i+2] = colors[best][2]; }
      dst[i+3] = 255;
    }
  }
}

function cubism(src, dst, w, h, len) {
  const pal = [[140,94,53],[196,149,106],[62,39,35],[93,64,55],[161,136,127],[215,204,200]];
  const gs = 20;
  for (let y = 0; y < h; y += gs) for (let x = 0; x < w; x += gs) {
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = 0; dy < gs && y + dy < h; dy++) for (let dx = 0; dx < gs && x + dx < w; dx++) {
      const i = ((y+dy)*w + (x+dx)) * 4; mr += src[i]; mg += src[i+1]; mb += src[i+2]; n++;
    }
    const gray = grayscale(mr/n, mg/n, mb/n);
    let best = 0, bestD = Infinity;
    for (let ci = 0; ci < pal.length; ci++) {
      const d = Math.abs(gray - grayscale(pal[ci][0], pal[ci][1], pal[ci][2]));
      if (d < bestD) { bestD = d; best = ci; }
    }
    const off = Math.sin(x * 0.3) * gs * 0.3;
    for (let dy = 0; dy < gs && y + dy < h; dy++) for (let dx = 0; dx < gs && x + dx < w; dx++) {
      const i = ((y+dy)*w + (x+dx)) * 4;
      const ci = dx < Math.abs(off) || dy < Math.abs(Math.cos(y*0.3)*gs*0.3) ? (best+1)%pal.length : best;
      dst[i] = pal[ci][0]; dst[i+1] = pal[ci][1]; dst[i+2] = pal[ci][2];
      if (dx === 0 || dy === 0) { dst[i] *= 0.6; dst[i+1] *= 0.6; dst[i+2] *= 0.6; }
      dst[i+3] = 255;
    }
  }
}

function impressionism(src, dst, w, h, len) {
  const tmp = new Uint8ClampedArray(len);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = (y * w + x) * 4;
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const ni = ((y+dy)*w + (x+dx)) * 4;
      mr += src[ni]; mg += src[ni+1]; mb += src[ni+2]; n++;
    }
    tmp[i] = mr/n; tmp[i+1] = mg/n; tmp[i+2] = mb/n; tmp[i+3] = 255;
  }
  for (let i = 3; i < len; i += 4) {
    dst[i-3] = clamp(tmp[i-3] + 30); dst[i-2] = clamp(tmp[i-2] + 20); dst[i-1] = clamp(tmp[i-1] + 40); dst[i] = 255;
  }
}

function pixelArt(src, dst, w, h, len) {
  const colors = [[255,0,132],[0,255,132],[0,132,255],[255,240,0],[255,132,0],[0,0,0],[255,255,255]];
  const pixel = 8;
  for (let y = 0; y < h; y += pixel) for (let x = 0; x < w; x += pixel) {
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = 0; dy < pixel && y+dy < h; dy++) for (let dx = 0; dx < pixel && x+dx < w; dx++) {
      const i = ((y+dy)*w + (x+dx)) * 4; mr += src[i]; mg += src[i+1]; mb += src[i+2]; n++;
    }
    let best = 0, bestD = Infinity;
    for (let ci = 0; ci < colors.length; ci++) {
      const d = Math.abs(mr/n - colors[ci][0]) + Math.abs(mg/n - colors[ci][1]) + Math.abs(mb/n - colors[ci][2]);
      if (d < bestD) { bestD = d; best = ci; }
    }
    for (let dy = 0; dy < pixel && y+dy < h; dy++) for (let dx = 0; dx < pixel && x+dx < w; dx++) {
      const i = ((y+dy)*w + (x+dx)) * 4;
      dst[i] = colors[best][0]; dst[i+1] = colors[best][1]; dst[i+2] = colors[best][2]; dst[i+3] = 255;
    }
  }
}

function steampunk(src, dst, w, h, len) {
  for (let i = 3; i < len; i += 4) {
    const r = src[i-3], g = src[i-2], b = src[i-1];
    const gray = grayscale(r, g, b);
    dst[i-3] = clamp(gray * 1.2 + 20); dst[i-2] = clamp(gray * 0.9 + 35); dst[i-1] = clamp(gray * 0.5 + 15); dst[i] = 255;
  }
  const cx = w / 2, cy = h / 2, maxD = Math.sqrt(cx * cx + cy * cy);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const vignette = 1 - (Math.sqrt((x-cx)*(x-cx) + (y-cy)*(y-cy)) / maxD) * 0.5;
    dst[i] = clamp(dst[i] * vignette); dst[i+1] = clamp(dst[i+1] * vignette); dst[i+2] = clamp(dst[i+2] * vignette);
  }
}

function glitch(src, dst, w, h, len) {
  for (let y = 0; y < h; y++) {
    const offset = Math.floor(Math.sin(y * 0.3) * 10 + Math.cos(y * 0.7) * 5);
    const noise = Math.sin(y * 1.1) > 0.7;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const sx = Math.min(Math.max(x + offset, 0), w - 1);
      const si = (y * w + sx) * 4;
      if (noise) {
        dst[i] = src[si]; dst[i+1] = src[(y * w + Math.min(x - offset, w - 1)) * 4 + 1]; dst[i+2] = src[si+2];
      } else {
        dst[i] = src[si]; dst[i+1] = src[si+1]; dst[i+2] = src[si+2];
      }
      if (noise && Math.sin(x * 0.5 + y * 0.3) > 0.9) { dst[i] = 255; dst[i+1] = 0; dst[i+2] = 255; }
      dst[i+3] = 255;
    }
  }
}

function inkWash(src, dst, w, h, len) {
  const tmp = new Uint8ClampedArray(len);
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const i = (y * w + x) * 4;
    let mr = 0, mg = 0, mb = 0, n = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const ni = ((y+dy)*w + (x+dx)) * 4;
      mr += src[ni]; mg += src[ni+1]; mb += src[ni+2]; n++;
    }
    tmp[i] = mr/n; tmp[i+1] = mg/n; tmp[i+2] = mb/n; tmp[i+3] = 255;
  }
  for (let i = 3; i < len; i += 4) {
    const gray = grayscale(tmp[i-3], tmp[i-2], tmp[i-1]);
    const ink = gray < 100 ? 30 : gray < 180 ? 140 : 240;
    dst[i-3] = ink; dst[i-2] = ink; dst[i-1] = ink; dst[i] = 255;
  }
}

function retroComic(src, dst, w, h, len) {
  const pal = [[232,48,48],[48,120,216],[248,208,48],[48,160,48],[0,0,0],[245,230,200]];
  for (let i = 3; i < len; i += 4) {
    const r = src[i-3], g = src[i-2], b = src[i-1];
    let best = 0, bestD = Infinity;
    for (let ci = 0; ci < pal.length; ci++) {
      const d = Math.abs(r - pal[ci][0]) + Math.abs(g - pal[ci][1]) + Math.abs(b - pal[ci][2]);
      if (d < bestD) { bestD = d; best = ci; }
    }
    dst[i-3] = pal[best][0]; dst[i-2] = pal[best][1]; dst[i-1] = pal[best][2]; dst[i] = 255;
  }
  for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) {
    const gray = grayscale(dst[(y*w+x)*4], dst[(y*w+x)*4+1], dst[(y*w+x)*4+2]);
    const dot = Math.min(Math.floor((255-gray)/255*4), 4);
    if ((x + y) % 8 < 4) {
      for (let dy = -dot; dy <= dot; dy++) for (let dx = -dot; dx <= dot; dx++) {
        if (dx*dx + dy*dy <= dot*dot) {
          const pi = ((y+dy)*w + (x+dx)) * 4;
          if (pi >= 0 && pi + 2 < len) { dst[pi] = 0; dst[pi+1] = 0; dst[pi+2] = 0; }
        }
      }
    }
  }
}
