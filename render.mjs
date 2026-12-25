import { W, H, weapons } from './game.mjs';
import { box, label, poly, disc, ink, cream, gold } from './pixels.mjs';
import { scenery, level } from './scenery.mjs';
import { actors } from './actors.mjs';
import { Camera } from './camera.mjs';

function panel(c, x, y, w, h) {
  poly(c, '#07172ce8', x, y, x + w, y, x + w, y + h - 4, x + w - 4, y + h, x, y + h);
}

function hud(c, game) {
  const p = game.p;
  panel(c, 9, 9, 116, 34);
  box(c, 9, 9, 2, 34, '#ff6a2b');
  label(c, 'P1', 16, 15, gold);
  for (let i = 0; i < 6; i++) {
    const x = 32 + i * 14;
    const on = p.hp > i;
    poly(c, on ? '#ff5234' : '#434658', x + 3,14, x + 15,14, x + 12,23, x,23);
    box(c, x + 3, 14, 12, 2, on ? '#ff9761' : '#5b6076');
  }

  const name = p.ride ? 'VULCAN' : weapons[p.weapon].name;
  label(c, name, 16, 30, cream);
  label(c, p.ride || p.weapon === 'pistol' ? 'INF' : '' + p.ammo, 70, 30, '#68f4e4');
  label(c, (p.ride ? 'S' + p.ride.shells : 'G' + p.grenades), 99, 30, gold);
  if (p.ride) {
    for (let i = 0; i < 8; i++) box(c, 10 + i * 14, 44, 12, 4, i < p.ride.armor ? '#b8ed59' : '#41485a');
  }
  if (game.notice) {
    const width = game.notice.text.length * 6 + 12;
    panel(c, 9, 51, width, 17);
    label(c, game.notice.text, 15, 56, gold);
  }
  const width = game.stage.name.length * 6 + 35;
  const x = W / 2 - Math.floor(width / 2);
  panel(c, x, 9, width, 19);
  box(c, x, 9, 21, 19, '#ff622b');
  label(c, '0' + (game.index + 1), x + 5, 15);
  label(c, game.stage.name, x + 28, 15);
  box(c, x, 30, width - 4, 2, '#192641');
  box(c, x, 30, Math.floor((width - 4) * p.z / game.stage.length), 2, gold);

  panel(c, W - 96, 9, 87, 34);
  label(c, 'SCORE', W - 88, 14, gold);
  label(c, String(game.score).padStart(6, '0'), W - 88, 24, cream, 2);
  if (game.rescue.freed) {
    panel(c, W - 96, 46, 87, 14);
    label(c, game.boss.turret ? 'GUNNER READY' : 'TURRET DOWN', W - 88, 50, '#6bfcd4');
  }
  if (game.lock) {
    panel(c, 190, 36, 100, 16);
    label(c, 'SURVIVE : ' + Math.ceil(game.lock / 60), 240, 40, gold, 1, true);
    for (const x of [5, W - 10]) {
      for (let y = 60; y < H; y += 12) box(c, x, y, 4, 6, '#ff6633bb');
    }
  }
  if (game.boss.age && game.boss.hp > 0) {
    panel(c, 176, 34, 128, 19);
    label(c, game.stage.boss, 180, 38, cream);
    label(c, game.boss.turret ? 'TURRET ON' : 'DISABLED', 245, 38, gold);
    box(c, 176, 47, 128, 6, ink);
    box(c, 177, 48, 126 * game.boss.hp / game.boss.max, 4, '#f43343');
  }
}

function banner(c, x, y, text, color) {
  const w = text.length * 6 + 8;
  box(c, x - w / 2, y, w, 13, ink);
  label(c, text, x, y + 3, color, 1, true);
  poly(c, ink, x - 4, y + 13, x + 5, y + 13, x, y + 18);
}

