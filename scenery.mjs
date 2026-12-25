import { W, H, floor } from './game.mjs';
import { box, disc, line, poly, label, ink, gold, cream } from './pixels.mjs';

const palettes = [
  { sky: ['#1789cf', '#4ed7f2', '#fff6c0'], cloud: ['#a2e7f2', '#dbf9ef', '#fffde5'],
    far: '#7ecbdb', ridge: '#499bb6', rock: ['#295778', '#347592', '#4698a5', '#72b5af'],
    leaves: ['#126273', '#128575', '#47ba6a', '#b5df60'], sea: ['#1081ae', '#0bb6c8', '#64e5dc'],
    steel: ['#303754', '#9f4441', '#ea6a38', '#ffb453'] },
  { sky: ['#70296a', '#f46759', '#ffdc78'], cloud: ['#cf4863', '#ff875c', '#ffb951'],
    far: '#e06554', ridge: '#ab4351', rock: ['#502d51', '#743557', '#a04851', '#ed7855'],
    leaves: ['#492544', '#824048', '#d06542', '#ffb740'], sea: ['#682e57', '#b84057', '#fc875a'],
    steel: ['#372441', '#78334c', '#c9523c', '#ff9355'] },
  { sky: ['#100e36', '#343885', '#c767a2'], cloud: ['#403b89', '#654792', '#9b6ab8'],
    far: '#67488e', ridge: '#3e367d', rock: ['#171b43', '#30285f', '#514690', '#7261b0'],
    leaves: ['#101c38', '#163f60', '#18868a', '#34dfb0'], sea: ['#101943', '#2a3677', '#6f58bc'],
    steel: ['#191936', '#38326b', '#615199', '#da73cf'] },
];

function layer(width, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = H;
  draw(canvas.getContext('2d'));
  return canvas;
}

function sky(c, p, index, rand) {
  const grad = c.createLinearGradient(0, 0, 0, 164);
  p.sky.forEach((v, i) => grad.addColorStop(i / 2, v));
  box(c, 0, 0, W, H, grad);
  if (index === 2) {
    for (let i = 0; i < 130; i++) box(c, rand(W), rand(107), 1, 1, '#cfeaff');
  }
  if (index) {
    const color = index === 1 ? '#fff8a9' : '#b0efff';
    disc(c, 203, 86, 47, color + '22');
    disc(c, 203, 86, 40, color + '55');
    disc(c, 203, 86, 35, color);
    if (index === 2) {
      for (let i = 0; i < 18; i++) disc(c, 185 + rand(37), 66 + rand(41), 2 + rand(6), '#94d7ff');
    }
  }
  for (let y = 161; y < H; y++) {
    const color = p.sea[y < 166 ? 2 : y < 183 ? 1 : 0];
    box(c, 0, y, W, 1, color);
    for (let i = 0; i < 17; i++) box(c, rand(W), y, rand(30), 1, p.sea[rand(3)]);
    if (index) box(c, 171 + rand(44), y, 10 + rand(43), 1, index === 1 ? '#ffbd55' : '#b880db');
  }
}

function clouds(c, p, rand) {
  for (const [x, y, size] of [[9,97,43],[66,111,38],[136,73,14],[207,117,24],[296,104,43],[347,99,27],[444,89,45],[518,100,28],[606,72,20],[683,108,39],[760,94,33]]) {
    for (let i = 0; i < 18; i++) {
      const dx = rand(size * 3) - size * 1.5;
      const r = Math.floor((1 - Math.abs(dx) / (size * 2)) * (size / 2 + rand(size / 2)));
      for (let k = 0; k < 3; k++) disc(c, x + dx, y + rand(5) + k * 3, Math.max(1, r - k * 2), p.cloud[2 - k]);
    }
    for (let j = 0; j < 6; j++) box(c, x - rand(size * 2), y + rand(10), size + rand(size * 2), 2, p.cloud[rand(3)]);
  }
  for (let i = 0; i < 55; i++) box(c, rand(768), 45 + rand(68), 7 + rand(41), 1, p.cloud[1]);
}

