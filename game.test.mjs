import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, railX, stages, weapons } from './game.mjs';

function run(g, frames, actions = [], taps = []) {
  const held = new Set(actions);
  const pressed = new Set(taps);
  for (let i = 0; i < frames; i++) {
    g.step(held, pressed);
    pressed.clear();
  }
}

test('the first H is optional: walk past it and double back', () => {
  const g = new Game();
  const p = g.p;
  run(g, 30, ['fire']);
  assert.ok(g.items.some(i => i.type === 'H' && i.z === 6));
  assert.equal(p.weapon, 'pistol');
  assert.equal(p.ammo, 0);
  run(g, 21, ['left']);
  run(g, 80, ['up']);
  assert.equal(p.weapon, 'pistol');
  run(g, 21, ['right']);
  run(g, 20, ['down']);
  assert.equal(p.weapon, 'H');
  assert.equal(p.ammo, 200);
  assert.match(g.notice.text, /HEAVY MG/);
  run(g, 8, ['fire']);
  assert.equal(p.ammo, 198);
  run(g, 170, ['up']);
  assert.equal(p.weapon, 'C');
  assert.equal(p.ammo, 40);
  run(g, 160, ['up']);
  assert.equal(p.ammo, 80);
  assert.equal(g.notice.text, 'ENEMY CHASER +40');
});

test('duplicates replenish, full ammo leaves the pickup, final shot restores pistol', () => {
  for (const type of ['C', 'H']) {
    const g = new Game(), p = g.p;
    const item = { type, x: 0, z: 0 };
    assert.ok(g.collect(item));
    p.ammo--;
    assert.ok(g.collect(item));
    assert.equal(p.ammo, weapons[type].ammo * 2 - 1);
    assert.ok(g.collect(item));
    assert.equal(g.collect(item), false);
    p.ammo = 1;
    run(g, 1, ['fire']);
    assert.equal(g.shots[0].type, type);
    assert.equal(p.weapon, 'pistol');
    assert.equal(p.ammo, 0);
    run(g, 40, ['fire']);
    assert.equal(p.ammo, 0);
  }
});

test('a Chaser curves in three dimensions after a moving drone', () => {
  const g = new Game();
  g.enemies = [];
  const target = g.spawn('drone', 0, 13);
  g.collect({ type: 'C', x: 0, z: 0 });
  run(g, 1, ['fire']);
  const shot = g.shots[0];
  assert.equal(shot.target, target);
  target.home = 4;
  run(g, 10);
  assert.ok(shot.vx > .1 && shot.y > 1.5 && shot.z > 3);
  run(g, 36);
  assert.ok(target.hp <= 0);
});

test('strafe around a target, turn to face it automatically and retreat', () => {
  const g = new Game();
  g.cover = [];
  g.enemies = [];
  const target = g.spawn('brute', 0, 4);
  run(g, 32, ['left']);
  run(g, 65, ['up']);
  assert.equal(g.target, target);
  assert.ok(g.p.yaw > Math.PI / 2);
  run(g, 64, ['right']);
  assert.ok(g.p.yaw < -Math.PI / 2);
  run(g, 65, ['down']);
  assert.ok(g.p.z < .01 && g.p.yaw < 0);
});

test('cover blocks movement and shots, supports jumping on top and breaks under fire', () => {
  const g = new Game();
  g.cover = [];
  g.crate(0, 6, 'H');
  g.enemies = [];
  run(g, 65, ['up']);
  assert.ok(g.p.z < 5);
  run(g, 13, ['up'], ['jump']);
  run(g, 30);
  assert.equal(g.p.y, 1.6);
  assert.equal(g.p.grounded, true);
  run(g, 35, ['down']);
  assert.equal(g.p.y, 0);
  const crate = g.cover[0];
  g.shoot({ x: 0, z: 9, y: 1 }, g.p, 'enemy', .3);
  run(g, 15);
  assert.equal(crate.hp, 2);
  assert.equal(g.p.hp, 6);
  run(g, 10, ['fire']);
  assert.ok(!g.cover.includes(crate));
});

