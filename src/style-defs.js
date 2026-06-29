const PAGES = 4;
const PER_PAGE = 4;

export const STYLE_DEFS = [
  { name: 'Van Gogh' },
  { name: 'Neon' },
  { name: 'Anime' },
  { name: 'Pop Art' },
  { name: 'Graffiti' },
  { name: 'Oil Painting' },
  { name: 'Watercolor' },
  { name: 'Sketch' },
  { name: 'Mosaic' },
  { name: 'Cubism' },
  { name: 'Impressionism' },
  { name: 'Pixel Art' },
  { name: 'Steampunk' },
  { name: 'Glitch' },
  { name: 'Ink Wash' },
  { name: 'Retro Comic' },
];

const COLORS = [
  '#1a3a5c','#ff00ff','#fce4d6','#ff0000','#e94560',
  '#8b4513','#a8d8ea','#f5f0e8','#457b9d','#8c5e35',
  '#ff9999','#ff0084','#4a3728','#00ffff','#f5f0e8','#e83030',
];

export function generateThumbs(size = 64) {
  return COLORS.map((color, index) => {
    if (index === 1) {
      const img = new Image();
      img.src = 'assets/cyberpunk-filter.png';
      return img;
    }
    if (index === 7) {
      const img = new Image();
      img.src = 'assets/sketch-filter.png';
      return img;
    }
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    return c;
  });
}

export function getNumStyles() {
  return STYLE_DEFS.length;
}

export function getNumPages() {
  return PAGES;
}

export function getStylesPerPage() {
  return PER_PAGE;
}

export function getStyleForPage(page) {
  const start = page * PER_PAGE;
  return STYLE_DEFS.slice(start, start + PER_PAGE);
}