function tower(c, x, y, height, color) {
  line(c, x - 7, y, x, y - height, color, 2);
  line(c, x + 7, y, x, y - height, color, 2);
  line(c, x, y - height, x, y - height - 7, color);
  for (let i = 0; i < height - 5; i += 6) {
    const w = Math.floor(7 * (height - i) / height);
    line(c, x - w, y - i, x + w, y - i - 6, color);
    box(c, x - w - 2, y - i, w * 2 + 6, 1, color);
  }
  box(c, x - 1, y - height - 8, 3, 2, '#ff5945');
}

function horizon(c, p, rand, stage) {
  for (let j = 0; j < 2; j++) {
    const color = j ? p.ridge : p.far;
    for (let x = 0; x < 768; x += 3) {
      const y = 130 + j * 14 + Math.sin(x * .031 + j) * 10 + Math.sin(x * .083) * 5 + rand(6);
      box(c, x, y, 3, 162 - y, color);
    }
  }
  if (!stage) {
    for (const [x, h, w] of [[0,62,60],[98,43,55],[132,78,39],[172,68,29],[190,36,52],[268,24,47],[393,65,67],[515,40,67],[569,77,35],[607,57,50],[681,35,62],[767,62,58]]) {
      if (h > 70) {
        box(c, x - 10, 154 - h, 23, 11, p.rock[0]);
        tower(c, x + 3, 155 - h, 29, p.rock[0]);
        box(c, x - 8, 156 - h, 9, 3, gold);
      }
      for (let dx = -w; dx <= w; dx += 3) {
        const height = Math.floor(h * Math.sqrt(1 - dx ** 2 / w ** 2) + rand(6));
        const y = 162 - height;
        box(c, x + dx, y, 3, height, p.rock[dx > 0 ? 0 : 1]);
        box(c, x + dx, y, 2 + rand(5), rand(height), p.rock[dx > 0 ? rand(3) : rand(3) + 1]);
        for (let j = 0; j < 3; j++) box(c, x + dx, y + rand(height), 2, 3, p.rock[rand(3)]);
        disc(c, x + dx, y, 4 + rand(4), p.leaves[0]);
        disc(c, x + dx - 1, y - 3, 3 + rand(3), p.leaves[1]);
        disc(c, x + dx - 2, y - 5, 1 + rand(3), p.leaves[2]);
        box(c, x + dx, y - 8, 3, 1, p.leaves[3]);
      }
    }
  } else {
    for (let j = 0; j < 2; j++) {
      for (let x = -5; x < 768; x += 12 + rand(15)) {
        const y = 84 + rand(55) + j * 15;
        const width = 16 + rand(17);
        const color = p.rock[1 - j];
        box(c, x, y, width, 162 - y, color);
        box(c, x, y, 3, 162 - y, p.rock[2 - j]);
        if (stage === 1 && rand(3)) {
          const h = 20 + rand(31);
          box(c, x + 7, y - h, 10, h, color);
          for (let k = 0; k < h; k += 7) box(c, x + 5, y - h + k, 14, 2, p.rock[2]);
          for (let k = 0; k < 9; k++) disc(c, x + 11 + k * 4, y - h - k * 2, k + 1, '#7c31543a');
        } else if (!rand(3)) tower(c, x + 10, y, 20 + rand(23), color);
        for (let k = y + 4; k < 158; k += 5) {
          for (let u = 5; u < width - 2; u += 5) {
            if (!rand(3)) box(c, x + u, k, 3, 2, stage === 1 ? '#ff9558' : rand(2) ? '#35c3dc' : '#ef73ad');
          }
        }
      }
    }
  }
  box(c, 0, 162, 768, 2, p.sea[2]);
}

