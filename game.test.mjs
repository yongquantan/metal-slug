import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, floor, stages } from './game.mjs';

const actions = (...names) => new Set(names);

test('ready and pause freeze combat; a jump can land on a platform', () => {
  const game = new Game();
  game.step(actions(), actions());
  assert.equal(game.enemies[0].age, 0);
  game.p.x = 310;
  game.step(actions(), actions('jump'));
  game.pause();
  const state = JSON.stringify(game);
  for (let i = 0; i < 30; i++) game.step(actions('fire'), actions());
  assert.equal(JSON.stringify(game), state);
  game.pause();
  for (let i = 0; i < 42; i++) game.step(actions(), actions());
  assert.equal(game.p.y, stages[0].platforms[0][1]);
  assert.equal(game.p.grounded, true);
});

test('walking over the H crate triples the firing rate without using missiles', () => {
  const game = new Game();
  for (let i = 0; i < 15; i++) game.step(actions('fire'), actions());
  assert.equal(game.shots.filter(s => s.type === 'pistol').length, 1);
  assert.equal(game.p.heavy, false);
  for (let i = 0; i < 58; i++) game.step(actions('right'), actions());
  assert.equal(game.p.heavy, true);
  assert.equal(game.notice.text, 'HEAVY MACHINE GUN');
  for (let i = 0; i < 15; i++) game.step(actions('fire', 'up'), actions());
  assert.equal(game.shots.filter(s => s.type === 'mg').length, 3);
  assert.equal(game.p.missiles, 10);
});

test('a full launcher leaves the missile pickup until ammo is spent', () => {
  const g = new Game();
  const crate = g.items.find(item => item.type === 'rockets');
  g.p.x = crate.x;
  g.p.missiles = 30;
  g.step(actions('right'), actions());
  assert.ok(g.items.includes(crate));
  g.step(actions('rocket'), actions());
  assert.equal(g.p.missiles, 30);
  assert.equal(g.notice.text, 'ENEMY CHASER +1');
  assert.ok(!g.items.includes(crate));
});

test('Enemy Chaser steers toward and destroys a moving airborne target', () => {
  const game = new Game();
  game.enemies = [];
  const drone = game.spawn('drone', 230);
  game.step(actions('rocket'), actions());
  const rocket = game.shots[0];
  const angle = rocket.angle;
  for (let i = 0; i < 58; i++) game.step(actions(), actions());
  assert.notEqual(rocket.angle, angle);
  assert.notEqual(drone.x, drone.home);
  assert.ok(drone.hp <= 0);
  assert.equal(game.p.missiles, 9);
});

test('an upward shell reaches a drone just above the turret', () => {
  const g = new Game();
  g.p.ride = g.tanks[0];
  const drone = g.spawn('drone', g.p.x);
  drone.y = drone.altitude = floor - 49;
  for (let i = 0; i < 3; i++) g.step(actions('up', 'fire'), actions());
  assert.ok(drone.hp <= 0);
});

test('tank can be parked, remounted and destroyed without consuming pilot HP', () => {
  const game = new Game();
  const tank = game.tanks[0];
  tank.x = game.p.x;
  game.step(actions('right'), actions('ride'));
  assert.equal(game.p.ride, tank);
  game.step(actions(), actions('jump'));
  game.step(actions(), actions('ride'));
  assert.equal(game.p.ride, tank);
  assert.equal(game.notice.text, 'LAND TO EXIT');
  for (let i = 0; i < 35; i++) game.step(actions(), actions());
  game.step(actions(), actions('ride'));
  assert.equal(game.p.ride, null);
  assert.equal(tank.x, game.p.x);
  assert.ok(game.p.y < floor);
  for (let i = 0; i < 40; i++) game.step(actions(), actions());
  game.step(actions(), actions('ride'));
  const armor = tank.armor;
  for (let i = 0; i < armor; i++) {
    game.p.immune = 0;
    game.hurt();
  }
  assert.equal(game.p.ride, null);
  assert.equal(tank.armor, 0);
  assert.equal(game.p.hp, 6);
});

test('a continue resets only the failed stage and its score', () => {
  const game = new Game();
  game.load(1, 5000);
  game.score += 50;
  game.p.hp = 1;
  game.hurt();
  assert.equal(game.mode, 'lost');
  for (let i = 0; i < 60; i++) game.step(actions(), actions());
  game.start();
  assert.equal(game.index, 1);
  assert.equal(game.score, 5000);
  assert.equal(game.p.hp, 6);
});

test('inactive bosses cannot attract missiles or take nearby blast damage', () => {
  for (const stage of stages.keys()) {
    const g = new Game();
    g.load(stage, 0);
    g.start();
    const boss = g.boss;
    g.camera = boss.x - 500;
    g.enemies = [boss];
    assert.equal(g.closest(g.p, () => true), null);
    const drone = g.spawn('drone', boss.x - 48);
    drone.y = boss.y;
    g.shoot({ x: drone.x - 5, y: drone.y }, 0, 'rocket', 5);
    g.advance(g.shots[0]);
    assert.ok(drone.hp <= 0);
    assert.equal(boss.hp, boss.max);
    assert.equal(boss.age, 0);
  }
});

test('a full input-only run must activate every boss before beating it', () => {
  const g = new Game();
  for (let stage = 0; stage < stages.length; stage++) {
    g.start();
    assert.equal(g.index, stage);
    let held = 0;
    for (let i = 0; i < 5400 && g.mode === 'playing'; i++) {
      const keys = actions('fire');
      if (g.p.x >= g.stage.length - 428 && held < 800) {
        g.step(keys, actions());
        held++;
        assert.equal(g.boss.age, 0);
        assert.equal(g.boss.hp, g.boss.max);
        continue;
      }
      if (g.p.x < g.stage.length - 330) keys.add('right');
      if (g.boss.age || i % 96 === 0) keys.add('rocket');
      const enter = g.nearby && (!g.p.ride || g.nearby.armor > g.p.ride.armor);
      g.step(keys, enter ? actions('ride') : actions());
    }
    assert.equal(g.mode, stage === 2 ? 'won' : 'clear', g.stage.name);
    assert.equal(g.ambushes.length, 0);
    assert.equal(held, 800);
    assert.ok(g.boss.age > 0);
    assert.ok(g.boss.hp <= 0);
    for (let i = 0; i < 60; i++) g.step(actions(), actions());
  }
  g.start();
  assert.equal(g.index, 0);
  assert.equal(g.score, 0);
});
