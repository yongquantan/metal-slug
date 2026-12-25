export const W = 480, H = 248, floor = 207;
export const stages = [
  {
    name: 'Breaker Bay', boss: 'Barracuda', length: 2510,
    platforms: [[294, 156, 86], [569, 160, 92], [740, 124, 84], [1150, 154, 135], [1640, 158, 93], [1790, 129, 100]],
    enemies: {
      sentry: [363, 525, 830, 970, 1270, 1480, 1880, 2020],
      drone: [314, 746, 1090, 1440, 1690, 1950],
      brute: [692, 1370, 1800],
    },
    tanks: [1040], aid: [805, 1980], rockets: [440, 1220, 1860, 2140], ambushes: [1120],
  },
  {
    name: 'Ember Works', boss: 'Ironclad', length: 2870,
    platforms: [[245, 158, 104], [430, 125, 94], [800, 155, 120], [1040, 137, 135], [1420, 158, 109], [1840, 156, 127], [2030, 115, 107], [2450, 155, 76]],
    enemies: {
      sentry: [343, 490, 580, 855, 990, 1330, 1560, 1740, 1920, 2020, 2400],
      drone: [262, 630, 880, 1200, 1290, 1520, 1810, 2210, 2290],
      brute: [730, 1400, 1670, 2080, 2370],
    },
    tanks: [605, 1890], aid: [840, 1610, 2420], rockets: [370, 910, 1480, 2120, 2500], ambushes: [650, 1930],
  },
  {
    name: 'Midnight Spire', boss: 'Leviathan', length: 3210,
    platforms: [[280, 156, 96], [552, 150, 134], [720, 111, 98], [1010, 155, 84], [1200, 135, 119], [1600, 152, 110], [1790, 118, 112], [2100, 150, 126], [2520, 155, 188], [2850, 152, 86]],
    enemies: {
      sentry: [306, 470, 675, 810, 910, 1130, 1380, 1700, 1910, 2100, 2280, 2430, 2610, 2730],
      drone: [369, 548, 840, 1080, 1270, 1320, 1560, 1750, 1890, 2080, 2260, 2490, 2550, 2700],
      brute: [593, 990, 1190, 1490, 1820, 2160, 2420, 2680],
    },
    tanks: [390, 1580, 2770], aid: [728, 1410, 2340, 2800], rockets: [230, 680, 1010, 1550, 1950, 2360, 2750], ambushes: [760, 1850],
  },
];

