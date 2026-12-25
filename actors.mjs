import { weapons, muzzleOffset } from './game.mjs';

function pilot(v, game) {
  const { p, tick } = game;
  const angle = Math.abs(p.yaw);
  const firing = p.fire > weapons[p.ride ? 'tank' : p.weapon].rate - 3;
  if (p.ride) {
    if (firing || p.reload > 26) {
      const { x, y, z } = v.muzzle;
      const size = p.reload > 26 ? 1.38 : .42;
      v.sprite('fx', 4, x, y, -z, size, size);
    }
    const since = tick - p.landed;
    if (since < 29 || p.walk && p.grounded) {
      const alpha = since < 29 ? .83 * (1 - since / 29) : .31;
      for (const side of [-1, 1]) v.sprite('fx', 1, p.x + side * 1.4, .26, p.z - 1, 1.65, 1.08, 0, alpha);
    }
    return;
  }
  v.contactAt(p.x, p.z, 2, 1.48);
  const clock = tick * .29;
  const gait = p.walk ? [0, 1, 2, 1][Math.floor(tick / 5) % 4] : 1;
  const frame = angle < .32 ? gait : angle < 1.15 ? 3 : angle < 2.02 ? 4 : 5;
  const standing = !p.walk && p.grounded && frame >= 3;
  const width = standing ? [.94, 1.05, .78][frame - 3] : [.83,.85,.86,1.27,1.68,.86][frame];
  const h = 1.86 + (p.walk ? Math.sin(clock * 2) * .039 : .013 * Math.sin(tick * .08));
  v.sprite(standing ? 'standing' : 'pilot', standing ? frame - 3 : frame,
    p.x, p.y + h / 2, p.z, p.yaw < 0 ? -width : width, h, p.walk ? .02 * Math.sin(clock) : 0);
  if (firing) v.sprite('fx', 4, p.x + muzzleOffset(p.yaw), p.y + .91, p.z - .01, .59, .59);
}

function enemy(v, g, e) {
  const { x, z } = e;
  const flying = e.altitude > 2;
  v.contactAt(x, z, e.r * 4, e.r * 3);
  if (e === g.boss) {
    const base = flying ? e.y - 1.98 : 0;
    v.sprite('bosses', g.index, x, base + 2.05, z, 6.2, 4.1);
    if (e.turret) v.sprite('units', 5, x, base + 4, z - .01, 1.7, .92);
  } else if (e.type === 'drone') {
    v.sprite('units', 5, x, e.y, z, 1.99, 1.21, Math.sin(g.tick * .05) * .085);
  } else if (e.type === 'sentry') {
    const h = 1.83 + Math.sin(e.age * .23) * .045;
    v.sprite('units', 4, x, h / 2, z, .85, h);
  } else v.sprite('units', 3, x, 1.115, z, 2.63, 2.23);
  if (e.flash) v.sprite('fx', 5, x, flying ? e.y : 1.05, z - .02, 1.3, 1.3);
}

export function actors(v, game) {
  const { p, rescue, boss } = game;
  for (const e of game.enemies) {
    if (e.z < v.z + .35 || e.z > p.z + 44 || !game.vulnerable(e)) continue;
    enemy(v, game, e);
  }
  if (!rescue.freed && rescue.z > p.z - 2) {
    v.sprite('pilot', 5, rescue.x, .91, rescue.z, .85, 1.82);
  } else if (rescue.freed && boss.age && boss.age < 100 && boss.hp > 0) {
    const x = Math.sign(rescue.x) * 6, z = boss.z - 8;
    v.sprite('pilot', 3, x, .93, z, 1.24, 1.86);
    if (boss.age >= 20 && boss.age <= 45) {
      const t = (boss.age - 20) / 25;
      v.trail({ x, y: 1.35, z }, { x: x + t * (boss.x - x), y: 1.35 + t * (boss.y + .45), z: z + t * 8 }, 0xffcb68, .07);
    }
  }
  if (p.hp) pilot(v, game);
  for (const f of game.effects) {
    if (f.z < v.z + 1 || f.smoke && f.z < p.z - .5) continue;
    const size = f.smoke ? .44 : f.r * 4;
    v.sprite('fx', f.smoke ? 2 : f.life > 12 ? 3 : 0, f.x, f.y, f.z, size, size, 0, Math.min(1, f.life / 13));
  }
  for (const s of game.shots) {
    if (s.z < v.z + .4) continue;
    if ((s.type === 'shell' || s.type === 'tank') && s.life > 166) continue;
    const hostile = s.type === 'enemy';
    const length = hostile ? 9 : 1;
    const tail = { x: s.x - s.vx * length, y: s.y - s.vy * length, z: s.z - s.vz * length };
    const scale = v.project(s.x, s.y, s.z).scale;
    if (hostile) {
      const radius = Math.max(4 / scale, .085);
      v.contactAt(s.x, s.z, .46, .46);
      v.trail(s, tail, 0xfa4119, radius, .67);
      v.enemyRound(s, radius * 2.5);
    } else {
      v.trail(s, tail, 0xffda71, Math.max(2 / scale, .035));
      if (s.type === 'C' || s.type === 'shell') v.sprite('fx', 4, s.x, s.y, s.z, .53, .53);
    }
  }
}
