import { H } from './game.mjs';

function pole(v, x, z) {
  const a = v.project(x, 0, z);
  const top = v.project(x, 7, z);
  const shade = '#473c2c';
  v.line(a, top, shade, a.scale * .16);
  v.line(v.project(x - .8, 6.7, z), v.project(x + .8, 6.7, z), shade, a.scale * .13);
  for (const side of [-.68, .68]) {
    const start = v.project(x + side, 6.9, z);
    const dest = v.project(x + side, 6.9, z + 21);
    const c = v.c;
    c.strokeStyle = shade;
    c.lineWidth = Math.max(.8, .012 * a.scale);
    c.beginPath();
    c.moveTo(start.x, start.y);
    c.quadraticCurveTo((dest.x + start.x) * .5, (dest.y + start.y) * .5 + 1.7 * a.scale, dest.x, dest.y);
    c.stroke();
  }
}

export function level(v, game) {
  const { p, index } = game;
  const c = v.c;
  for (let z = Math.floor((p.z + 70) / 21) * 21; z > v.z + .5; z -= 21) {
    c.globalAlpha = Math.max(.1, .86 - (z - p.z) * .012);
    pole(v, 8.2, z);
    c.globalAlpha = 1;
  }
  for (const s of [-1, 1]) {
    for (let i = Math.floor((p.z + 68) / 4); i >= 0 && i * 4 > v.z + .5; i--) {
      const z = i * 4;
      const k = Math.abs(i + s * 11);
      const x = s * 7.65;
      v.box(x, .12, z, .44, .24, 3.95, '#a79b84');
      v.box(x, .6, z, .14, 1.2, .14, '#6b5643');
      v.box(x, .99, z, .11, .1, 4, '#755f46');
      v.box(x, .55, z, .06, .06, 4, '#796048');
      const a = v.project(x, 0, z);
      if (a.y < H + 150) {
        const end = v.project(x, 0, z + 3);
        v.line(a, end, '#c99c49b0', a.scale * .12);
      }
      if (k % 11 === 1) {
        if (!index) v.prop('props', 3, s * 12, 0, z, 9.3, 11.2, s > 0);
        else v.prop('sites', (index - 1) * 3, s * 11, 0, z, 7, 11, s > 0);
        v.contactAt(s * 12, z, 12, 6);
      }
      if (k % 7 === 3) {
        if (!index) v.prop('props', 4, s * 11.3, 0, z, 6.8, 5.6, s > 0);
        else v.prop('sites', (index - 1) * 3 + 1, s * 11.4, 0, z, 7, 4, s > 0);
        v.contactAt(s * 11, z, 10, 4);
      }
      if (index && k % 9 === 6) v.prop('sites', index * 3 - 1, s * 12, 0, z, 6, 8, s < 0);
      if (k % 5 === 1) {
        v.prop('props', 5, x, 0, z, 1.46, 1.5);
        v.contactAt(x, z, 2.5, 1.8);
      }
      const size = .54 + .4 * Math.sin(i * 11);
      v.prop('props', 2, s * (7.35 + .5 * Math.sin(i)), 0, z + 1, size, size * .74);
      v.prop('props', 2, s * (5.95 + Math.cos(i)), 0, z, size * .53, size * .33);
    }
  }
  for (const crate of game.cover) {
    if (crate.z > p.z - 1.4 && crate.z < p.z + 46) {
      v.prop('crate', 0, crate.x, 0, crate.z, 1.62, 1.62);
      v.contactAt(crate.x, crate.z, 3.9, 3.6);
    }
  }
  for (const item of game.items) {
    if (item.z < p.z - 2 || item.z > p.z + 32) continue;
    v.contactAt(item.x, item.z, 1.75, 1.1);
    v.prop('props', 1, item.x, 0, item.z, .95, .68);
  }
}