function crane(c, x, y, p) {
  const [dark, shadow, mid, light] = p.steel;
  for (const dir of [-1, 1]) {
    line(c, x, y, x + dir * 27, 163, dark, 8);
    line(c, x, y, x + dir * 27, 163, mid, 5);
    line(c, x, y, x + dir * 27, 163, light, 1);
    line(c, x + 4, y - 30, x + (dir === 1 ? 42 : -94), y, dark);
    line(c, x + 4, y - 30, x + (dir === 1 ? 34 : -64), y, dark);
  }
  box(c, x, y - 31, 8, 41, shadow);
  box(c, x, y - 31, 4, 41, mid);
  box(c, x - 2, y - 33, 12, 4, mid);
  box(c, x - 98, y + 6, 151, 4, dark);
  box(c, x - 98, y + 5, 151, 2, mid);
  box(c, x - 98, y - 2, 151, 3, mid);
  box(c, x - 98, y - 3, 151, 1, light);
  for (let j = -98; j < 50; j += 10) {
    line(c, x + j, y, x + j + 5, y + 5, shadow, 2);
    line(c, x + j + 5, y + 5, x + j + 10, y, mid, 2);
  }
  box(c, x - 14, y + 8, 34, 16, shadow);
  box(c, x - 13, y + 8, 16, 14, mid);
  box(c, x - 11, y + 10, 12, 6, dark);
  box(c, x - 7, y + 10, 1, 6, light);
  box(c, x - 20, y + 23, 45, 3, dark);
  box(c, x + 32, y + 7, 23, 14, shadow);
  box(c, x + 32, y + 7, 18, 11, mid);
  for (const offset of [-71, -63]) box(c, x + offset, y + 9, 1, 27, dark);
  box(c, x - 73, y + 34, 13, 5, dark);
  box(c, x - 72, y + 34, 10, 3, mid);
  line(c, x - 67, y + 39, x - 67, y + 45, dark, 2);
  box(c, x - 67, y + 44, 6, 2, dark);
  box(c, x - 63, y + 42, 2, 3, dark);
}

function ship(c, x, y, p) {
  const dark = p.rock[0];
  box(c, x + 20, y - 41, 2, 32, dark);
  box(c, x + 14, y - 36, 14, 1, dark);
  box(c, x + 11, y - 27, 21, 20, '#ffe2ae');
  box(c, x + 7, y - 29, 26, 6, dark);
  for (let j = 10; j < 30; j += 5) box(c, x + j, y - 28, 3, 2, '#a7f5fc');
  for (let i = 0; i < 7; i++) {
    const tx = x + 36 + i % 4 * 19, ty = y - 20 - Math.floor(i / 4) * 10;
    box(c, tx, ty, 18, 10, [p.steel[2], p.rock[2], p.steel[1]][i % 3]);
    box(c, tx, ty, 18, 1, '#ffd285');
    for (let k = 2; k < 17; k += 3) box(c, tx + k, ty + 2, 1, 8, '#10183855');
  }
  poly(c, dark, x, y - 14, x + 91, y - 14, x + 98, y - 18, x + 133, y - 18, x + 120, y, x + 9, y);
  box(c, x + 8, y - 5, 115, 4, p.steel[2]);
  box(c, x + 105, y - 15, 10, 2, cream);
  for (let k = 14; k < 88; k += 7) box(c, x + k, y - 12, 3, 2, p.sea[2]);
}

