// All coordinates, including the sloping edges, live on the same pixel grid.
export const ink = '#0c1729', cream = '#fff4d4', gold = '#ffbd39';
export function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function disc(c, x, y, r, color) {
  for (let i = -r; i <= r; i++) {
    const dx = Math.round(Math.sqrt(r * r - i * i));
    box(c, x - dx, y + i, 2 * dx + 1, 1, color);
  }
}

export function line(c, x, y, x2, y2, color, width = 1) {
  const n = Math.max(1, Math.abs(x - x2), Math.abs(y - y2));
  for (let i = 0; i <= n; i++) box(c, x + (x2 - x) * i / n, y + (y2 - y) * i / n, width, width, color);
}

export function poly(c, color, ...coords) {
  const ys = coords.filter((_, i) => i % 2);
  const end = Math.max(...ys);
  for (let y = Math.min(...ys); y < end; y++) {
    const xs = [];
    for (let i = 0; i < coords.length; i += 2) {
      const j = (i + 2) % coords.length;
      const a = coords[i + 1], b = coords[j + 1];
      if ((a <= y && b > y) || (b <= y && a > y)) {
        xs.push(Math.round(coords[i] + (coords[j] - coords[i]) * (y - a) / (b - a)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) box(c, xs[i], y, xs[i + 1] - xs[i], 1, color);
  }
}

export function sprite(c, x, y, rows, colors, size = 1) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (colors[row[i]]) box(c, x + i * size, y + j * size, size, size, colors[row[i]]);
    }
  });
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:/+-.!?';
const glyphs = [
  '0e11111f111111','1e11111e11111e','0f10101010100f','1e11111111111e',
  '1f10101e10101f','1f10101e101010','0f10101311110f','1111111f111111',
  '0e04040404040e','0702020202120c','11121418141211','1010101010101f',
  '111b1515111111','11191515131111','0e11111111110e','1e11111e101010',
  '0e11111115120d','1e11111e141211','0f10100e01011e','1f040404040404',
  '1111111111110e','11111111110a04','1111111515150a','11110a040a1111',
  '11110a04040404','1f01020408101f','0e11131519110e','040c040404040e',
  '1e01010e10101f','1e01010e01011e','02060a121f0202','1f10101e01011e',
  '0e10101e11110e','1f010204080808','0e11110e11110e','0e11110f01010e',
  '00040400040400','01010204081010','0004041f040400','0000001f000000',
  '00000000000606','04040404040004','0e110102040004',
].map(hex => hex.match(/../g).map(n => parseInt(n, 16)));

const fonts = new Map();
function font(color) {
  if (fonts.has(color)) return fonts.get(color);
  const sheet = document.createElement('canvas');
  sheet.width = glyphs.length * 6;
  sheet.height = 7;
  const c = sheet.getContext('2d');
  glyphs.forEach((rows, index) => {
    rows.forEach((bits, j) => {
      for (let i = 0; i < 5; i++) {
        if (bits & (16 >> i)) box(c, index * 6 + i, j, 1, 1, color);
      }
    });
  });
  fonts.set(color, sheet);
  return sheet;
}

export function label(c, text, x, y, color = cream, scale = 1, center = false) {
  const str = String(text).toUpperCase();
  const sheet = font(color);
  if (center) x -= Math.floor((str.length * 6 - 1) * scale / 2);
  for (const char of str) {
    const index = alphabet.indexOf(char);
    if (index !== -1) c.drawImage(sheet, index * 6, 0, 5, 7, x, y, 5 * scale, 7 * scale);
    x += 6 * scale;
  }
}
