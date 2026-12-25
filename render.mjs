import { W, H, weapons } from './game.mjs';
import { level } from './scenery.mjs';
import { actors } from './actors.mjs';
import { Camera, loadArt } from './camera.mjs';

const white = '#fffaf1', gold = '#ffcd75';
const compact = matchMedia('(pointer: coarse), (max-width: 800px), (max-height: 490px)');
function text(c, value, x, y, size = 18, color = white, align = 'left') {
  c.font = 'bold ' + size + 'px Arial, sans-serif';
  c.textAlign = align;
  c.fillStyle = color;
  c.shadowColor = '#000c';
  c.shadowBlur = 5;
  c.fillText(value, x, y);
  c.shadowBlur = 0;
}

function tag(c, a, value, color = gold) {
  const size = compact.matches ? 29 : 16;
  c.font = 'bold ' + size + 'px Arial';
  const w = c.measureText(value).width + 18;
  const edge = compact.matches ? 161 : 0;
  const x = Math.min(W - w / 2 - edge, Math.max(a.x, w / 2 + edge));
  c.fillStyle = '#171a19cf';
  c.fillRect(x - w / 2, a.y - size - 15, w, size + 10);
  text(c, value, x, a.y - 12, size, color, 'center');
}

function label(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function phoneHud(g, warning) {
  const { p, boss } = g;
  const hud = document.querySelector('#instruments');
  const mission = boss.age && boss.hp > 0 ?
    g.stage.boss + ' ' + Math.ceil(100 * boss.hp / boss.max) + '%' :
    g.lock ? 'Hold ' + Math.ceil(g.lock / 60) + 's' : g.stage.name;
  const status = p.ride ? 'Armor ' + p.ride.armor : 'HP ' + p.hp;
  label(hud.firstElementChild, mission + '\n' + status + ' · ' + g.score);
  label(hud.lastElementChild, p.ride ? 'Vulcan ∞\nShells ' + p.ride.shells :
    weapons[p.weapon].name + ' ' + (p.ammo || '∞') + '\nGrenades ' + p.grenades);
  label(document.querySelector('#notice'), warning || g.notice?.text ||
    (boss.age && !boss.turret ? 'ARTILLERY DOWN' : ''));
}

function hud(c, g) {
  const { p, boss } = g;
  const fade = c.createLinearGradient(0, 0, 0, 102);
  fade.addColorStop(0, '#0b1418a6');
  fade.addColorStop(1, '#0b141800');
  c.fillStyle = fade;
  c.fillRect(0, 0, W, 102);
  text(c, '0' + (g.index + 1) + '   /   ' + g.stage.name.toUpperCase(), 30, 37, 18);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i < p.hp ? '#f4f0e5' : '#19202499';
    c.fillRect(30 + i * 28, 50, 25, 6);
  }
  if (p.ride) for (let i = 0; i < 8; i++) {
    c.fillStyle = i < p.ride.armor ? gold : '#19202499';
    c.fillRect(30 + i * 21, 60, 18, 5);
  }
  const gun = p.ride ? 'VULCAN' : weapons[p.weapon].name.toUpperCase();
  text(c, gun + '   ' + (p.ride || !p.ammo ? '∞' : p.ammo), W - 29, 39, 24, white, 'right');
  text(c, p.ride ? p.ride.shells + '  SHELLS' : p.grenades + '  GRENADES', W - 30, 63, 15, gold, 'right');
  text(c, String(g.score).padStart(6, '0'), 30, 82, 16);
  if (g.lock) text(c, 'HOLD POSITION   /   ' + Math.ceil(g.lock / 60), W / 2, 41, 20, gold, 'center');
  if (boss.age && boss.hp > 0) {
    text(c, (g.stage.boss + (boss.turret ? '   /   ARTILLERY' : '   /   ARTILLERY DOWN')).toUpperCase(), W / 2, 38, 19, white, 'center');
    c.fillStyle = '#231c1b88';
    c.fillRect(W / 2 - 140, 50, 280, 6);
    c.fillStyle = '#f07d42';
    c.fillRect(W / 2 - 140, 50, 280 * boss.hp / boss.max, 6);
  }
  if (g.notice) tag(c, { x: W / 2, y: H - 20 }, g.notice.text);
  if (p.immune > 45) {
    c.strokeStyle = '#b62e1f66';
    c.lineWidth = 14;
    c.strokeRect(0, 0, W, H);
  }
}