function overlay(c, game) {
  const [title, action] = {
    paused: ['Paused', 'Resume'],
    lost: ['Signal lost', 'Retry stage'],
    clear: ['Stage clear', 'Next stage'],
    won: ['Mission complete', 'Play again'],
  }[game.mode];
  box(c, 0, 0, W, H, '#080f24a6');
  panel(c, 121, 76, 238, 96);
  box(c, 121, 76, 238, 2, '#ff622b');
  label(c, '0' + (game.index + 1) + ' / ' + game.stage.name, 240, 89, gold, 1, true);
  label(c, title, 240, 108, cream, 2, true);
  box(c, 167, 138, 146, 21, '#ff692c');
  label(c, 'Tap / Enter : ' + action, 240, 145, ink, 1, true);
}


function markers(c, v, game) {
  const { p, tick } = game;
  for (const t of game.tanks) {
    if (!t.armor || t === p.ride || t.z - p.z > 21 || t.z < p.z - 3) continue;
    const a = v.project(t.x, 2.4, t.z);
    banner(c, a.x, a.y - 18, t === game.nearby ? 'E BOARD' : 'TANK', '#b4ff60');
  }
  const r = game.rescue;
  if (!r.freed && r.z > p.z - 3 && r.z < p.z + 24) {
    const a = v.project(r.x, 2.2, r.z);
    banner(c, Math.max(50, Math.min(W - 50, a.x)), a.y - 23, 'SAVE GUNNER', gold);
  }
  for (const crate of game.cover) {
    if (!crate.drop || crate.z < p.z - 2 || crate.z > p.z + 20) continue;
    const a = v.project(crate.x, .82, crate.z - .9);
    label(c, 'H', a.x, a.y - 7, gold, 2, true);
    if (game.mode === 'ready') banner(c, a.x, a.y - 46, 'FIRE TO BREAK', gold);
  }
  for (const item of game.items) {
    if (item.z < p.z - 2 || item.z > p.z + 24) continue;
    const a = v.project(item.x, .84 + Math.sin(tick * .08) * .12, item.z - .5);
    const size = Math.max(1, Math.floor(a.scale / 10));
    label(c, item.type === 'aid' ? '+' : item.type, a.x, a.y - 3 * size, cream, size, true);
  }
  for (const h of game.hazards) {
    for (let i = 0; i < 40; i++) {
      const z = h.z + Math.cos(i * Math.PI / 20) * 2.25;
      if (z <= v.z + 1) continue;
      const a = v.project(h.x + Math.sin(i * Math.PI / 20) * 2.25, .08, z);
      box(c, a.x - 2, a.y, 5, 3, h.life % 18 < 9 ? '#ff1245' : gold);
    }
  }
  const target = game.target;
  if (target?.hp > 0 && target.z >= p.z - 2 && target.type !== 'crate') {
    const a = v.project(target.x, target.y, target.z);
    const r = Math.round(target.r * a.scale + 3);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const x = a.x + s * r, y = a.y + t * r;
      box(c, x, y, -s * 4, t, cream);
      box(c, x, y, s, -t * 4, cream);
    }
  }
  for (const s of game.shots) {
    if (s.type !== 'enemy' || s.z <= v.z + .1 || s.z > p.z + 30) continue;
    const a = v.project(s.x, s.y, s.z);
    const radius = Math.min(8, Math.ceil(a.scale * .11) + 2);
    disc(c, a.x, a.y, radius, ink);
    disc(c, a.x, a.y, radius - 1, '#ff0781');
    disc(c, a.x, a.y, Math.ceil(radius / 3), cream);
  }
}

export function renderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  c.imageSmoothingEnabled = false;
  const v = new Camera();
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const pixels = layer.getContext('2d');
  let index, sky;
  return game => {
    if (index !== game.index) {
      index = game.index;
      sky = scenery(index);
    }
    v.follow(game);
    sky(c, v);
    v.ground(index, game.tick);
    level(v, game);
    actors(v, game);
    pixels.putImageData(v.buffer, 0, 0);
    c.drawImage(layer, 0, 0);
    markers(c, v, game);
    hud(c, game);
    if (!game.delay && !['playing', 'ready'].includes(game.mode)) overlay(c, game);
  };
}
