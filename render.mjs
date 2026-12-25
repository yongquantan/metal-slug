import { W, H, floor } from './game.mjs';
import { box, label, line, poly, ink, cream, gold } from './pixels.mjs';
import { scenery, platform } from './scenery.mjs';
import { hero, tank, enemy, shot, incoming, effect, rocket } from './actors.mjs';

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
  if (p.ride) {
    label(c, 'ARMOR', 16, 30, '#d4ff63');
    for (let i = 0; i < 6; i++) box(c, 50 + i * 4, 30, 3, 7, i < p.ride.armor ? '#b8ed59' : '#41485a');
  } else {
    label(c, p.heavy ? 'HEAVY MG' : 'SIDEARM', 16, 30, cream);
    line(c, 69, 32, 73, 36, '#69f5ef');
    line(c, 69, 36, 73, 32, '#69f5ef');
    box(c, 68, 33, 1, 3, '#69f5ef');
    box(c, 74, 33, 1, 3, '#69f5ef');
  }
  c.save();
  c.translate(89, 33);
  c.rotate(-.65);
  rocket(c);
  c.restore();
  label(c, String(p.missiles).padStart(2, '0'), 103, 30, cream);
  if (game.notice) {
    panel(c, 9, 46, 116, 17);
    label(c, game.notice.text, 67, 51, gold, 1, true);
  }

  const width = game.stage.name.length * 6 + 35;
  const x = W / 2 - Math.floor(width / 2);
  panel(c, x, 9, width, 19);
  box(c, x, 9, 21, 19, '#ff622b');
  label(c, '0' + (game.index + 1), x + 5, 15);
  label(c, game.stage.name, x + 28, 15);
  box(c, x, 30, width - 4, 2, '#192641');
  box(c, x, 30, Math.floor((width - 4) * p.x / game.stage.length), 2, gold);

  panel(c, W - 96, 9, 87, 34);
  label(c, 'SCORE', W - 88, 14, gold);
  label(c, String(game.score).padStart(6, '0'), W - 88, 24, cream, 2);
  if (game.lock) {
    panel(c, 190, 36, 100, 16);
    label(c, 'SURVIVE : ' + Math.ceil(game.lock / 60), 240, 40, gold, 1, true);
    for (const x of [5, W - 10]) {
      for (let y = 60; y < floor; y += 12) box(c, x, y, 4, 6, '#ff6633bb');
    }
  }
  if (game.boss.age && game.boss.hp > 0) {
    label(c, game.stage.boss, W / 2 + 1, 39, ink, 1, true);
    label(c, game.stage.boss, W / 2, 38, cream, 1, true);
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
  label(c, 'Enter : ' + action, 240, 145, ink, 1, true);
}

export function renderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  c.imageSmoothingEnabled = false;
  const flash = document.createElement('canvas');
  flash.width = 96;
  flash.height = 84;
  const tint = flash.getContext('2d');
  tint.translate(32, 80);
  let scene, index;
  return game => {
    if (index !== game.index) {
      index = game.index;
      scene = scenery(index);
    }
    const { p, tick } = game;
    const camera = Math.floor(game.camera);
    c.save();
    if (game.shake > 1) {
      box(c, 0, 0, W, H, ink);
      const shake = () => Math.round((Math.random() - .5) * game.shake);
      c.translate(shake(), shake());
    }
    scene(c, camera, tick);
    c.translate(-camera, 0);
    for (const [x,y,w] of game.stage.platforms) {
      if (x < camera + W && x + w > camera) platform(c, x, y, w);
    }
    for (const item of game.items) {
      if (Math.abs(item.x - camera - W / 2) > W / 2 + 14) continue;
      const x = item.x, y = 180 + Math.round(2 * Math.sin(tick * .09));
      box(c, x - 10, y, 20, 19, ink);
      box(c, x - 9, y + 1, 18, 17, item.type === 'aid' ? '#4bffbf' : '#ffbf36');
      box(c, x - 8, y + 2, 16, 15, '#223050');
      if (item.type === 'heavy') {
        banner(c, x, y - 21, 'HEAVY MG', gold);
        label(c, 'H', x, y + 3, gold, 2, true);
      } else if (item.type === 'aid') {
        box(c, x - 2, y + 4, 4, 11, '#4bffbf');
        box(c, x - 6, y + 8, 12, 4, '#4bffbf');
      } else {
        c.save();
        c.translate(x, y + 9);
        c.rotate(-.8);
        rocket(c);
        c.restore();
      }
    }
    for (const t of game.tanks) {
      if (t === p.ride || !t.armor || Math.abs(t.x - camera - W / 2) > W / 2 + 50) continue;
      c.save();
      c.translate(t.x, floor);
      tank(c, {}, tick);
      if (!p.ride || t.armor > p.ride.armor) {
        const text = t === game.nearby ? (p.ride ? 'E SWAP' : 'E RIDE') : 'TANK';
        banner(c, 0, -67, text, '#dbff61');
      }
      c.restore();
    }
    for (const e of game.enemies) {
      if (!game.vulnerable(e) || e.x < camera - 60 || e.x > camera + W + 60) continue;
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y));
      if (p.x < e.x) c.scale(-1, 1);
      enemy(c, e, tick, index);
      c.restore();
    }
    for (const f of game.effects) effect(c, f);
    if (p.hp) {
      c.save();
      c.translate(Math.round(p.x), Math.round(p.y));
      c.scale(p.dir, 1);
      const player = p.ride ? tank : hero;
      if (p.immune && tick % 8 < 4) {
        tint.clearRect(-32, -80, flash.width, flash.height);
        tint.save();
        player(tint, p, tick);
        tint.restore();
        tint.globalCompositeOperation = 'source-atop';
        box(tint, -32, -80, flash.width, flash.height, '#c6ffff88');
        tint.globalCompositeOperation = 'source-over';
        c.drawImage(flash, -32, -80);
      } else player(c, p, tick);
      c.restore();
    }
    if (game.mode === 'ready') banner(c, p.x, p.y - 56 + Math.round(Math.sin(tick * .1) * 2), 'P1', gold);
    for (const s of game.shots) {
      if (s.type === 'enemy') continue;
      c.save();
      c.translate(Math.round(s.x), Math.round(s.y));
      shot(c, s);
      c.restore();
    }
    for (const s of game.shots) {
      if (s.type === 'enemy') incoming(c, s.x, s.y);
    }
    c.restore();
    hud(c, game);
    if (!game.delay && !['playing', 'ready'].includes(game.mode)) overlay(c, game);
  };
}
