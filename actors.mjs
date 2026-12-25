import { weapons, muzzleOffset } from './game.mjs';

function pilot(v, game) {
  const { p, tick } = game;
  const angle = Math.abs(p.yaw);
  const firing = p.fire > weapons[p.ride ? 'tank' : p.weapon].rate - 3;
  if (p.ride) {
    if (firing || p.reload > 26) {
      const { x, y, z } = v.muzzle;
      const size = p.reload > 26 ? 1.38 : .42;
      v.plane(x, y, -z, () => v.sprite('fx', 4, size, size, 0, size / 2));
    }
    const since = tick - p.landed;
    if (since < 29 || p.walk && p.grounded) v.plane(p.x, 0, p.z, c => {
      c.globalAlpha = since < 29 ? .83 * (1 - since / 29) : .31;
      for (const side of [-1, 1]) v.sprite('fx', 1, 1.65, 1.08, side * 1.4, .28);
    });
    return;
  }
  v.shadow(p.x, p.z, 1, .74);
  v.plane(p.x, p.y, p.z, c => {
    const clock = tick * .29;
    if (p.yaw < 0) c.scale(-1, 1);
    const gait = p.walk ? [0, 1, 2, 1][Math.floor(tick / 5) % 4] : 1;
    const frame = angle < .32 ? gait : angle < 1.15 ? 3 : angle < 2.02 ? 4 : 5;
    const width = [.83,.85,.86,1.27,1.68,.86][frame];
    const bob = p.walk ? Math.sin(clock * 2) * .039 : .013 * Math.sin(tick * .08);
    c.rotate(p.walk ? .02 * Math.sin(clock) : 0);
    if (!p.walk && p.grounded && frame >= 3) {
      v.sprite('standing', frame - 3, [.94, 1.05, .78][frame - 3], 1.86 + bob);
    } else v.sprite('pilot', frame, width, 1.86 + bob);
    if (firing) v.sprite('fx', 4, .59, .59, Math.abs(muzzleOffset(p.yaw)), 1.2);
  });
}

function enemy(v, g, e) {
  const boss = e === g.boss;
  v.shadow(e.x, e.z, e.r * 2, e.r * 1.5, e.altitude > 2 ? .2 : .53);
  v.plane(e.x, e.altitude > 2 ? e.y : 0, e.z, c => {
    if (boss) {
      const y = e.altitude > 2 ? 1.98 : 0;
      v.sprite('bosses', g.index, 6.2, 4.1, 0, y);
      if (e.turret) v.sprite('units', 5, 1.7, .92, 0, y - 3.54);
    } else if (e.type === 'drone') {
      c.rotate(Math.sin(g.tick * .05) * .085);
      v.sprite('units', 5, 1.99, 1.21, 0, .6);
    } else if (e.type === 'sentry') {
      v.sprite('units', 4, .85, 1.83 + Math.sin(e.age * .23) * .045);
    } else v.sprite('units', 3, 2.63, 2.23);
    if (e.flash) v.sprite('fx', 5, 1.3, 1.3, 0, e.altitude > 2 ? .6 : -.4);
  });
}

export function actors(v, game) {
  const { p, tick, rescue, boss } = game;
  for (const e of game.enemies) {
    if (e.z < v.z + .35 || e.z > p.z + 44 || !game.vulnerable(e)) continue;
    enemy(v, game, e);
  }
  if (!rescue.freed && rescue.z > p.z - 2) {
    v.plane(rescue.x, 0, rescue.z, () => v.sprite('pilot', 5, .85, 1.82));
  } else if (rescue.freed && boss.age && boss.age < 100 && boss.hp > 0) {
    const x = Math.sign(rescue.x) * 6, z = boss.z - 8;
    v.plane(x, 0, z, () => v.sprite('pilot', 3, 1.24, 1.86));
    if (boss.age >= 20 && boss.age <= 45) {
      const t = (boss.age - 20) / 25;
      v.line(v.project(x, 1.35, z), v.project(x + t * (boss.x - x), 1.35 + t * (boss.y + .45), z + t * 8), '#ffcb68', 3);
    }
  }
  if (p.hp) pilot(v, game);
  for (const f of game.effects) {
    if (f.z < v.z + 1 || f.smoke && f.z < p.z - .5) continue;
    v.plane(f.x, f.y, f.z, c => {
      const size = f.smoke ? .44 : f.r * 4;
      c.globalAlpha *= Math.min(1, f.life / 13);
      v.sprite('fx', f.smoke ? 2 : f.life > 12 ? 3 : 0, size, size, 0, size / 2);
    });
  }
  for (const s of game.shots) {
    if (s.z < v.z + .4 || s.type === 'enemy') continue;
    if ((s.type === 'shell' || s.type === 'tank') && s.life > 166) continue;
    const at = v.project(s.x, s.y, s.z);
    const tail = v.project(s.x - s.vx, s.y - s.vy, s.z - s.vz);
    v.line(at, tail, '#ffda71', Math.max(2, .035 * at.scale));
    if (s.type === 'C' || s.type === 'shell') {
      v.plane(s.x, s.y, s.z, () => v.sprite('fx', 4, .53, .53, 0, .27));
    }
  }
}