function palm(c, x, y, dir, p, rand) {
  const colors = p.leaves;
  for (let i = 0; i < floor - y; i += 4) {
    const bx = x - dir * Math.floor(i * .46 - Math.sin(i / 22) * 5);
    box(c, bx - 5, y + i, 11, 7, ink);
    box(c, bx - 3, y + i, 7, 4, '#814341');
    box(c, bx - 3, y + i, 3, 3, '#d48548');
  }
  for (const [dx, dy] of [[-57,19],[43,41],[-30,57],[12,48],[-60,-13],[74,15],[51,-22],[-15,-31]]) {
    for (let j = 0; j < 32; j++) {
      const t = j / 32;
      const px = x + dx * t, py = y + dy * t - Math.sin(t * Math.PI) * 19;
      const len = Math.floor(Math.sin(t * Math.PI) * 12) + rand(7);
      const dark = dy > 30 ? 0 : 1;
      line(c, px, py, px + dx * .14, py + len, ink, 3);
      line(c, px, py, px + dx * .14, py + len - 3, colors[dark], 3);
      line(c, px, py, px + dx * .09, py + len * .5, colors[dark + 1], 2);
      box(c, px, py, 3, 1, colors[dark + 2]);
    }
  }
}

function crate(c, x, y) {
  box(c, x, y, 31, 31, ink);
  box(c, x + 2, y + 2, 27, 27, '#9f5533');
  for (let i = 0; i < 4; i++) box(c, x + 4 + i * 6, y + 4, 5, 22, '#c47a41');
  for (const i of [2, 25]) {
    box(c, x + 2, y + i, 27, 4, '#e49b4e');
    box(c, x + 2, y + i, 27, 1, '#ffe080');
    box(c, x + i, y + 2, 3, 27, '#723c34');
  }
  line(c, x + 5, y + 22, x + 22, y + 5, '#934c2a', 4);
  line(c, x + 5, y + 20, x + 20, y + 5, '#f7b15c', 3);
  for (const i of [2, 24]) for (const j of [2, 24]) {
    box(c, x + i, y + j, 5, 5, '#405066');
    box(c, x + i + 1, y + j + 1, 2, 2, '#afc5bc');
  }
}

export function platform(c, x, y, w) {
  box(c, x, y, w, 9, ink);
  box(c, x + 1, y, w - 2, 2, '#f3c677');
  box(c, x + 2, y + 2, w - 4, 4, '#5e5962');
  for (let i = 4; i < w - 6; i += 9) line(c, x + i, y + 5, x + i + 3, y + 2, '#ef8937', 2);
  for (const i of [4, w - 12]) {
    box(c, x + i, y + 6, 8, 6, ink);
    box(c, x + i + 1, y + 6, 5, 3, '#7493a2');
  }
}

function deck(c, p, rand, stage) {
  for (let x = 0; x < 768; x += 32) {
    if (x % 256 < 132) {
      box(c, x, 188, 32, 2, '#213853');
      box(c, x, 188, 32, 1, '#9cbbc4');
      box(c, x, 196, 32, 1, '#214059');
      box(c, x + 2, 186, 3, 20, '#1c3049');
      box(c, x + 2, 186, 1, 20, '#93bac0');
    }
  }
  if (!stage) {
    palm(c, 21, 89, 1, p, rand);
    palm(c, 489, 104, -1, p, rand);
    palm(c, 654, 125, 1, p, rand);
  } else {
    for (const x of [16, 470, 648]) {
      box(c, x, 76, 5, 127, ink);
      box(c, x - 3, 71, 11, 9, p.rock[1]);
      box(c, x - 4, 84, 13, 3, p.rock[2]);
      box(c, x - 2, 72, 9, 4, '#ffcf66');
      line(c, x + 2, 80, x + 23, 103, ink, 2);
      box(c, x + 19, 103, 10, 5, ink);
      box(c, x + 20, 108, 8, 2, cream);
    }
  }
  for (const x of [7, 404, 435, 611]) crate(c, x, 175);
  crate(c, 435, 145);
  for (const x of [0, 156, 380, 478, 598, 738]) {
    for (let i = 0; i < 36; i++) {
      const bx = x + rand(45);
      const by = 207 - rand(17);
      line(c, bx, 206, bx + rand(15) - 8, by, p.leaves[rand(3)], 3);
      box(c, bx, by, 2, 2, p.leaves[rand(4)]);
    }
  }
  box(c, 0, 205, 768, 43, ink);
  for (let x = 0; x < 768; x += 64) {
    box(c, x, 205, 63, 4, '#e6b879');
    box(c, x, 205, 63, 1, '#fff3b3');
    box(c, x + 1, 209, 62, 3, '#975439');
    box(c, x, 213, 63, 8, '#35435a');
    box(c, x, 213, 63, 1, '#7b8488');
    for (let k = 0; k < 6; k++) box(c, x + rand(60), 206 + rand(3), 4, 1, '#b8764e');
    for (let k = 0; k < 4; k++) {
      box(c, x + k * 16, 215, 3, 3, '#16243b');
      box(c, x + k * 16, 215, 2, 1, '#9ca7a5');
    }
    for (let j = 0; j < 2; j++) {
      box(c, x, 225 + j * 10, 64, 8, '#273651');
      box(c, x, 226 + j * 10, 64, 2, '#47627a');
      box(c, x, 230 + j * 10, 64, 3, '#182740');
    }
    line(c, x + 22, 223, x + 3, 243, ink, 7);
    line(c, x + 21, 223, x + 2, 242, '#394a61', 3);
    box(c, x, 221, 10, 27, '#182036');
    box(c, x + 1, 222, 5, 26, '#3a4c65');
    if (x % 128) {
      box(c, x + 13, 213, 34, 8, ink);
      for (let j = 0; j < 4; j++) line(c, x + 14 + j * 8, 218, x + 18 + j * 8, 214, '#f5a83f', 3);
    } else {
      for (let i = 0; i < 15; i++) {
        const tx = x + rand(26), len = rand(22);
        box(c, tx, 213, 2, len, p.leaves[0]);
        box(c, tx, 213, 2, len / 2, p.leaves[1]);
        box(c, tx - 1, 212, 3, 3, p.leaves[2]);
      }
    }
  }
}