test('reversing just after leaving cover does not wedge the pilot inside it', () => {
  const g = new Game();
  g.crate(0, 6);
  Object.assign(g.p, { z: 6, x: 1.24, y: 1.6 });
  run(g, 1, ['right']);
  run(g, 1, ['left']);
  run(g, 25);
  assert.equal(g.p.y, 0);
  run(g, 8, ['right']);
  assert.ok(g.p.x > 2);
});

test('a parked tank stops a walking or jumping pilot in reach and allows passing either side', () => {
  for (const side of ['left', 'right']) {
    const g = new Game();
    g.enemies = [];
    const tank = g.tanks[0];
    run(g, 500, ['up']);
    assert.equal(g.nearby, tank);
    assert.ok(tank.z - g.p.z >= 2.32);
    assert.equal(g.p.walk, false);
    const stopped = g.p.z;
    run(g, 45, ['up'], ['jump']);
    assert.equal(g.p.z, stopped);
    run(g, 23, [side]);
    run(g, 50, ['up']);
    assert.ok(g.p.z > tank.z + 2.32);
    run(g, 23, [side === 'left' ? 'right' : 'left']);
    run(g, 10, ['down']);
    assert.equal(g.nearby, tank);
    run(g, 1, [], ['ride']);
    assert.equal(g.p.ride, tank);
    run(g, 1, [], ['ride']);
    assert.equal(g.p.ride, null);
    assert.ok(g.clearOfTanks(g.p.x, g.p.z));
    assert.equal(g.nearby, tank);
  }
});

test('a dismount avoids a second parked tank and wrecks do not block movement', () => {
  const g = new Game();
  g.enemies = [];
  g.p.ride = g.tanks[0];
  g.tanks.push({ x: -3.6, z: 0, armor: 8 });
  g.board();
  assert.equal(g.p.x, 2.45);
  g.tanks[0].armor = 0;
  run(g, 24, ['left']);
  assert.ok(Math.abs(g.p.x) < .1);
});

test('losing armor beside a second tank does not trap the pilot', () => {
  const g = new Game();
  g.start();
  g.p.ride = g.tanks[0];
  g.tanks.push({ x: 0, z: 0, armor: 8 });
  g.hurt(8);
  run(g, 30, ['up']);
  assert.ok(g.p.z > 3);
});

test('tank guns are independent; airborne exit prompts to land, pilot retains ammo', () => {
  const g = new Game(), p = g.p;
  run(g, 455, ['up', 'fire']);
  const ammo = p.ammo;
  const tank = g.nearby;
  assert.equal(p.weapon, 'C');
  run(g, 18, ['fire', 'special'], ['ride', 'jump']);
  assert.equal(p.ride, tank);
  assert.equal(tank.shells, 11);
  assert.equal(p.grenades, 8);
  run(g, 1, [], ['ride']);
  assert.equal(g.notice.text, 'LAND TO EXIT');
  assert.equal(p.ride, tank);
  run(g, 20);
  run(g, 1, [], ['ride']);
  assert.equal(p.ride, null);
  assert.equal(p.weapon, 'C');
  assert.equal(p.ammo, ammo);
  assert.equal(tank.z, p.z);
});

test('jumping tank hits a low drone within the barrel', () => {
  const g = new Game();
  g.p.ride = g.tanks[0];
  g.p.y = .86;
  const drone = g.spawn('drone', 0, .2);
  drone.y = 2.5;
  run(g, 1, ['fire']);
  assert.equal(drone.hp, drone.max - weapons.tank.damage);
});

