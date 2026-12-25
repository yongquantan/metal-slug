import { ink, gold, cream } from './pixels.mjs';

const steel = '#52617b', grey = '#9aa3ad', hot = '#ff5125', teal = '#10bfcc', navy = '#133651';

function soldier(v, p, tick, foe = false) {
  const b = v.box.bind(v);
  const step = p.walk ? Math.sin(tick * .33) : 0;
  const tint = p.immune && tick % 8 < 4 || p.flash;
  const color = tint ? '#9fffff' : foe ? hot : teal;
  const trim = foe ? '#7f2732' : '#0a6e86';
  for (const s of [-1, 1]) {
    const stride = s * step;
    b(s * .19, .33, stride * .18, .3, .47, .32, navy);
    b(s * .19, .16 + Math.max(0, stride) * .16, .04 + stride * .27, .33, .28, .49, ink);
    b(s * .19, .26 + Math.max(0, stride) * .16, -.15 + stride * .27, .31, .1, .12, steel);
    b(s * .42, 1.01, .04, .3, .33, .47, color);
    b(s * .42, .84, .2, .27, .22, .47, trim);
    b(s * .42, .91, .44, .26, .23, .24, ink);
  }
  b(0, .8, 0, .65, .61, .44, trim);
  b(0, .59, 0, .73, .17, .53, ink);
  b(0, .88, -.28, .54, .5, .26, navy);
  b(0, .95, -.39, .43, .2, .1, steel);
  b(0, .94, -.45, .21, .07, .04, gold);
  b(0, 1.18, 0, .69, .16, .57, foe ? ink : hot);
  if (!foe) {
    for (let i = 0; i < 6; i++) b(-.22 - i * .095, 1.17 + .058 * Math.sin(tick * .17 - i), -.38 - i * .074, .17, .15, .11, i === 5 ? gold : hot);
  }
  b(0, 1.48, 0, .75, .48, .64, ink);
  b(0, 1.51, .32, .62, .18, .09, foe ? '#ff083f' : gold);
  b(0, 1.66, 0, .84, .3, .77, color);
  b(0, 1.84, -.02, .63, .11, .59, color);
  b(0, 1.73, -.02, .16, .29, .76, foe ? gold : cream);
  b(0, 1.45, -.33, .72, .22, .11, trim);
  b(0, 1.46, -.395, .4, .065, .05, ink);
  for (const s of [-1,1]) {
    b(s * .41, 1.48, -.03, .13, .33, .4, navy);
    b(s * .48, 1.48, -.03, .04, .19, .19, grey);
  }
  const length = p.weapon === 'pistol' ? .54 : 1.1;
  b(.45, 1.12, .45, .24, .25, length, ink);
  b(.45, 1.17, .44, .26, .15, length * .75, p.weapon === 'C' ? '#73b745' : steel);
  b(.45, 1.12, .45 + length / 2, .24, .25, .12, grey);
  if (p.fire && p.fire >= (p.weapon === 'H' ? 3 : 12) && !foe) b(.45, 1.12, .6 + length / 2, .32, .32, .36, gold);
}

function tank(v, p, foe = false) {
  const b = v.box.bind(v);
  const color = p.flash || p.immune && p.immune % 8 < 4 ? '#afffff' : foe ? '#dd4538' : '#7fa638';
  for (const s of [-1, 1]) {
    b(s * .96, .42, 0, .62, .74, 3, ink);
    for (let j = -6; j <= 6; j++) b(s * .99, .42, j * .23, .63, .8, .14, '#324052');
    b(s * .95, .89, 0, .71, .24, 3.1, color);
    b(s * .99, .61, -1.52, .38, .16, .1, hot);
  }
  b(0, .75, 0, 1.93, .76, 2.9, color);
  b(0, 1.19, 0, 1.73, .45, 1.76, navy);
  b(0, 1.48, 0, 1.69, .46, 1.72, color);
  b(0, 1.77, -.1, 1.28, .2, 1.42, color);
  b(0, 1.91, -.29, .73, .14, .62, ink);
  b(0, 1.55, .81, .66, .5, .54, ink);
  b(0, 1.55, 1.91, .28, .3, 1.9, steel);
  b(0, 1.55, 2.85, .47, .44, .43, ink);
  b(0, 1.55, 3.07, .22, .22, .07, hot);
  b(-.6, 2.03, -.69, .045, 1.45, .045, ink);
  b(-.6, 2.73, -.69, .13, .13, .13, gold);
  for (let i = -2; i <= 2; i++) b(i * .21, .78, -1.48, .15, .34, .08, navy);
}

