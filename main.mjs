import { Game } from './game.mjs';
import { renderer } from './render.mjs';
import { sound, enableAudio, muted, toggleSound } from './audio.mjs';
import { scores } from './board.mjs';

const game = new Game(sound);
const canvas = document.querySelector('canvas');
async function boot() {
  try {
    const draw = await renderer(canvas);
    requestAnimationFrame(now => frame(now, draw));
  } catch (error) {
    const alert = document.createElement('p');
    alert.role = 'alert';
    alert.textContent = 'Could not start Riptide. ' + error.message;
    canvas.parentElement.replaceChildren(alert);
    for (const b of document.querySelectorAll('main button')) b.disabled = true;
  }
}
const cabinet = document.querySelector('main');
const keys = new Set();
const pressed = new Set();
const sources = new Map();
const bindings = {
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  Space: 'jump', KeyJ: 'fire', KeyK: 'special', KeyE: 'ride',
};
const controls = [...document.querySelectorAll('[data-key]')];
const fps = document.querySelector('#fps');
const pause = document.querySelector('#pause');
const audio = document.querySelector('#sound');
const full = document.querySelector('#full');
const stick = document.querySelector('#stick');
const special = document.querySelector('[data-key="special"] span');
const ride = document.querySelector('[data-key="ride"] span');
const launch = document.querySelector('#launch');
const nav = document.querySelector('nav');
function unlock() {
  enableAudio();
  launch.hidden = true;
  nav.inert = false;
}
if (matchMedia('(pointer: coarse)').matches) {
  launch.hidden = false;
  nav.inert = true;
  launch.addEventListener('click', unlock);
}
let stickId;
const board = scores(suspend, canvas);

function syncButtons() {
  for (const b of controls) b.classList.toggle('pressed', keys.has(b.dataset.key));
}

function press(source, action) {
  enableAudio();
  sources.set(source, action);
  keys.add(action);
  pressed.add(action);
  syncButtons();
}

function release(source) {
  const action = sources.get(source);
  sources.delete(source);
  if (![...sources.values()].includes(action)) keys.delete(action);
  syncButtons();
}

function reset() {
  resetStick();
  sources.clear();
  keys.clear();
  pressed.clear();
  syncButtons();
}

function resetStick() {
  stickId = undefined;
  stick.firstElementChild.style.transform = '';
  release('stickX');
  release('stickZ');
}

function axis(source, value, negative, positive) {
  const action = Math.abs(value) < .3 ? undefined : value < 0 ? negative : positive;
  if (sources.get(source) === action) return;
  release(source);
  if (action) press(source, action);
}

function steer(e) {
  if (e.pointerId !== stickId) return;
  const rect = stick.getBoundingClientRect();
  const x = e.clientX - rect.left - rect.width / 2;
  const y = e.clientY - rect.top - rect.height / 2;
  const radius = rect.width * .32;
  const length = Math.max(radius, Math.hypot(x, y));
  stick.firstElementChild.style.transform = `translate(${radius * x / length}px, ${radius * y / length}px)`;
  axis('stickX', x / length, 'left', 'right');
  axis('stickZ', y / length, 'up', 'down');
}

stick.addEventListener('pointerdown', e => {
  enableAudio();
  e.preventDefault();
  if (stickId !== undefined) return;
  stickId = e.pointerId;
  stick.setPointerCapture(stickId);
  steer(e);
});
window.addEventListener('touchend', enableAudio, { passive: true });
stick.addEventListener('pointermove', steer);
stick.addEventListener('lostpointercapture', e => {
  if (stickId === e.pointerId) resetStick();
});

function buttonState(button, alternate, name, key) {
  button.classList.toggle('alternate', alternate);
  button.setAttribute('aria-label', name);
  button.title = name + ' (' + key + ')';
}

function togglePause() {
  pressed.clear();
  game.pause();
}

function toggleAudio() {
  toggleSound();
  buttonState(audio, muted, muted ? 'Enable sound' : 'Mute sound', 'M');
}

function updateFull() {
  const expanded = Boolean(document.fullscreenElement || cabinet.classList.contains('expanded'));
  buttonState(full, expanded, expanded ? 'Exit fullscreen' : 'Enter fullscreen', 'F');
}

async function fullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (cabinet.requestFullscreen && document.fullscreenEnabled) await cabinet.requestFullscreen();
  else cabinet.classList.toggle('expanded');
  updateFull();
}

function activate() {
  enableAudio();
  if (game.mode === 'paused') return togglePause();
  reset();
  game.start();
}

pause.addEventListener('click', togglePause);
audio.addEventListener('click', toggleAudio);
full.addEventListener('click', fullscreen);
for (const button of document.querySelectorAll('.tools button')) {
  button.addEventListener('click', e => {
    if (e.detail) canvas.focus({ preventScroll: true });
  });
}
document.addEventListener('fullscreenchange', updateFull);
canvas.addEventListener('click', () => {
  if (game.mode !== 'playing') activate();
});
for (const b of controls) {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    press(e.pointerId, b.dataset.key);
  });
  b.addEventListener('lostpointercapture', e => release(e.pointerId));
}

window.addEventListener('keydown', e => {
  if (board.open) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const code = e.code;
  if ((code === 'Enter' || code === 'Space') && e.target.closest?.('.tools button')) return;
  if (bindings[code] || ['KeyP','KeyM','KeyF','Escape','Enter'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  if (!launch.hidden && (bindings[code] || code === 'Enter')) unlock();
  if (code === 'KeyM') toggleAudio();
  else if (code === 'KeyF') fullscreen();
  else if (code === 'KeyP' || code === 'Escape') togglePause();
  else if (code === 'Enter' && game.mode !== 'playing') activate();
  else if (bindings[code]) press(code, bindings[code]);
});
window.addEventListener('keyup', e => release(e.code));
function suspend() {
  reset();
  if (game.mode === 'playing') togglePause();
}
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
});

const interval = 1000 / 60;
let last = performance.now(), sample = last, frames = 0, accumulator = 0;
let mode, riding, boarding;
function frame(now, draw) {
  accumulator += Math.min(100, Math.max(0, now - last));
  last = now;
  while (accumulator >= interval) {
    game.step(keys, pressed);
    pressed.clear();
    accumulator -= interval;
  }
  if (mode !== game.mode) {
    mode = game.mode;
    if (['lost', 'clear', 'won'].includes(mode)) board.record(game.score);
    buttonState(pause, mode === 'paused', mode === 'paused' ? 'Resume' : 'Pause', 'P');
    pause.disabled = !['playing','ready','paused'].includes(mode);
    canvas.classList.toggle('action', !['playing','ready'].includes(mode));
  }
  if (riding !== !!game.p.ride || boarding !== !!game.nearby) {
    riding = !!game.p.ride;
    boarding = !!game.nearby;
    special.textContent = riding ? 'Cannon' : 'Grenade';
    ride.textContent = boarding ? 'Board' : riding ? 'Exit' : 'Tank';
  }
  draw(game);
  frames++;
  if (now - sample >= 1000) {
    const rate = Math.round(frames * 1000 / (now - sample));
    fps.textContent = rate;
    fps.parentElement.classList.toggle('slow', rate < 59);
    sample = now;
    frames = 0;
  }
  requestAnimationFrame(next => frame(next, draw));
}
boot();