test('inactive bosses reject target lock, direct and splash damage; retreat cannot freeze the fight', () => {
  for (const i of stages.keys()) {
    const g = new Game();
    g.load(i, 0);
    const b = g.boss;
    g.enemies = [b];
    g.cover = [];
    g.gates = [];
    g.p.z = b.z - 24;
    run(g, 180, ['fire', 'special']);
    assert.equal(g.target, null);
    assert.equal(b.age, 0);
    g.damage(b, 1000);
    const enemy = g.spawn('drone', 0, b.z - 1);
    g.shoot(enemy, b, 'shell', .52);
    run(g, 1);
    assert.ok(enemy.hp <= 0);
    assert.equal(b.hp, b.max);
    run(g, 13, ['up']);
    assert.ok(b.age > 0);
    run(g, 20, ['down']);
    const age = b.age;
    run(g, 100, ['fire']);
    assert.ok(b.age > age && g.hazards.length);
  }
});

test('rescuing the gunner drops a weapon and removes boss artillery', () => {
  for (const i of stages.keys()) for (const save of [true, false]) {
    const g = new Game();
    g.load(i, 0);
    g.enemies = [g.boss];
    g.gates = [];
    if (save) {
      g.p.x = g.rescue.x;
      g.p.z = g.rescue.z;
      run(g, 1, ['up']);
      assert.ok(g.items.some(item => item.type === 'H' && item.z === g.rescue.z + 2));
      assert.equal(g.p.weapon, 'pistol');
    }
    g.p.x = 0;
    g.p.z = g.boss.z - 20;
    run(g, 96, ['left']);
    assert.equal(g.boss.turret, !save);
    assert.equal(g.boss.hp, g.boss.max - (save ? 75 : 0));
    assert.equal(g.hazards.length > 0, !save);
    assert.ok(g.shots.some(s => s.type === 'enemy'));
  }
});

test('shell impact can be dodged by retreating in depth', () => {
  for (const move of [false, true]) {
    const g = new Game();
    g.p.z = 16;
    g.hazards.push({ x: 0, y: .1, z: 16, life: 35 });
    g.start();
    run(g, 35, move ? ['down'] : []);
    assert.equal(g.p.hp, move ? 6 : 5);
  }
});

test('Ironclad leaves a reachable safe lane and punishes standing still', () => {
  for (const dodge of [true, false]) {
    const g = new Game();
    g.load(1, 0);
    g.gates = [];
    g.enemies = [g.boss];
    g.p.z = g.boss.z - 22;
    g.boss.fire = 1;
    run(g, 1, ['fire']);
    assert.equal(g.hazards[0].lane, 4);
    run(g, 40, dodge ? ['right'] : []);
    const before = g.boss.hp;
    g.damage(g.boss, 12);
    assert.equal(before - g.boss.hp, dodge ? 12 : 3);
    run(g, 25);
    assert.equal(g.p.hp, dodge ? 6 : 3);
  }
});

test('artillery upgrades a recent hit without stacking damage in either order', () => {
  for (const heavyFirst of [true, false]) {
    const g = new Game();
    g.start();
    g.enemies = [];
    g.hurt(heavyFirst ? 3 : 1);
    run(g, 66);
    g.hurt(heavyFirst ? 1 : 3);
    g.hurt(3);
    assert.equal(g.p.hp, 3);
  }
});

test('boarding, dismounting and armor failure protect against overlapping strikes', () => {
  const g = new Game();
  g.start();
  g.enemies = [];
  const tank = g.tanks[0];
  g.p.z = tank.z;
  g.board();
  g.hurt(3);
  assert.equal(tank.armor, 8);
  run(g, 40);
  g.hurt(1);
  g.hurt(3);
  assert.equal(tank.armor, 5);
  g.board();
  g.hurt(3);
  assert.equal(g.p.hp, 6);
  run(g, 65);
  g.board();
  tank.armor = 1;
  run(g, 40);
  g.hurt();
  assert.equal(g.p.ride, null);
  g.hurt(3);
  assert.equal(g.p.hp, 6);
});

test('Leviathan changes dodge axes and victory clears artillery warnings', () => {
  const g = new Game();
  g.load(2, 0);
  g.gates = [];
  g.enemies = [g.boss];
  g.p.z = g.boss.z - 20;
  g.boss.fire = 1;
  run(g, 1, ['fire']);
  assert.equal(g.hazards[0].dodge, 'RIGHT');
  run(g, 61);
  assert.equal(g.hazards[0].dodge, 'FORWARD');
  g.damage(g.boss, g.boss.hp);
  assert.equal(g.hazards.length, 0);
});

