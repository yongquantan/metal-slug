import { box, disc, line, poly, sprite, label, ink, cream, gold } from './pixels.mjs';

const palette = {
  x: '#0a1021', n: '#1d2942', b: '#3e5774', s: '#8594a0', w: '#fff5d7',
  t: '#13516a', a: '#0084a1', c: '#26d9df', i: '#abffff',
  r: '#a42e34', o: '#ff5924', y: '#ffb630', l: '#ffee72',
  m: '#ff0474', p: '#ff83e1',
};

export const helmet = [
  '.....xxxxxxxx...',
  '...xxccccciicxx.',
  '..xccaaaccaaaax.',
  '.xcaataaaattacxx',
  '.xcaatttttttaaax',
  'xccatxxxxxxxxxxx',
  'xatxxnylllllllyx',
  'xatbbxoywwyyyoyx',
  'xatnsxrooyooorxx',
  '.xtbbxxxxxxxxxx.',
  '..xxxxtttbnbsx..',
  '....xxxxbbnxx...',
  '...xoorxxxxxx...',
];

const torso = [
  '...xooooooox...',
  '..xxrrooorrxx..',
  '.xsxnnrrrntcx..',
  'xnbxcasnbnacax.',
  'xbsxaattnnttax.',
  'xnbxtttbbbbnnx.',
  'xbnxnnbnssnxxx.',
  '.xxxnnyyynnxx..',
  '..xxxxxxxxxxx..',
];

const gun = [
  '....xxxxxx............',
  '...xsssbbsxxxx..xxx...',
  'xxxxnnnnnnssbxxxxbxxxx',
  'xbtbbbbbnnnnnnnbsnbbsx',
  'xnnnyyyynbbbbxxxxbxxxx',
  '.xxxxnnnxxxnx...xxx...',
  '...xbsssx.xxx.........',
  '...xnnnbx.............',
  '...xxxxxx.............',
];

const glove = ['.xxxx...', 'xccacxx.', 'xaatsbsx', '.xttnbnx', '..xxxxx.'];
const pistol = ['..xxx....xx..', '.xxxxxxxxxxxx', '.xsssssssssbx', '.xbbbbnnnnbbx', '.xxxxxxxxxxxx', '.xnbnx.......', '.xxxx........'];
const sprites = new Map();
function stamp(c, x, y, rows) {
  if (!sprites.has(rows)) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(...rows.map(row => row.length));
    canvas.height = rows.length;
    sprite(canvas.getContext('2d'), 0, 0, rows, palette);
    sprites.set(rows, canvas);
  }
  c.drawImage(sprites.get(rows), x, y);
}

function flash(c, x, y) {
  poly(c, '#ff6f23', x, y - 5, x + 4, y - 3, x + 12, y - 6, x + 9, y - 1,
    x + 17, y, x + 8, y + 2, x + 11, y + 6, x, y + 3);
  poly(c, '#fff9ae', x, y - 3, x + 6, y - 1, x + 13, y, x, y + 3);
}

function foot(c, x, y) {
  box(c, x, y, 7, 8, ink);
  box(c, x + 1, y, 5, 3, '#047591');
  box(c, x + 1, y + 3, 5, 2, '#35425c');
  box(c, x + 3, y + 4, 6, 4, ink);
  box(c, x + 4, y + 5, 4, 1, '#8598a3');
}

export function hero(c, p, tick) {
  const step = p.walk ? Math.sin(tick * .35) : 0;
  const offset = p.grounded ? Math.round(4 * step) : 3;
  foot(c, -7 - offset, p.grounded ? -8 - Math.max(0, -offset) : -12);
  foot(c, 1 + offset, p.grounded ? -8 - Math.max(0, offset) : -9);
  const bob = p.walk ? Math.round(Math.abs(step) * 2) : Math.round(Math.sin(tick * .09) * .7);
  c.translate(0, bob);
  for (let i = 1; i < 19; i++) {
    const y = -18 + Math.sin(tick * .18 - i * .35) * i * .14 - i * .21;
    box(c, -4 - i, y, 1, 5, ink);
    box(c, -4 - i, y + 1, 1, 3, '#ff4421');
    box(c, -4 - i, y + 1, 1, 1, '#ff962c');
  }
  stamp(c, -9, -17, torso);
  stamp(c, -8, -29, helmet);
  c.save();
  c.translate(1, -15);
  if (p.up) c.rotate(-Math.PI / 2);
  const recoil = p.fire >= (p.heavy ? 4 : 14) ? -2 : 0;
  stamp(c, recoil, -4, p.heavy ? gun : pistol);
  if (recoil) flash(c, p.heavy ? 20 : 11, -1);
  stamp(c, -6, -1, glove);
  c.restore();
}