export function scenery(index) {
  let seed = 8352;
  const rand = n => {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  };
  const p = palettes[index];
  const backdrop = layer(W, c => sky(c, p, index, rand));
  const mist = layer(768, c => clouds(c, p, rand));
  const coast = layer(768, c => horizon(c, p, rand, index));
  const port = layer(768, c => {
    for (const x of [397, 680]) crane(c, x, x === 397 ? 78 : 94, p);
    ship(c, 204, 171, p);
    ship(c, 516, 173, p);
  });
  const pier = layer(768, c => deck(c, p, rand, index));

  return (c, camera, tick) => {
    function repeat(image, speed, shift = 0) {
      const x = Math.floor(camera * speed + shift) % image.width;
      c.drawImage(image, -x, 0);
      if (x + W > image.width) c.drawImage(image, image.width - x, 0);
    }
    c.drawImage(backdrop, 0, 0);
    repeat(mist, .11, tick * .026);
    repeat(coast, .24);
    repeat(port, .53);
    for (let i = 0; i < 83; i++) {
      const x = (i * 113 + tick * .26) % W;
      box(c, x, 172 + i * 17 % 32, 4 + i % 8, 1, i % 2 ? p.sea[2] : '#ffffff88');
    }
    for (let i = 0; i < 5; i++) {
      const x = (222 + i * 19 + tick * .22) % (W + 10);
      const y = 54 + i * 13 % 24;
      const dy = Math.round(Math.sin(tick * .12 + i) * 2);
      for (const d of [-1, 1]) line(c, x, y, x + d * 4, y - dy, ink);
    }
    repeat(pier, 1);
    if (index === 0 && camera < 200) {
      box(c, 137 - camera, 166, 4, 39, ink);
      box(c, 120 - camera, 161, 38, 17, ink);
      box(c, 122 - camera, 163, 34, 13, '#d94a2b');
      label(c, 'GO', 126 - camera, 166, cream);
      for (let i = 0; i < 2; i++) {
        const x = 141 + i * 6 - camera;
        line(c, x, 166, x + 3, 169, gold, 2);
        line(c, x + 3, 169, x, 172, gold, 2);
      }
    }
  };
}
