import { W, H } from './game.mjs';

const colors = new Map();
function pixel(hex, light = 1) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.floor((n >> 16) * light));
  const g = Math.min(255, Math.floor((n >> 8 & 255) * light));
  const b = Math.min(255, Math.floor((n & 255) * light));
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

function shades(hex) {
  if (!colors.has(hex)) colors.set(hex, [1, .73, .55, 1.22, .4].map(s => pixel(hex, s)));
  return colors.get(hex);
}

const focal = 255;
export class Camera {
  constructor() {
    this.buffer = new ImageData(W, H);
    this.pixels = new Uint32Array(this.buffer.data.buffer);
    this.depth = new Float32Array(W * H);
  }

  follow(game) {
    const p = game.p;
    this.x = p.x * .82 + .95;
    this.y = (p.ride ? 4.6 : 3.6) + p.y * .38;
    this.z = p.z - (p.ride ? 8.8 : 7);
    this.horizon = 79 + Math.round(game.shake * (Math.random() - .5));
    this.reset();
  }

  reset() {
    this.model(0, 0, 0);
  }

  model(x, y, z, yaw = 0, size = 1) {
    this.ox = x - this.x;
    this.oy = y - this.y;
    this.oz = z - this.z;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    this.size = size;
  }

  project(x, y, z) {
    const scale = focal / (z - this.z);
    return { x: Math.round(W / 2 + (x - this.x) * scale),
      y: Math.round(this.horizon + (this.y - y) * scale), scale };
  }

  // Rasterize a triangle in screen coordinates; reciprocal depth is affine here.
  triangle(a, b, c, color) {
    if (a[1] > b[1]) [a, b] = [b, a];
    if (b[1] > c[1]) [b, c] = [c, b];
    if (a[1] > b[1]) [a, b] = [b, a];
    const y0 = Math.max(0, Math.ceil(a[1]));
    const y1 = Math.min(H, Math.ceil(c[1]));
    if (y0 >= y1) return;
    const long = c[1] - a[1];
    const dx = (c[0] - a[0]) / long, dz = (c[2] - a[2]) / long;
    const span = b[0] - a[0] - dx * (b[1] - a[1]);
    if (Math.abs(span) < .0001) return;
    const gradient = (b[2] - a[2] - dz * (b[1] - a[1])) / span;
    for (let y = y0; y < y1; y++) {
      const u = y < b[1] ? a : b, v = y < b[1] ? b : c;
      const xa = a[0] + dx * (y - a[1]);
      const xb = u[0] + (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1]);
      const left = Math.max(0, Math.ceil(Math.min(xa, xb)));
      const right = Math.min(W, Math.ceil(Math.max(xa, xb)));
      let depth = a[2] + dz * (y - a[1]) + gradient * (left - xa);
      for (let i = y * W + left, end = y * W + right; i < end; i++, depth += gradient) {
        if (depth >= this.depth[i]) {
          this.pixels[i] = color;
          this.depth[i] = depth;
        }
      }
    }
  }

  face(a, b, c, d, color) {
    this.triangle(a, b, c, color);
    this.triangle(a, c, d, color);
  }

  box(x, y, z, w, h, d, color) {
    const size = this.size, cos = this.cos, sin = this.sin;
    const cx = this.ox + (x * cos + z * sin) * size;
    const cy = this.oy + y * size;
    const cz = this.oz + (z * cos - x * sin) * size;
    const r = (w + d) * size * .5;
    if (cz + r < .2 || Math.abs(cx) - r > (cz + r) * W / (2 * focal)) return;
    const hw = w * size * .5, hh = h * size * .5, hd = d * size * .5;
    const top = [], bottom = [];
    for (let i = 0; i < 4; i++) {
      const vx = i === 0 || i === 3 ? -hw : hw;
      const vz = i < 2 ? -hd : hd;
      const q = 1 / Math.max(.1, cz + vz * cos - vx * sin);
      const sx = W / 2 + (cx + vx * cos + vz * sin) * focal * q;
      top.push([sx, this.horizon - (cy + hh) * focal * q, q]);
      bottom.push([sx, this.horizon - (cy - hh) * focal * q, q]);
    }
    const tint = shades(color);
    const side = cx * cos - cz * sin;
    const front = cz * cos + cx * sin;
    if (Math.abs(front) > hd) {
      const i = front > 0 ? 0 : 2, j = i + 1;
      this.face(top[i], top[j], bottom[j], bottom[i], tint[front > 0 ? 0 : 1]);
    }
    if (Math.abs(side) > hw) {
      const i = side > 0 ? 3 : 1, j = (i + 1) % 4;
      this.face(top[i], top[j], bottom[j], bottom[i], tint[side > 0 ? 1 : 2]);
    }
    if (cy + hh < 0) this.face(top[0], top[1], top[2], top[3], tint[3]);
    if (cy - hh > 0) this.face(bottom[0], bottom[1], bottom[2], bottom[3], tint[4]);
  }

  ground(index, tick) {
    this.depth.fill(0);
    this.pixels.fill(0);
    const sea = [
      ['#12c8d6','#41eed8','#0e9abc'], ['#ca5656','#ffb646','#733a68'], ['#303d79','#6789ef','#19214f'],
    ][index].map(c => pixel(c));
    const road = [
      ['#656678','#545a70','#87828b'], ['#6c505f','#4e4054','#a5726a'], ['#343457','#242446','#595b8d'],
    ][index].map(c => pixel(c));
    const sun = pixel('#ffbd37'), stripe = pixel('#efd6a3'), dark = pixel('#19223b');
    for (let y = this.horizon + 1; y < H; y++) {
      const q = (y - this.horizon) / (this.y * focal);
      const z = this.z + 1 / q;
      const row = Math.floor(z * 24), section = row & 127;
      const ripple = Math.floor(tick * .5 + y * 8);
      for (let x = 0; x < W; x++) {
        const col = Math.floor(Math.abs(this.x + (x - W / 2) / (q * focal)) * 24);
        let color = road[0];
        if (col > 192) {
          color = sea[((x + ripple) >> 4 ^ (y * 703) ^ (y * x >> 9)) % 3];
        } else if (col > 172) {
          color = col > 187 || col < 176 ? dark : (row + col) & 32 ? sun : dark;
        } else if (section < 2 || col % 64 < 2) color = road[1];
        else if (section === 2 || col % 64 === 2) color = road[2];
        else if ((col > 147 && col < 152) || (col < 3 && section < 64)) color = stripe;
        else if (col > 90 && col < 117 && ((row + col) & 7) !== 0) color = road[1];
        else if (col < 25 && section > 80 && section + col > 105 && section + col < 116) color = sun;
        else if (((row * 53 ^ col * 177) & 127) < 3) color = road[2];
        const i = y * W + x;
        this.pixels[i] = color;
        this.depth[i] = q;
      }
    }
  }
}