const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aim = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const kinds = {
  sentry: [4, 10, 14], drone: [3, 14, 10], brute: [13, 18, 17],
  boss: [145, 40, 26],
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
    this.tick = this.camera = this.shake = this.delay = 0;
    this.ambushes = [...this.stage.ambushes];
    this.lock = 0;
    this.notice = null;
    this.p = { x: 74, y: floor, vy: 0, dir: 1, hp: 6, missiles: 10,
      immune: 0, fire: 0, reload: 0, grounded: true, ride: null, heavy: false };
    this.shots = [];
    this.effects = [];
    this.tanks = this.stage.tanks.map(x => ({ x, armor: 6 }));
    this.items = ['aid', 'rockets'].flatMap(type => this.stage[type].map(x => ({ x, type })));
    this.items.push({ x: index === 2 ? 177 : 219, type: 'heavy' });
    this.enemies = [];
    for (const [type, positions] of Object.entries(this.stage.enemies)) {
      for (const x of positions) this.spawn(type, x);
    }
    this.boss = this.spawn('boss', this.stage.length - 76);
  }

  spawn(type, x) {
    const [hp, w, h] = kinds[type];
    const flying = type === 'drone' || (type === 'boss' && this.index !== 1);
    const y = flying ? 106 + x % 36 : floor - h;
    const max = type === 'boss' ? hp + this.index * 50 : hp;
    const enemy = { x, y, type, w, h, hp: max, max, flying, home: x, altitude: y,
      fire: 65 + x % 49, flash: 0, age: 0 };
    this.enemies.push(enemy);
    return enemy;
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
    return this.tanks.find(t => t !== this.p.ride && t.armor > 0 && Math.abs(this.p.x - t.x) < 40 && this.p.y > floor - 38);
  }

  burst(x, y, power = 1) {
    this.shake = Math.max(this.shake, 3 * power);
    this.sound('boom');
    for (let i = 0; i < 4 * power; i++) {
      this.effects.push({ x: x + (Math.random() - .5) * 24 * power,
        y: y + (Math.random() - .5) * 18 * power, vx: 0, vy: -.4,
        type: 'blast', life: 12 + i * 2 });
    }
    for (let i = 0; i < power * 10; i++) this.spark(x, y, 'spark');
  }

  spark(x, y, type) {
    this.effects.push({ x, y, type, life: 6 + Math.random() * 9,
      vx: (Math.random() - .5) * 5, vy: Math.random() * -3 });
  }

  move(keys, pressed) {
    const p = this.p;
    if (pressed.has('ride')) {
      if (p.ride && !p.grounded) {
        this.notice = { text: 'LAND TO EXIT', life: 60 };
      } else if (this.nearby) {
        if (p.ride) p.ride.x = p.x;
        p.ride = this.nearby;
        p.immune = 50;
        this.sound('load');
      } else if (p.ride) {
        p.ride.x = p.x;
        p.ride = null;
        p.vy = -5;
        p.grounded = false;
        this.sound('load');
      }
    }
    const dx = Number(keys.has('right')) - Number(keys.has('left'));
    p.walk = dx !== 0;
    if (dx) p.dir = dx;
    const right = this.lock ? this.camera + W - 76 : this.stage.length - 16;
    p.x = clamp(p.x + dx * (p.ride ? 2 : 2.25), this.camera + 16, right);
    if (!this.lock) this.camera = clamp(p.x - 148, this.camera, Math.min(this.camera + 5, this.stage.length - W));
    if (pressed.has('jump') && p.grounded) {
      p.vy = p.ride ? -5.6 : -7.2;
      p.grounded = false;
      this.sound('jump');
    }
    let top = floor;
    if (!p.ride) {
      for (const [x, y, width] of this.stage.platforms) {
        if (p.x >= x && p.x <= x + width && p.y <= y) top = Math.min(y, top);
      }
    }
    p.vy += .35;
    p.y = Math.min(p.y + p.vy, top);
    p.grounded = p.y === top;
    if (p.grounded) p.vy = 0;
    if (p.immune) p.immune--;
    if (p.fire) p.fire--;
    if (p.reload) p.reload--;
    p.up = keys.has('up');
    const reach = p.ride ? 35 : p.heavy ? 21 : 13;
    const muzzle = { x: p.x + (p.up ? 3 : reach) * p.dir,
      y: p.y - (p.up ? (p.ride ? 24 : 15) + reach : p.ride ? 24 : 16) };
    if (keys.has('fire') && !p.fire) {
      let angle = p.up ? -Math.PI / 2 : p.dir === 1 ? 0 : Math.PI;
      if (!p.up) {
        const target = this.closest(muzzle, e => (e.x - muzzle.x) * p.dir > -e.w &&
          Math.abs(e.y - muzzle.y) < e.h + 4 + Math.abs(e.x - muzzle.x) * (p.ride ? .55 : .26));
        if (target && Math.abs(target.y - muzzle.y) > target.h - 3) angle = aim(muzzle, target);
      }
      this.shoot(muzzle, angle, p.ride ? 'shell' : p.heavy ? 'mg' : 'pistol', 8);
      p.fire = p.ride ? 17 : p.heavy ? 5 : 15;
      this.sound(p.ride ? 'cannon' : p.heavy ? 'gun' : 'pistol');
    }
    if (keys.has('rocket') && !p.reload && p.missiles) {
      this.shoot({ x: p.x, y: p.y - 23 }, -Math.PI / 2 + p.dir * .55, 'rocket', 5);
      p.reload = 22;
      p.missiles--;
      this.sound('rocket');
    }
    this.items = this.items.filter(item => {
      if (Math.abs(item.x - p.x) > 20 || p.y < floor - 36) return true;
      let text;
      if (item.type === 'heavy') {
        p.heavy = true;
        p.fire = 0;
        text = 'HEAVY MACHINE GUN';
      } else if (item.type === 'aid') {
        if (p.hp === 6) return true;
        text = 'HEALTH +' + Math.min(3, 6 - p.hp);
        p.hp = Math.min(6, p.hp + 3);
      } else {
        if (p.missiles === 30) return true;
        text = 'ENEMY CHASER +' + Math.min(4, 30 - p.missiles);
        p.missiles = Math.min(30, p.missiles + 4);
      }
      this.notice = { text, life: 100 };
      this.sound('load');
      return false;
    });
  }

  ambush() {
    if (this.p.x >= this.ambushes[0]) {
      this.ambushes.shift();
      this.lock = 540 + 90 * this.index;
      this.sound('alert');
    }
    if (!this.lock) return;
    if (this.lock % 90 === 0) {
      const left = this.lock % 180 === 0;
      const side = this.camera + (left ? 8 : W - 8);
      const unit = this.spawn('sentry', side);
      unit.fire = 42;
      const drone = this.spawn('drone', this.camera + (left ? W - 58 : 58));
      drone.fire = 40;
      if (this.index > 0 && !left) this.spawn('brute', this.camera + 24);
    }
    if (--this.lock === 0) {
      this.score += 1000;
      this.sound('load');
    }
  }

  vulnerable(e) {
    return e.hp > 0 && (e !== this.boss || e.age > 0);
  }

  closest(from, accept) {
    let best = null;
    for (const e of this.enemies) {
      if (!this.vulnerable(e) || e.x < this.camera - e.w || e.x > this.camera + W + e.w || !accept(e)) continue;
      if (!best || distance(e, from) < distance(best, from)) best = e;
    }
    return best;
  }

  shoot(origin, angle, type, speed) {
    this.shots.push({ x: origin.x, y: origin.y, type, angle, speed, life: 220 });
  }

  hurt() {
    const p = this.p;
    if (p.immune) return;
    this.sound('hit');
    this.shake = 4;
    p.immune = 70;
    if (p.ride) {
      if (--p.ride.armor === 0) {
        this.burst(p.x, p.y - 14, 2);
        p.ride = null;
        p.vy = -6;
        p.grounded = false;
      }
    } else if (--p.hp === 0) {
      this.burst(p.x, p.y - 15);
      this.mode = 'lost';
      this.delay = 35;
    }
  }

  damage(e, amount) {
    if (!this.vulnerable(e)) return;
    e.hp -= amount;
    e.flash = 4;
    if (e.hp > 0) return;
    this.score += e === this.boss ? 5000 : e.type === 'brute' ? 500 : 150;
    this.burst(e.x, e.y, e === this.boss ? 3 : 1);
    if (e === this.boss) {
      this.mode = this.index === stages.length - 1 ? 'won' : 'clear';
      this.delay = 55;
      this.sound('clear');
    }
  }

  attack(e) {
    if (e.home > this.camera + W || e.home < this.camera - 80 && e.x < this.camera - 40) return;
    const p = this.p;
    const boss = e === this.boss;
    e.age++;
    if (e.flash) e.flash--;
    if (e.flying) {
      e.y = e.altitude + Math.sin(e.age * .045) * 24;
      e.x = e.home + Math.sin(e.age * .026) * (boss ? 30 : 48);
    } else if (e.type === 'sentry') {
      e.x += Math.sign(p.x - e.x) * .65;
    } else if (boss) e.x = e.home - 46 - Math.sin(e.age * .026) * 50;
    if (Math.abs(e.x - p.x) < e.w + 7 && Math.abs(e.y - p.y + 15) < e.h + 10) {
      if (p.ride && !boss) this.damage(e, 20);
      else this.hurt();
    }
    if (e.hp <= 0 || --e.fire > 0) return;
    const spread = boss ? this.index + 1 : e.type === 'brute' ? 1 : 0;
    const angle = aim(e, { x: p.x, y: p.y - 14 });
    for (let i = -spread; i <= spread; i++) this.shoot(e, angle + i * .19, 'enemy', boss ? 2.25 : 1.65);
    e.fire = boss ? 58 - this.index * 8 : 105 - this.index * 10;
  }

  advance(s) {
    if (this.mode !== 'playing') return false;
    if (s.type === 'rocket') {
      const target = this.closest(s, () => true);
      if (target) {
        const delta = aim(s, target) - s.angle;
        s.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -.25, .25);
      }
      this.effects.push({ x: s.x, y: s.y, vx: 0, vy: -.2, life: 11, type: 'smoke' });
    }
    s.x += Math.cos(s.angle) * s.speed;
    s.y += Math.sin(s.angle) * s.speed;
    if (--s.life <= 0 || s.x < this.camera - 50 || s.x > this.camera + W + 60 || s.y > floor || s.y < -40) return false;
    if (s.type === 'enemy') {
      const p = this.p;
      if (Math.abs(s.x - p.x) > (p.ride ? 24 : 8) || Math.abs(s.y - p.y + 15) > 15) return true;
      this.hurt();
      return false;
    }
    const hit = this.closest(s, e => Math.abs(e.x - s.x) <= e.w + 2 && Math.abs(e.y - s.y) <= e.h + 2);
    if (!hit) return true;
    if (s.type === 'mg' || s.type === 'pistol') {
      this.spark(s.x, s.y, 'spark');
      this.damage(hit, 1);
    } else {
      this.burst(s.x, s.y);
      for (const e of this.enemies) {
        if (e === hit || distance(s, e) < 54) this.damage(e, s.type === 'rocket' ? 10 : 6);
      }
    }
    return false;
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
      if (f.type === 'spark') f.vy += .24;
      return --f.life > 0;
    });
    if (this.mode === 'ready' && (keys.size || pressed.size)) this.start();
    if (this.mode !== 'playing') return;
    this.move(keys, pressed);
    this.ambush();
    for (const e of this.enemies) {
      if (this.mode === 'playing' && e.hp > 0) this.attack(e);
    }
    this.shots = this.shots.filter(s => this.advance(s));
    this.enemies = this.enemies.filter(e => e.hp > 0);
  }
}