test('target assist prefers a sentry to a nearer crate', () => {
  const g = new Game();
  g.crate(0, 4);
  run(g, 1, ['fire']);
  assert.equal(g.target.type, 'sentry');
});

test('a blocked dismount keeps the tank, then uses the clear side', () => {
  const g = new Game();
  g.board();
  assert.equal(g.notice.text, 'MOVE CLOSER TO A TANK');
  g.p.ride = g.tanks[0];
  g.cover = [];
  g.crate(-2.15, 0);
  g.crate(2.15, 0);
  g.board();
  assert.equal(g.notice.text, 'MOVE TO CLEAR GROUND');
  g.cover.pop();
  g.board();
  assert.equal(g.p.ride, null);
  assert.equal(g.p.x, 2.45);
});

test('Rook clears both rails and only dismounts to reachable ground', () => {
  for (const side of [-1, 1]) {
    const g = new Game();
    g.enemies = [];
    g.p.ride = g.tanks[0];
    run(g, 70, [side < 0 ? 'left' : 'right']);
    const edge = g.p.x;
    assert.ok(side * edge > 4 && Math.abs(edge) + 2.42 < railX - .07);
    g.crate(edge - side * 2.45, 0);
    run(g, 1, [], ['ride']);
    assert.equal(g.p.ride, g.tanks[0]);
    g.cover = [];
    run(g, 1, [], ['ride']);
    assert.equal(g.p.ride, null);
    assert.ok(Math.abs(g.p.x) < Math.abs(edge) - 2.3);
    assert.equal(g.nearby, g.tanks[0]);
  }
});

test('blocked forward movement stops the pilot gait at the first double crate', () => {
  const g = new Game();
  run(g, 60, ['up']);
  assert.equal(g.p.weapon, 'H');
  run(g, 35, ['right']);
  run(g, 141, ['up']);
  assert.ok(g.p.z > 18 && g.p.z < 19);
  assert.equal(g.p.walk, false);
});

test('pause freezes simulation; losing retries only the current stage', () => {
  const g = new Game();
  g.load(1, 1250);
  run(g, 10, ['right', 'fire']);
  const x = g.p.x;
  g.pause();
  run(g, 120, ['right', 'fire']);
  assert.equal(g.p.x, x);
  g.pause();
  run(g, 5, ['right', 'fire']);
  assert.ok(g.p.x > x);
  run(g, 2000);
  assert.equal(g.mode, 'lost');
  g.start();
  assert.equal(g.index, 1);
  assert.equal(g.score, 1250);
  assert.equal(g.p.hp, 6);
});

test('beat all three missions, survive the ambushes and restart using player inputs', () => {
  const g = new Game();
  for (const i of stages.keys()) {
    assert.equal(g.index, i);
    const p = g.p;
    let gates = 0;
    for (let frame = 0; frame < 4500; frame++) {
      const t = g.nearby;
      const board = t && t.z >= p.z && (!p.ride || t.armor > p.ride.armor);
      const held = ['up', 'fire'];
      if (g.boss.age) held.push('special');
      const barrage = g.hazards.find(h => h.lane !== undefined);
      if (barrage && Math.abs(barrage.lane - p.x) > .2) {
        held.push(barrage.lane < p.x ? 'left' : 'right');
      }
      if (g.lock === 479) gates++;
      run(g, 1, held, board ? ['ride'] : []);
      if (g.mode !== 'playing') break;
    }
    assert.equal(gates, g.stage.gates.length);
    assert.ok(g.boss.age > 0);
    assert.equal(g.mode, i === stages.length - 1 ? 'won' : 'clear');
    run(g, 60);
    g.start();
  }
  assert.equal(g.index, 0);
  assert.equal(g.score, 0);
});
