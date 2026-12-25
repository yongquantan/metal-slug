export const W = 1152, H = 596;
export const stages = [
  { name: 'Breaker Bay', boss: 'Barracuda', length: 136, rescue: [5.7, 36], gates: [64], tanks: [49] },
  { name: 'Ember Works', boss: 'Ironclad', length: 168, rescue: [-5.7, 81], gates: [47, 104], tanks: [35, 119] },
  { name: 'Midnight Spire', boss: 'Leviathan', length: 196, rescue: [5.7, 126], gates: [60, 146], tanks: [43, 137] },
];
export const weapons = {
  pistol: { name: 'Pistol', rate: 14, damage: 2 },
  H: { name: 'Heavy MG', ammo: 200, rate: 4, damage: 2 },
  C: { name: 'Chaser', ammo: 40, rate: 16, damage: 9 },
  tank: { name: 'Vulcan', rate: 4, damage: 3 },
  shell: { damage: 26 }, grenade: { damage: 15 },
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
export const railX = 7.65;
const footLimit = railX - .75;
// Leave room for the rotated tracks when parked and the full turret sweep.
const tankLimit = railX - 2.6;
// Clear the parked tracks, with room for one full step inside boarding range.
const parkedClearance = 2.32;
export function muzzleOffset(yaw) {
  const angle = Math.abs(yaw);
  return (yaw < 0 ? -1 : 1) * (angle < .32 || angle >= 2.02 ? .41 : angle < 1.15 ? .65 : .86);
}
export const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y);
const enemyStats = {
  sentry: [6, .66, .83], drone: [7, .82, 3.3], brute: [20, 1.1, 1.1], boss: [235, 2.35, 3.6],
};

export class Game {
  constructor(sound = () => {}) {
    this.sound = sound;
    this.load(0, 0);
  }