function overlays(c, g) {
  const [title, action] = {
    paused: ['Paused', 'Resume'],
    lost: ['Signal lost', 'Retry mission'],
    clear: ['Mission complete', 'Next mission'],
    won: ['Campaign complete', 'Play again'],
  }[g.mode];
  c.fillStyle = '#0c1319a8';
  c.fillRect(0, 0, W, H);
  text(c, g.stage.name.toUpperCase(), W / 2, 225, 18, gold, 'center');
  text(c, title, W / 2, 293, 54, white, 'center');
  text(c, action + '   /   Tap or Enter', W / 2, 358, 21, gold, 'center');
}

function markers(v, g) {
  const { c } = v, { p, rescue } = g;
  for (const item of g.items) {
    if (item.z < p.z - .5 || item.z > p.z + 18 || p.ride && item.type !== 'aid') continue;
    const aid = item.type === 'aid';
    const name = aid ? '+' : item.type === 'C' ? 'C  /  CHASER' : 'H';
    const close = item.z - p.z < 7 && Math.abs(item.x - p.x) < 3;
    const value = !aid && close ? (p.weapon === item.type ? 'REFILL  ' : p.ammo ? 'SWAP TO  ' : '') +
      (item.type === 'H' ? 'HEAVY MG' : 'ENEMY CHASER') : name;
    tag(c, v.project(item.x, .8, item.z), value, aid ? '#a1fabc' : gold);
  }
  for (const t of g.tanks) {
    if (!t.armor || t === p.ride || t.z < p.z - 2 || t.z > p.z + 17) continue;
    tag(c, v.project(t.x, 2.69, t.z), g.nearby === t ? 'BOARD TANK' : 'TANK');
  }
  if (!rescue.freed && rescue.z > p.z - 1 && rescue.z < p.z + 21) {
    const a = v.project(rescue.x, 2, rescue.z);
    a.x = Math.max(85, Math.min(W - 85, a.x));
    tag(c, a, 'SAVE GUNNER');
  }
  const target = g.target;
  if (target?.hp > 0 && target.z >= p.z - 1) {
    const a = v.project(target.x, target.y, target.z);
    const r = Math.min(80, target.r * a.scale + 6);
    c.lineWidth = 2;
    c.strokeStyle = '#fff5cfdf';
    for (const s of [-1,1]) for (const t of [-1,1]) {
      c.beginPath();
      c.moveTo(a.x + s * (r - 8), a.y + t * r);
      c.lineTo(a.x + s * r, a.y + t * r);
      c.lineTo(a.x + s * r, a.y + t * (r - 8));
      c.stroke();
    }
  }
  for (const s of g.shots) {
    if (s.type !== 'enemy' || s.z < v.z + .2) continue;
    const a = v.project(s.x, s.y, s.z);
    const tail = v.project(s.x - s.vx * 9, s.y - s.vy * 9, s.z - s.vz * 9);
    const r = Math.max(4, a.scale * .085);
    v.line(a, tail, '#fa4119ab', r);
    c.beginPath();
    c.arc(a.x, a.y, r, 0, Math.PI * 2);
    c.fillStyle = '#fff0ae';
    c.fill();
    c.strokeStyle = '#df3412';
    c.lineWidth = r * .5;
    c.stroke();
  }
}

export async function renderer(canvas) {
  await loadArt();
  const c = canvas.getContext('2d');
  const v = new Camera(c);
  return game => {
    c.clearRect(0, 0, W, H);
    v.follow(game);
    level(v, game);
    for (const h of game.hazards) v.strike(h, game.p);
    for (const s of game.shots) if (s.type === 'enemy') v.shadow(s.x, s.z, .23, .23);
    actors(v, game);
    v.flush();
    markers(v, game);
    const warning = game.hazards.find(h => h.dodge || h.lane !== undefined);
    let cue;
    if (warning) {
      const offset = warning.lane - game.p.x;
      const safe = Math.abs(offset) <= 1.65;
      cue = warning.dodge ? 'DODGE  ' + warning.dodge :
        safe ? 'SAFE LANE  /  ARMOR EXPOSED' : 'SAFE LANE  ' + (offset < 0 ? 'LEFT' : 'RIGHT');
      if (!compact.matches) tag(c, { x: W / 2, y: 119 }, cue, safe ? '#88ffbd' : '#ffae70');
    }
    if (compact.matches) phoneHud(game, cue);
    else hud(c, game);
    if (!game.delay && !['playing', 'ready'].includes(game.mode)) overlays(c, game);
  };
}