function drone(v, e, tick, boss, final) {
  const b = v.box.bind(v);
  const color = e.flash ? cream : final ? '#9258c3' : boss ? '#db4932' : hot;
  for (const d of [-1,1]) {
    b(d * .67, 0, 0, .47, .42, .53, ink);
    b(d * .76, .12, 0, .38, .39, .64, color);
    if (final) {
      for (let i = 0; i < 4; i++) {
        b(d * (.83 + i * .19), .2 + .07 * i, -.15 - .16 * i, .27, .16, .93, color);
        b(d * (.83 + i * .19), .2 + .07 * i, .31 - .16 * i, .23, .09, .1, '#fb4fba');
      }
      b(d * 1.39, .64, -.76, .15, .58, .46, ink);
      b(d * 1.39, .91, -.76, .17, .11, .48, teal);
    } else {
      b(d * .76, .33, 0, .08, .31, .08, ink);
      b(d * .76, .48, 0, .42 + .69 * Math.abs(Math.cos(tick * .47)), .055, .18, ink);
    }
    b(d * .76, -.24, 0, .26, .16, .32, teal);
    if (boss) {
      b(d * .65, -.28, .31, .31, .3, .7, navy);
      b(d * .65, -.28, .68, .23, .22, .18, gold);
    }
  }
  b(0, 0, 0, 1.15, .72, .87, ink);
  b(0, .19, 0, 1, .54, .92, color);
  b(0, .43, 0, .65, .18, .76, color);
  b(0, 0, .47, .82, .42, .12, ink);
  b(0, 0, .55, .36, .3, .08, '#ff0d42');
  b(0, 0, .61, .16, .15, .06, cream);
}

export function actors(v, game) {
  const { p, tick } = game;
  const b = v.box.bind(v);
  function shadow(x, z, r) {
    v.model(x, 0, z);
    b(0, .015, 0, r, .02, r * .84, '#293249');
  }
  for (const t of game.tanks) {
    if (t === p.ride || !t.armor || t.z < p.z - 3 || t.z > p.z + 48) continue;
    if (t.z < p.z + .8 && Math.abs(t.x - p.x) < 2) continue;
    shadow(t.x, t.z, 3);
    tank(v, t);
  }
  for (const e of game.enemies) {
    if (e.z > p.z + 48 || e.z < p.z - 3 || !game.vulnerable(e)) continue;
    const boss = e === game.boss;
    shadow(e.x, e.z, e.r * 2);
    if (e.altitude > 2) {
      v.model(e.x, e.y, e.z, e.yaw, boss ? 3.2 : 1.2);
      drone(v, e, tick, boss, boss && game.index === 2);
    } else {
      v.model(e.x, 0, e.z, e.yaw, boss ? 1.95 : 1);
      if (e.type === 'sentry') soldier(v, e, tick, true);
      else tank(v, e, true);
    }
    if (boss && e.turret) {
      v.model(e.x, e.y + 1.65, e.z, e.yaw);
      b(0, 0, 0, 1.5, .83, 1.2, hot);
      b(0, .4, .85, .58, .6, 1.3, ink);
      b(0, .4, 1.56, .42, .4, .14, gold);
    }
  }
  const r = game.rescue;
  const boss = game.boss;
  if (r.freed && boss.age && boss.age < 110 && boss.hp > 0) {
    const side = Math.sign(r.x);
    const x = side * (6 + Math.max(0, boss.age - 70) * .24);
    const z = boss.z - 9;
    v.model(x, 2.3, z, Math.atan2(boss.x - x, boss.z - z));
    soldier(v, { weapon: 'H', fire: boss.age > 20 && boss.age <= 45 ? 4 : 0 }, tick);
    b(0, 0, 0, 1.7, .21, 1.45, gold);
    b(0, -.21, 0, 1.27, .2, 1.24, teal);
    v.reset();
    if (boss.age >= 21 && boss.age <= 45) {
      for (let i = 0; i < 6; i++) {
        const t = Math.max(0, (boss.age - 21 - i) / 24);
        b(x + t * (boss.x - x), 3.5 + t * (boss.y - 1.85), z + t * 9, .25, .25, .53, i ? gold : cream);
      }
    }
  }
  if (!r.freed && Math.abs(r.z - p.z) < 32) {
    v.model(r.x, 0, r.z, Math.PI);
    soldier(v, { weapon: 'pistol' }, tick);
    for (const s of [-1,1]) {
      b(.84 * s, 1, -.67, .1, 2, .11, gold);
      b(.84 * s, 1, .67, .1, 2, .11, gold);
    }
    b(0, .1, 0, 1.8, .2, 1.8, gold);
  }
  if (p.hp) {
    shadow(p.x, p.z, p.ride ? 3 : 1.12);
    v.model(p.x, p.y, p.z, p.yaw);
    if (p.ride) tank(v, p);
    else soldier(v, p, tick);
  }
  v.reset();
  for (const s of game.shots) {
    if (s.type === 'enemy') continue;
    const size = s.type === 'C' ? .24 : s.type === 'shell' ? .32 : .11;
    b(s.x, s.y, s.z, size, size, .45, s.type === 'C' ? hot : '#ffed61');
  }
  for (const f of game.effects) {
    const size = f.r * Math.min(1, f.life / 7);
    b(f.x, f.y, f.z, size, size, size, f.smoke ? cream : f.life > 12 ? gold : hot);
  }
}
