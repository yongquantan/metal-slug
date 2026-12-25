import { W, H } from './game.mjs';
import { box, disc, line, gold } from './pixels.mjs';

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
  box(c, 0, 0, c.canvas.width, H, grad);
  if (index === 2) {
    for (let i = 0; i < 130; i++) box(c, rand(c.canvas.width), rand(107), 1, 1, '#cfeaff');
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

export function scenery(index) {
  let seed = 8352;
  const rand = n => {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  };
  const p = palettes[index];
  const backdrop = layer(768, c => {
    sky(c, p, index, rand);
    clouds(c, p, rand);
    horizon(c, p, rand, index);
  });
  return (c, v) => {
    c.drawImage(backdrop, 45 + Math.round(v.x * 3), 0, W, 162, 0, 0, W, v.horizon + 1);
  };
}

function palm(v, x, z, s) {
  v.model(x, 0, z);
  for (let j = 0; j < 9; j++) v.box(-s * j * .12, j * .65, 0, .52, .71, .49, j % 2 ? '#995336' : '#c88b41');
  for (let i = 0; i < 7; i++) {
    v.model(x - s, 5.6, z, i * .91);
    for (let j = 0; j < 6; j++) {
      const y = j * (.42 + i % 3 * .12) - .13 * j * j;
      v.box(0, y, j * .53, 1.35 - .17 * j, .48, .82, ['#12765b','#169951','#6fca4e'][i % 3]);
    }
  }
  v.reset();
}

export function level(v, game) {
  const b = v.box.bind(v);
  const p = game.p;
  v.reset();
  const index = game.index;
  const metal = index === 2 ? '#463779' : '#364263';
  for (let z = Math.floor((p.z - 5) / 6) * 6; z < p.z + 54; z += 6) {
    for (const s of [-1, 1]) {
      const i = Math.abs(z / 6 + s * 3);
      const x = 7.85 * s;
      b(x, .38, z, .32, .74, 6, metal);
      b(x, .78, z, .4, .12, 6, '#bbc5c4');
      b(x, .59, z, .52, 1.21, .55, '#27324b');
      b(x, 1.14, z, .53, .19, .55, index === 2 ? '#66faff' : '#ffb331');
      if (!index && i % 4 === 0) {
        for (let j = 0; j < 1 + i % 3; j++) {
          const paint = ['#da5631', '#2b86ab', '#dc9332'][(i + j) % 3];
          b(s * 10, 1.36 + 2.72 * j, z, 3.7, 2.7, 5.8, paint);
          for (let k = -2; k <= 2; k++) {
            b(s * 8.12, 1.36 + 2.72 * j, z + k, .2, 2.58, .22, paint);
          }
          for (let k = -1; k <= 1; k++) b(s * 10 + k, 1.36 + 2.72 * j, z - 2.94, .09, 2.6, .1, metal);
        }
      }
      if (index === 0 && i % 4 === 1) palm(v, s * 9, z, s);
      if (!index && i % 6 === 2) {
        const crane = index === 2 ? '#805bb2' : '#de5830';
        b(s * 12, 5, z, .85, 12, 1, crane);
        b(s * 10, 8, z, 11, .84, 1.5, crane);
        b(s * 12, 7, z, 3, 1.8, 2.3, metal);
        b(s * 12, 7.3, z - 1.17, 2.4, .63, .12, '#8cdbef');
        for (let j = 0; j < 7; j++) b(s * (5 + j), 8.5 + j * .35, z, 1.15, .28, .21, metal);
        b(s * 5, 6.8, z, .08, 2.4, .08, metal);
        b(s * 5, 5.6, z, .48, .45, .48, '#ffb238');
      }
      if (index === 1) {
        b(s * 9, 1.7, z, 1, 1, 6, '#d75e34');
        b(s * 9, 1.7, z, 1.2, 1.2, .4, metal);
        if (i % 3 === 0) {
          b(s * 12, 5, z, 2, 13, 2, metal);
          for (let j = 0; j < 4; j++) b(s * 12, 7 + j, z, 2.2, .5, 2.2, '#ff7524');
          b(s * 12, 11.8, z, 1.7, 1 + Math.sin(game.tick * .21 + i), 1.7, '#ffdb59');
          b(s * 12, 4, z, 6.3, .4, 4, metal);
          b(s * 9.3, 2, z, .4, 5, .4, '#ed9c32');
        }
        if (i % 6 === 1) b(s * 6, 7.7, z, 12, .85, .85, '#ae4331');
      }
      if (index === 2) {
        b(s * 15, 3, z, 4, 8 + i % 5, 5, '#29204e');
        b(s * 12.9, 4, z, .12, .28, 4, i % 2 ? '#ff57b5' : '#4afffb');
        if (i % 3 === 0) {
          b(s * 9.4, 4, z, 2.7, 11, 2.8, '#594885');
          b(s * 9.4, 8, z, 3, .32, 3, '#30ecff');
          for (let j = 0; j < 4; j++) b(s * (8 - j * .82), 6 + j * .79, z, 1.55, 1.3, 1.3, metal);
          b(s * 2.6, 8.8, z, 5.2, 1.2, 1.2, metal);
          b(s * 2.6, 8.6, z - .65, 4.4, .16, .12, '#ff57b5');
        }
      }
    }
  }
  const gate = game.gates[0];
  if (gate < p.z + 35) {
    for (let i = -7; i <= 7; i++) {
      b(i, .06, gate + 1, .75, .1, .32, game.lock ? '#ff4223' : '#ffc447');
    }
    if (game.lock) for (const s of [-1, 1]) {
      b(s * 7.3, 1.55, gate + 1, .25, 3.1, .25, metal);
      b(s * 7.3, 3.1, gate + 1, .48, .4, .48, game.tick % 30 < 15 ? '#ff4223' : '#ffc447');
    }
  }
  for (const crate of game.cover) {
    if (Math.abs(crate.z - p.z) > 36 || crate.z < p.z - 2.5) continue;
    v.model(crate.x, 0, crate.z);
    b(0, .8, 0, 1.6, 1.6, 1.6, '#af6234');
    for (const s of [-1, 1]) {
      b(s * .66, .8, 0, .21, 1.66, 1.66, '#f3ac51');
      b(0, .8 + s * .66, 0, 1.69, .19, 1.69, '#f3ac51');
      for (const t of [-1,1]) b(s * .65, .8 + t * .65, -.84, .27, .27, .12, metal);
    }
    if (crate.drop) b(0, .82, -.835, .98, .98, .1, '#182840');
  }
  v.reset();
  for (const item of game.items) {
    if (item.z < p.z - 3 || item.z > p.z + 36) continue;
    const y = .84 + Math.sin(game.tick * .08) * .12;
    const color = item.type === 'H' ? '#ffbd30' : item.type === 'C' ? '#6ef2ff' : '#5bef7a';
    b(item.x, .04, item.z, 1.25, .07, 1.25, color);
    b(item.x, y, item.z, 1.15, 1.15, .89, color);
    b(item.x, y, item.z - .46, .93, .93, .06, '#132138');
  }
}