const robot = [
  '......xxxxxxx...',
  '....xxyssoooox..',
  '...xoyywoorrrox.',
  '..xoyyoooorrrox.',
  '.xroorxxxxxxxxxx',
  '.xroxxnnnnnnnnnx',
  '.xrbxrooolllllox',
  '.xrrxxnnnnnnnxx.',
  '..xxbbxxxxxxbx..',
  '...xsnnbbbbsx...',
  '.xxxnxxxxxxxnx..',
  'xrooxbbnnsnboxx.',
  'xoyooxsnbbnoorx.',
  'xorrxbnnssnrrnx.',
  '.xxxbsnnyynnbx..',
  '..xnnnxxxxnnnx..',
  '..xbsx....xsbx..',
  '..xonx....xrox..',
  '.xrrrx....xrrox.',
  '.xxxxx....xxxxx.',
];

function sentry(c, e) {
  const walk = Math.round(Math.sin(e.age * .25) * 2);
  stamp(c, -8, -10 + Math.abs(walk), robot);
  for (const d of [-1, 1]) {
    box(c, d * (5 + walk) - 3, 9, 7, 5, ink);
    box(c, d * (5 + walk) - 2, 10, 5, 2, '#6b6571');
  }
  box(c, 0, -1, 16, 6, ink);
  box(c, 2, 0, 13, 2, '#626679');
  box(c, 7, 1, 4, 1, '#ff4932');
  box(c, -1, 1, 5, 4, '#e65b32');
}

function drone(c, e, tick) {
  const prop = 3 + tick * 5 % 8;
  for (const d of [-1, 1]) {
    const x = d * 12;
    box(c, x - prop, -10, 2 * prop, 2, ink);
    box(c, x - 1, -11, 2, 6, ink);
    box(c, x - 4, -6, 9, 8, ink);
    box(c, x - 3, -5, 7, 3, '#ee6436');
    box(c, x - 3, -5, 7, 1, gold);
    box(c, x - 2, 2, 5, 2 + tick % 3, '#58faff');
    box(c, x - 1, 2, 3, 2, cream);
  }
  disc(c, 0, 0, 9, ink);
  disc(c, 0, -1, 7, '#ab332f');
  disc(c, 0, -2, 6, '#fb622b');
  box(c, -3, -7, 7, 2, gold);
  box(c, -6, -2, 13, 6, ink);
  disc(c, 1, 0, 3, '#ef2341');
  box(c, 0, -1, 3, 3, '#fff589');
  box(c, -2, 7, 6, 4, '#1a1b37');
}

function tracks(c, tick) {
  box(c, -21, -12, 43, 12, ink);
  box(c, -24, -10, 49, 7, ink);
  box(c, -21, -10, 43, 8, '#435069');
  for (let i = -18; i <= 18; i += 9) {
    disc(c, i, -6, 4, '#14182a');
    disc(c, i, -6, 2, '#72818b');
  }
  for (let i = -21; i < 21; i += 5) box(c, i + tick % 5, -2, 3, 1, '#788183');
}

export function tank(c, p, tick, enemy = false) {
  const light = enemy ? '#ff9d36' : '#c5e64c', mid = enemy ? '#d54b33' : '#699338';
  const dark = enemy ? '#722441' : '#2e573a';
  tracks(c, p.walk ? tick : 0);
  box(c, -25, -19, 51, 10, ink);
  box(c, -26, -16, 54, 8, ink);
  box(c, -24, -17, 48, 7, dark);
  box(c, -24, -17, 48, 3, mid);
  box(c, -23, -18, 45, 2, light);
  for (let x = -21; x < 18; x += 10) {
    box(c, x, -15, 8, 5, ink);
    box(c, x + 1, -15, 6, 4, mid);
    box(c, x + 2, -14, 2, 1, light);
  }
  box(c, 20, -15, 6, 4, ink);
  box(c, 21, -14, 4, 2, cream);
  c.save();
  c.translate(1, -24);
  if (p.up) c.rotate(-Math.PI / 2);
  const recoil = p.fire > 13 ? -4 : 0;
  box(c, 0, -3, 38 + recoil, 7, ink);
  box(c, 0, -1, 36 + recoil, 3, '#52637b');
  box(c, 0, -2, 34 + recoil, 1, '#bcc4ab');
  box(c, 29 + recoil, -5, 10, 11, ink);
  box(c, 30 + recoil, -3, 7, 7, mid);
  box(c, 30 + recoil, -3, 7, 2, light);
  if (recoil) flash(c, 35, 0);
  c.restore();
  line(c, -14, -29, -18, -42, ink);
  box(c, -19, -43, 3, 3, '#ff5b33');
  box(c, -10, -34, 15, 6, ink);
  box(c, -8, -33, 10, 2, light);
  box(c, -15, -31, 27, 13, ink);
  box(c, -18, -27, 34, 9, ink);
  box(c, -14, -29, 24, 9, mid);
  box(c, -16, -26, 30, 6, dark);
  box(c, -13, -29, 21, 2, light);
  box(c, -10, -26, 8, 5, ink);
  box(c, -9, -25, 6, 2, enemy ? '#ff5522' : '#6bfcff');
  box(c, 3, -27, 7, 7, ink);
  box(c, 4, -26, 5, 5, mid);
  box(c, 5, -25, 3, 3, light);
}