  load(index, score) {
    this.index = index;
    this.stage = stages[index];
    this.entryScore = this.score = score;
    this.mode = 'ready';
    this.tick = this.shake = this.delay = this.lock = 0;
    this.gates = [...this.stage.gates];
    this.notice = this.target = null;
    this.p = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, hp: 6, grenades: 8, weapon: 'pistol', ammo: 0,
      immune: 0, hitDamage: 0, transition: 0, fire: 0, reload: 0, grounded: true, ride: null };
    this.shots = [];
    this.effects = [];
    this.hazards = [];
    this.tanks = this.stage.tanks.map(z => ({ x: 0, z, armor: 8, shells: 12 }));
    this.rescue = { x: this.stage.rescue[0], z: this.stage.rescue[1], freed: false };
    this.items = [];
    this.cover = [];
    this.enemies = [];
    this.items.push({ type: 'H', x: 0, z: 6 });
    this.spawn('sentry', -3, 12);
    this.spawn('sentry', 4, 16);
    this.spawn('drone', 1, 21);
    const end = this.stage.length;
    for (let z = 23, i = 0; z < end - 22; z += 12, i++) {
      const side = i % 2 ? -1 : 1;
      this.crate(side * 3.6, z - 3);
      if (i % 3 === 0) this.crate(side * 5.4, z - 3);
      this.spawn(i % 3 === 2 ? 'brute' : 'sentry', -side * 3, z + 4);
      this.spawn(i % 2 ? 'drone' : 'sentry', side * 4, z + 7);
      if (index && i % 2 === 0) this.spawn('drone', 0, z + 9);
      if (index === 2) this.spawn('brute', -side * 5, z + 10);
    }
    for (const z of [24, 41, ...this.gates.map(gate => gate + 6), end - 18]) {
      this.items.push({ type: 'C', x: 0, z });
    }
    for (const z of [32, end - 30]) this.items.push({ type: 'aid', x: -2.4, z });
    this.items.push({ type: 'H', x: 3, z: end - 18 });
    this.boss = this.spawn('boss', 0, end);
    this.boss.turret = true;
    this.boss.volley = 0;
  }

  crate(x, z, drop) {
    this.cover.push({ x, y: .8, z, hp: drop ? 4 : 8, r: .83, drop, type: 'crate' });
  }

  spawn(type, x, z) {
    const [hp, r, height] = enemyStats[type];
    const boss = type === 'boss';
    const y = boss && this.index === 1 ? 1.6 : height;
    const max = boss ? hp + this.index * 70 : hp;
    const e = { x, y, z, type, r, hp: max, max, home: x, altitude: y, fire: 60 + Math.floor(z % 35),
      flash: 0, age: 0, yaw: Math.PI };
    this.enemies.push(e);
    return e;
  }

  start() {
    if (this.delay) return;
    if (this.mode === 'lost') this.load(this.index, this.entryScore);
    else if (this.mode === 'clear') this.load(this.index + 1, this.score);
    else if (this.mode === 'won') this.load(0, 0);
    this.mode = 'playing';
  }

  pause() {
    if (this.mode === 'paused') this.start();
    else if (this.mode === 'playing' || this.mode === 'ready') this.mode = 'paused';
  }

  get nearby() {
    return this.tanks.find(t => t !== this.p.ride && t.armor && range(t, this.p) < 2.5);
  }

  clearOfTanks(x, z, from) {
    return !this.tanks.some(t => {
      if (t === this.p.ride || !t.armor) return false;
      const distance = range(t, { x, z });
      // If armor fails beside a second tank, the ejected pilot can still move out.
      return distance < parkedClearance && (!from || distance <= range(t, from));
    });
  }

  announce(text, life = 95) {
    this.notice = { text, life };
  }

  burst(at, power = 1) {
    this.shake = Math.max(this.shake, 2 * power);
    this.sound('boom');
    for (let i = 0; i < 10 * power; i++) this.effects.push({
      x: at.x, y: at.y, z: at.z, life: 9 + Math.random() * 14, r: power * (.12 + Math.random() * .3),
      vx: (Math.random() - .5) * .19, vy: Math.random() * .17, vz: (Math.random() - .5) * .19,
    });
  }

  board() {
    const p = this.p;
    if (!p.grounded) return this.announce(p.ride ? 'LAND TO EXIT' : 'LAND TO BOARD', 50);
    const next = this.nearby;
    if (p.ride) Object.assign(p.ride, { x: p.x, z: p.z });
    if (next) {
      p.ride = next;
      p.transition = 40;
      this.announce('CANNON ONLINE');
    } else if (p.ride) {
      const side = p.x < 0 ? 1 : -1;
      const exit = [side, -side].map(s => p.x + s * 2.45).find(x =>
        Math.abs(x) <= footLimit && this.clearOfTanks(x, p.z) &&
        !this.cover.some(c => Math.abs(c.x - x) < 1.3 && Math.abs(c.z - p.z) < 1.3));
      if (exit === undefined) return this.announce('MOVE TO CLEAR GROUND');
      p.x = exit;
      p.ride = null;
      p.transition = 45;
      p.vy = .16;
      p.grounded = false;
      this.announce('DISEMBARKED');
    } else return this.announce('MOVE CLOSER TO A TANK');
    this.sound('load');
  }

  collect(item) {
    const p = this.p;
    if (range(item, p) > 1.32 || p.y > 1.3) return false;
    if (item.type === 'aid') {
      if (p.hp === 6) return false;
      this.announce('HEALTH +' + Math.min(3, 6 - p.hp));
      p.hp = Math.min(6, p.hp + 3);
    } else {
      if (p.ride) return false;
      const same = item.type === p.weapon;
      const { ammo } = weapons[item.type];
      if (same && p.ammo >= ammo * 2) return false;
      const add = same ? Math.min(ammo, ammo * 2 - p.ammo) : ammo;
      p.ammo = (same ? p.ammo : 0) + add;
      p.weapon = item.type;
      this.announce((item.type === 'H' ? 'HEAVY MG' : 'ENEMY CHASER') + ' +' + add);
      p.fire = 0;
    }
    this.sound('load');
    return true;
  }

  move(keys, pressed) {
    const p = this.p;
    if (p.immune) p.immune--;
    if (p.transition) p.transition--;
    if (p.fire) p.fire--;
    if (p.reload) p.reload--;
    if (pressed.has('ride')) this.board();
    const dx = Number(keys.has('right')) - Number(keys.has('left'));
    const dz = Number(keys.has('up')) - Number(keys.has('down'));
    const speed = (p.ride ? .118 : .103) / Math.max(1, Math.hypot(dx, dz));
    const oldX = p.x, oldZ = p.z, airborne = !p.grounded;
    if (pressed.has('jump') && p.grounded) {
      p.vy = p.ride ? .155 : .224;
      this.sound('jump');
    }
    p.vy -= .011;
    p.y = Math.max(0, p.y + p.vy);
    p.grounded = p.y === 0;
    if (p.grounded) p.vy = 0;
    const limit = this.lock ? this.gates[0] : this.stage.length - 4;
    // Landing on a box must not trap the pilot inside its collision volume.
    if (!p.ride && p.vy <= 0 && p.y <= 1.6 && p.y - p.vy >= 1.6 &&
        this.cover.some(c => Math.abs(c.x - p.x) < 1.25 && Math.abs(c.z - p.z) < 1.25)) {
      p.y = 1.6;
      p.vy = 0;
      p.grounded = true;
    }
    const fits = (x, z) => {
      if (!p.ride && !this.clearOfTanks(x, z, p)) return false;
      if (p.y >= 1.6) return true;
      for (const crate of this.cover) {
        if (crate.hp <= 0 || Math.abs(x - crate.x) > 1.25 || Math.abs(z - crate.z) > 1.25) continue;
        if (!p.ride) return false;
        this.damage(crate, 50);
      }
      return true;
    };
    const width = p.ride ? tankLimit : footLimit;
    const x = clamp(p.x + dx * speed, -width, width);
    const z = clamp(p.z + dz * speed, 0, limit);
    if (fits(x, p.z)) p.x = x;
    if (fits(p.x, z)) p.z = z;
    p.walk = p.x !== oldX || p.z !== oldZ;
    if (airborne && p.grounded && p.ride) {
      p.landed = this.tick;
      this.sound('land');
    }
    if (!this.rescue.freed && range(p, this.rescue) < 1.9) {
      this.rescue.freed = true;
      this.score += 2000;
      this.items.push({ type: 'H', x: this.rescue.x * .5, z: this.rescue.z + 2 });
      this.announce('GUNNER SAVED / BOSS SUPPORT', 150);
      this.sound('clear');
    }
    this.items = this.items.filter(item => !this.collect(item));
  }

  vulnerable(e) {
    return e.hp > 0 && (e !== this.boss || e.age > 0);
  }

  closest(from, includeCrates = false) {
    let best = null, bestCost = 28;
    const consider = e => {
      if (!this.vulnerable(e)) return;
      const cost = distance(from, e) + Math.max(0, from.z - e.z) * 1.6;
      if (cost < bestCost) {
        best = e;
        bestCost = cost;
      }
    };
    for (const e of this.enemies) consider(e);
    if (!best && includeCrates) {
      for (const c of this.cover) if (c.drop || Math.abs(c.x - from.x) < 1.2 && c.z > from.z) consider(c);
    }
    return best;
  }

  shoot(origin, target, type, speed, angle = 0) {
    const dx = target.x - origin.x, dy = target.y - origin.y, dz = target.z - origin.z;
    const scale = speed / (Math.hypot(dx, dy, dz) || 1);
    const vx = (dx * Math.cos(angle) + dz * Math.sin(angle)) * scale;
    const vz = (dz * Math.cos(angle) - dx * Math.sin(angle)) * scale;
    this.shots.push({ x: origin.x, y: origin.y, z: origin.z, type, life: 170,
      vx, vy: type === 'C' ? .24 : dy * scale, vz, target });
  }

  fire(keys, pressed) {
    const p = this.p;
    const origin = { x: p.x, y: p.y + (p.ride ? 1.45 : 1.12), z: p.z };
    const type = p.ride ? 'tank' : p.weapon;
    this.target = this.closest(origin, type !== 'C');
    const target = this.target || { x: p.x, y: origin.y, z: p.z + 20 };
    p.yaw = Math.atan2(target.x - p.x, target.z - p.z);
    if ((keys.has('fire') || pressed.has('fire')) && !p.fire) {
      const muzzle = type === 'C' ? { ...origin, x: p.x + muzzleOffset(p.yaw), y: p.y + .91 } : origin;
      this.shoot(muzzle, target, type, type === 'C' ? .32 : .72);
      p.fire = weapons[type].rate;
      this.sound(type === 'C' ? 'rocket' : type === 'pistol' ? 'pistol' : 'gun');
      if (weapons[type].ammo && --p.ammo === 0) {
        p.weapon = 'pistol';
        this.announce('PISTOL / UNLIMITED');
      }
    }
    if ((keys.has('special') || pressed.has('special')) && !p.reload && (p.ride ? p.ride.shells : p.grenades)) {
      if (p.ride) p.ride.shells--;
      else p.grenades--;
      this.shoot(origin, target, p.ride ? 'shell' : 'grenade', .52);
      p.reload = 32;
      this.sound('cannon');
    }
  }

  hurt(damage = 1) {
    const p = this.p;
    if (p.transition || this.mode !== 'playing') return;
    // Overlapping hits cost only the strongest impact, regardless of order.
    const extra = damage - (p.immune ? p.hitDamage : 0);
    if (extra <= 0) return;
    this.sound('hit');
    this.shake = 4;
    // Each Ironclad volley (69 ticks apart) has its own dodge window.
    p.immune = 68;
    p.hitDamage = damage;
    if (p.ride) {
      p.ride.armor = Math.max(0, p.ride.armor - extra);
      if (!p.ride.armor) {
        this.burst(p, 2);
        p.ride = null;
        p.transition = 70;
        p.vy = .2;
      }
    } else if ((p.hp = Math.max(0, p.hp - extra)) === 0) {
      this.burst(p);
      this.mode = 'lost';
      this.delay = 35;
    }
  }

  damage(e, amount) {
    if (!this.vulnerable(e)) return;
    if (e === this.boss && this.index === 1 && e.turret) {
      const barrage = this.hazards.find(h => h.lane !== undefined);
      if (barrage && Math.abs(this.p.x - barrage.lane) > 1.65) amount *= .25;
    }
    e.hp -= amount;
    e.flash = 4;
    if (e.hp > 0) return;
    this.burst(e, e === this.boss ? 3 : 1);
    if (e.type === 'crate') {
      if (e.drop) this.items.push({ x: e.x, z: e.z, type: e.drop });
      return;
    }
    this.score += e === this.boss ? 5000 : e.type === 'brute' ? 500 : 150;
    if (e === this.boss) {
      this.hazards.length = 0;
      this.mode = this.index === stages.length - 1 ? 'won' : 'clear';
      this.delay = 55;
      this.sound('clear');
    }
  }

  attack(e) {
    const p = this.p;
    const boss = e === this.boss;
    const wakeDistance = boss ? 23 : 24;
    if (e.z - p.z > wakeDistance && !(boss && e.age) || e.z < p.z - 4) return;
    e.age++;
    if (e.flash) e.flash--;
    if (e.type === 'drone' || boss) {
      if (e.altitude > 2) e.y = e.altitude + Math.sin(e.age * .044) * .8;
      e.x = e.home + Math.sin(e.age * .022) * (boss ? 3.8 : 1.8);
    } else if (e.type === 'sentry') {
      if (e.z - p.z > 5) e.z -= .029;
      e.x = e.home + Math.sin(e.age * .038) * 1.15;
    }
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    if (boss && this.rescue.freed && e.turret && e.age >= 45) {
      e.turret = false;
      this.burst({ ...e, y: e.y + 1.6 }, 2);
      this.damage(e, 75);
      this.announce('GUNNER / ARTILLERY DOWN', 145);
    }
    if (range(e, p) < e.r + .35 && Math.abs(p.y + .85 - e.y) < e.r + .55) {
      if (p.ride && !boss) this.damage(e, 30);
      else this.hurt();
    }
    if (e.hp <= 0 || --e.fire > 0) return;
    if (boss) e.volley++;
    const spread = boss ? this.index + 1 : e.type === 'brute' ? 1 : 0;
    const target = { x: p.x, y: p.y + .76, z: p.z };
    for (let i = -spread; i <= spread; i++) this.shoot(e, target, 'enemy', boss ? .16 : .115, i * .18);
    if ((boss && e.turret) || e.type === 'brute') {
      if (boss && this.index === 1) {
        const lane = clamp(p.x + (p.x > 0 ? -4 : 4), -5, 5);
        this.hazards.push({ lane, x: p.x, y: .1, z: p.z, life: 66 });
      } else {
        const along = boss && this.index === 2 && e.volley % 2;
        const dodge = boss && this.index === 2 ? (along ? (p.x > 0 ? 'LEFT' : 'RIGHT') :
          (p.z > e.z - 9 ? 'BACK' : 'FORWARD')) : null;
        this.hazards.push({ x: p.x, y: .1, z: p.z, life: 58, dodge });
        if (boss && this.index === 2) {
          for (const s of [-1, 1]) {
            this.hazards.push({ x: p.x + (along ? 0 : 4 * s), y: .1, z: p.z + (along ? 4 * s : 0), life: 58 });
          }
        }
      }
    }
    e.fire = boss ? 77 - this.index * 8 : 140 - this.index * 12;
  }

  advance(s) {
    if (this.mode !== 'playing') return false;
    if (s.type === 'C') {
      if (!s.target.hp || s.target.hp < 0) s.target = this.closest(s) || s.target;
      const gain = .48 / (distance(s, s.target) || 1);
      for (const axis of ['x', 'y', 'z']) {
        s['v' + axis] += ((s.target[axis] - s[axis]) * gain - s['v' + axis]) * .22;
      }
      this.effects.push({ x: s.x, y: s.y, z: s.z, vx: 0, vy: .012, vz: 0, life: 12, r: .16, smoke: true });
    }
    const enemy = s.type === 'enemy';
    const p = this.p;
    if (--s.life <= 0 || Math.abs(s.x) > 16 || Math.abs(s.z - p.z) > 35 || s.y < 0) return false;
    // Substeps include the muzzle so a low drone cannot hide inside the barrel.
    for (let step = 0; step <= 2; step++) {
      if (step) {
        s.x += s.vx / 2;
        s.y += s.vy / 2;
        s.z += s.vz / 2;
      }
      const crate = this.cover.find(c => c.hp > 0 && Math.abs(c.x - s.x) < c.r && Math.abs(c.z - s.z) < c.r && s.y < 1.62);
      if (enemy) {
        if (crate) {
          this.damage(crate, 2);
          return false;
        }
        if (range(s, p) < (p.ride ? 1.15 : .49) && Math.abs(s.y - p.y - .86) < 1) {
          this.hurt();
          return false;
        }
        continue;
      }
      const hit = crate || this.enemies.find(e => this.vulnerable(e) && distance(e, s) < e.r + .16);
      if (!hit) continue;
      const amount = weapons[s.type].damage;
      this.damage(hit, amount);
      if (['shell', 'grenade', 'C'].includes(s.type)) {
        this.burst(s);
        for (const e of this.enemies) if (e !== hit && distance(s, e) < 3.2) this.damage(e, amount);
      }
      return false;
    }
    return true;
  }

  step(keys, pressed) {
    if (this.mode === 'paused') return;
    this.tick++;
    if (this.notice && --this.notice.life === 0) this.notice = null;
    if (this.delay) this.delay--;
    this.shake = Math.max(0, this.shake - .35);
    this.effects = this.effects.filter(f => {
      f.x += f.vx;
      f.y += f.vy;
      f.z += f.vz;
      return --f.life > 0;
    });
    if (this.mode === 'ready' && (keys.size || pressed.size)) this.start();
    if (this.mode !== 'playing') return;
    this.move(keys, pressed);
    if (!this.lock && this.p.z >= this.gates[0]) {
      this.lock = 480;
      this.sound('alert');
    }
    if (this.lock) {
      if (this.lock % 120 === 0) {
        this.spawn('sentry', -4, this.gates[0] + 11);
        this.spawn('drone', 3, this.gates[0] + 15);
      }
      if (--this.lock === 0) this.gates.shift();
    }
    this.fire(keys, pressed);
    for (const e of this.enemies) if (this.mode === 'playing' && e.hp > 0) this.attack(e);
    this.shots = this.shots.filter(s => this.advance(s));
    this.enemies = this.enemies.filter(e => e.hp > 0);
    this.cover = this.cover.filter(c => c.hp > 0);
    this.hazards = this.hazards.filter(h => {
      if (--h.life) return true;
      if (h.lane !== undefined) {
        for (let x = -6; x <= 6; x += 2) {
          if (Math.abs(x - h.lane) > 1.65) this.burst({ ...h, x, z: this.p.z });
        }
        if (Math.abs(this.p.x - h.lane) > 1.65) this.hurt(3);
        return false;
      }
      this.burst(h, 2);
      if (range(h, this.p) < 2.25 && this.p.y < 1.3) this.hurt();
      return false;
    });
  }
}