function airship(c, e, tick, finale) {
  const light = finale ? '#d093ff' : '#ffae42', mid = finale ? '#9854cb' : '#d85533';
  for (const d of [-1, 1]) {
    const x = d * 34;
    box(c, x - 10, -16, 20, 32, ink);
    box(c, x - 7, -14, 14, 24, mid);
    box(c, x - 7, -14, 14, 4, light);
    for (let j = 0; j < 4; j++) box(c, x - 6, j * 4 - 6, 12, 2, ink);
    box(c, x - 6, 16, 13, 6, '#00becd');
    box(c, x - 4, 16, 9, 8 + tick % 5, '#97ffed');
    box(c, x - 2, 16, 5, 6, cream);
    box(c, x - 2, -23, 4, 9, ink);
    const r = 6 + tick * 6 % 18;
    box(c, x - r, -22, 2 * r, 3, ink);
  }
  poly(c, ink, -29,-15, -17,-25, 17,-25, 29,-15, 29,12, 16,25, -16,25, -29,12);
  box(c, -24, -14, 48, 25, '#404868');
  box(c, -19, -18, 38, 35, mid);
  box(c, -16, -22, 32, 6, light);
  for (const d of [-1, 1]) {
    box(c, d * 18 - 6, 7, 12, 19, ink);
    box(c, d * 18 - 4, 8, 8, 13, '#596075');
    box(c, d * 18 - 3, 19, 6, 4, mid);
  }
  disc(c, 0, -1, 16, ink);
  disc(c, 0, -1, 12, '#730f40');
  disc(c, 0, -1, 9, '#f4323a');
  disc(c, 0, -1, e.fire < 24 ? 8 : 5, '#ffcc31');
  disc(c, 1, -2, 3, cream);
}

export function enemy(c, e, tick, index) {
  if (e.type === 'sentry') sentry(c, e);
  else if (e.type === 'drone') drone(c, e, tick);
  else if (e.flying) airship(c, e, tick, index === 2);
  else {
    c.save();
    c.translate(0, e.h);
    const size = e.type === 'boss' ? 1.7 : .8;
    c.scale(size, size);
    tank(c, { fire: 0, walk: true }, tick, true);
    c.restore();
  }
  if (e.fire < 24 && tick % 10 < 6) label(c, '!', -2, -e.h - 12, '#ff371a');
  if (e.flash) disc(c, 0, 0, Math.floor(e.h * .7), '#fff5b5bd');
}

export function rocket(c) {
  box(c, -7, -2, 12, 5, ink);
  box(c, -7, -3, 3, 7, '#ff472a');
  box(c, -4, -1, 8, 3, cream);
  box(c, 3, -1, 3, 3, '#ff572a');
  box(c, 6, 0, 2, 1, gold);
}

const plasma = [
  '...xxxxx...',
  '..xxmmmxx..',
  '.xxmmmmmxx.',
  'xxmmpppmmxx',
  'xmmpwwwpmmx',
  'xmmpwwwpmmx',
  'xmmpwwwpmmx',
  'xxmmpppmmxx',
  '.xxmmmmmxx.',
  '..xxmmmxx..',
  '...xxxxx...',
];

export function incoming(c, x, y) {
  stamp(c, Math.round(x) - 5, Math.round(y) - 5, plasma);
}

export function shot(c, s) {
  c.rotate(s.angle);
  if (s.type === 'rocket') {
    box(c, -14, -2, 8, 5, '#ff6e17');
    box(c, -11, -1, 5, 3, '#fff382');
    rocket(c);
  } else {
    const r = s.type === 'shell' ? 3 : 1;
    box(c, -11, -r, 13, 2 * r + 1, '#ff731d');
    box(c, -7, -r, 10, 2 * r + 1, gold);
    box(c, -6, 1 - r, 9, 2 * r - 1, '#fffac0');
  }
}

export function effect(c, f) {
  if (f.type === 'spark') box(c, f.x, f.y, 3, 2, f.life < 5 ? '#ff5217' : '#fff05b');
  if (f.type === 'smoke') disc(c, f.x, f.y, Math.floor(f.life / 3), '#fff5d6bf');
  if (f.type === 'blast' && f.life <= 13) {
    const r = Math.ceil(Math.sin(Math.PI * f.life / 14) * 13);
    disc(c, f.x, f.y, r + 1, f.life > 5 ? '#c43618' : '#473352b0');
    disc(c, f.x, f.y, r, f.life > 5 ? '#ff6612' : '#74617599');
    if (f.life > 4) disc(c, f.x + 1, f.y - 1, r - 2, '#ffbc20');
    if (f.life > 6) disc(c, f.x, f.y, r - 4, '#fffab1');
  }
}
