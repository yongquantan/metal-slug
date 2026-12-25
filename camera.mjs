import * as T from './vendor/three.mjs';
import { W, H } from './game.mjs';
import { Rook } from './rook.mjs';

const focal = 674;
const art = {};
export async function loadArt() {
  await Promise.all(['port','refinery','fortress','sites','ground','props','fx','units','pilot','standing','bosses','armor'].map(async name => {
    const img = new Image();
    img.src = './art/' + name + '.webp';
    await img.decode();
    const map = new T.Texture(img);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    art[name] = map;
  }));
}

function texture(name) {
  return art[name].clone();
}

function atlas(sheet, frame) {
  const map = texture(sheet);
  const height = map.image.width / 3 / map.image.height;
  map.repeat.set(1 / 3, height);
  map.offset.set(frame % 3 / 3, 1 - (1 + Math.floor(frame / 3)) * height);
  return map;
}

function contactMap() {
  const surface = document.createElement('canvas');
  const c = surface.getContext('2d');
  surface.width = surface.height = 128;
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, '#0d0b09e0');
  g.addColorStop(.55, '#17130fa3');
  g.addColorStop(1, '#221b1200');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(surface);
}

export class Camera {
  constructor(c) {
    this.c = c;
    this.sprites = new Map();
    this.disc = new T.CircleGeometry(.5, 16);
    this.scene = new T.Scene();
    this.lens = new T.PerspectiveCamera(Math.atan(H / (2 * focal)) * 360 / Math.PI, W / H, .1, 120);
    const surface = document.createElement('canvas');
    const context = surface.getContext('webgl2', { powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL 2 is required. Enable graphics acceleration or try another browser, then reload.');
    this.gl = new T.WebGLRenderer({ canvas: surface, context });
    const ext = context.getExtension('WEBGL_debug_renderer_info');
    const software = ext && /swiftshader|llvmpipe/i.test(context.getParameter(ext.UNMASKED_RENDERER_WEBGL));
    const resize = () => {
      const width = software ? 528 : Math.min(1920, Math.ceil(c.canvas.clientWidth * devicePixelRatio));
      this.gl.setSize(width, Math.round(width * H / W), false);
    };
    resize();
    new ResizeObserver(resize).observe(c.canvas);
    const canvas = this.gl.domElement;
    canvas.className = 'world';
    c.canvas.before(canvas);
    this.skies = ['port', 'refinery', 'fortress'].map(name => texture(name));
    for (const sky of this.skies) {
      sky.repeat.set(.91, .69);
      sky.offset.set(.045, .025);
    }
    this.scene.fog = new T.FogExp2(0xdfc8a5, .026);
    const sun = this.sun = new T.DirectionalLight(0xffdfa8, 2.1);
    sun.position.set(9, 8, -5);
    this.skyLight = new T.HemisphereLight(0xfffff6, 0x927757, 1.4);
    this.scene.add(sun, sun.target, this.skyLight);
    const rim = new T.DirectionalLight(0xc4dcff, 1.15);
    rim.position.set(-5, 4, 2);
    this.scene.add(rim);
    if (!software) {
      this.gl.shadowMap.enabled = true;
      this.gl.shadowMap.type = T.PCFShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 46 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = .018;
    }
    const sand = texture('ground');
    sand.wrapS = sand.wrapT = T.RepeatWrapping;
    sand.repeat.set(4, 12);
    const road = new T.Mesh(new T.PlaneGeometry(32, 96), new T.MeshLambertMaterial({ map: sand }));
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.scene.add(road);
    this.road = road;
    this.blocks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 256);
    this.blocks.frustumCulled = false;
    this.scene.add(this.blocks);
    this.dummy = new T.Object3D();
    this.tint = new T.Color();
    this.point = new T.Vector3();
    const armor = texture('armor');
    this.tanks = [0, 1].map(() => new Rook(this.scene, armor, software));
    this.contact = contactMap();
    this.props = new Map();
    this.tile = new T.PlaneGeometry();
    this.crate = new T.BoxGeometry();
    this.rings = new T.InstancedMesh(new T.RingGeometry(2.12, 2.25, 48), new T.MeshBasicMaterial(), 32);
    this.rings.frustumCulled = false;
    this.scene.add(this.rings);
  }

  follow(game) {
    const p = game.p;
    this.x = p.x * .88 + (p.ride ? 1.35 : .94);
    this.y = (p.ride ? 3.85 : 2.4) + p.y * .38;
    this.z = p.z - (p.ride ? 8.45 : 4.55);
    this.horizon = 203 + Math.round(game.shake * (Math.random() - .5));
    this.lens.position.set(this.x, this.y, -this.z);
    this.lens.setViewOffset(W, H, 0, H / 2 - this.horizon, W, H);
    this.lens.updateMatrixWorld();
    this.road.position.z = -Math.floor(this.z / 8) * 8 - 48;
    this.sun.target.position.set(p.x, 0, -p.z - 4);
    this.sun.position.set(p.x + 13.5, 12, -p.z - 11.5);
    const i = game.index;
    this.scene.background = this.skies[i];
    this.scene.background.offset.x = .045 + this.x * .004;
    this.scene.fog.color.set([0xdfc8a5, 0xf0a664, 0x3b5065][i]);
    this.sun.color.set([0xffdfa8, 0xff8c47, 0xa6caff][i]);
    this.skyLight.color.set([0xfffff6, 0xffcfa2, 0x92a6c5][i]);
    this.road.material.color.set([0xffffff, 0xe8b490, 0x627190][i]);
    this.blocks.count = 0;
    for (const pool of this.sprites.values()) {
      for (let i = 0; i < pool.count; i++) pool.meshes[i].visible = false;
      pool.count = 0;
    }
    this.rings.count = 0;
    for (const mesh of this.props.values()) mesh.count = 0;
    this.tanks.forEach((tank, index) => {
      const t = game.tanks[index];
      const active = t && t.armor && (p.ride === t || t.z > p.z - 2.5 && t.z < p.z + 46);
      tank.update(game, t, !!active);
      if (active && p.ride === t) this.muzzle = tank.muzzle.position.clone().applyMatrix4(tank.gun.matrixWorld);
      if (active) this.contactAt(p.ride === t ? p.x : t.x, p.ride === t ? p.z : t.z, 6, 5.4);
    });
  }

  prop(sheet, frame, x, y, z, w, h, flip = false) {
    const key = sheet + frame;
    const shadow = sheet === 'shadow', crate = sheet === 'crate';
    if (!this.props.has(key)) {
      const map = shadow ? this.contact : atlas(crate ? 'props' : sheet, frame);
      const material = crate ? new T.MeshLambertMaterial({ map }) :
        new T.MeshBasicMaterial({ map, transparent: shadow, alphaTest: shadow ? 0 : .43,
          side: T.DoubleSide, depthWrite: !shadow });
      const mesh = new T.InstancedMesh(crate ? this.crate : this.tile, material, 128);
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = crate;
      mesh.count = 0;
      this.scene.add(mesh);
      this.props.set(key, mesh);
    }
    const mesh = this.props.get(key);
    const d = this.dummy;
    d.rotation.set(shadow ? -Math.PI / 2 : 0, flip ? Math.PI : 0, 0);
    d.position.set(x, shadow ? .015 : y + h / 2, -z);
    d.scale.set(w, h, crate ? w : 1);
    d.updateMatrix();
    mesh.setMatrixAt(mesh.count++, d.matrix);
    d.rotation.set(0, 0, 0);
  }

  contactAt(x, z, w, h) {
    this.prop('shadow', 0, x - w * .08, 0, z, w, h);
  }

  strike(h, p) {
    const color = h.life % 16 < 8 ? '#f53916' : '#ffbd4f';
    if (h.lane !== undefined) {
      for (const side of [-1, 1]) {
        const edge = h.lane + side * 1.65;
        this.box(edge, .035, p.z, .12, .02, 32, '#71ffad');
        for (let x = edge + side * .4; Math.abs(x) < 7.45; x += side * .85) {
          this.box(x, .026, p.z, .13, .02, 32, color);
        }
      }
      return;
    }
    const d = this.dummy, i = this.rings.count++;
    d.position.set(h.x, .04, -h.z);
    d.scale.setScalar(1);
    d.rotation.x = -Math.PI / 2;
    d.updateMatrix();
    this.rings.setMatrixAt(i, d.matrix);
    this.rings.setColorAt(i, this.tint.set(color));
    d.rotation.x = 0;
  }

  box(x, y, z, w, h, d, color) {
    const m = this.dummy, i = this.blocks.count++;
    m.position.set(x, y, -z);
    m.scale.set(w, h, d);
    m.updateMatrix();
    this.blocks.setMatrixAt(i, m.matrix);
    this.blocks.setColorAt(i, this.tint.set(color));
  }

  project(x, y, z) {
    const a = this.point.set(x, y, -Math.max(z, this.z + .12)).project(this.lens);
    return { x: W * (1 + a.x) / 2, y: H * (1 - a.y) / 2, scale: focal / Math.max(.12, z - this.z) };
  }

  flush() {
    this.rings.visible = this.rings.count > 0;
    if (this.rings.visible) {
      this.rings.instanceMatrix.needsUpdate = true;
      this.rings.instanceColor.needsUpdate = true;
    }
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.instanceColor.needsUpdate = true;
    for (const mesh of this.props.values()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
    this.gl.render(this.scene, this.lens);
  }

  // Transparent world layers read the tank and cover depth without writing
  // rectangular holes into other sprites. Three sorts them back to front.
  layer(sheet, frame, geometry = this.tile, hidden = false) {
    const key = sheet + frame + (hidden ? '-hidden' : '');
    if (!this.sprites.has(key)) {
      const map = art[sheet] ? atlas(sheet, frame) : null;
      this.sprites.set(key, { map, meshes: [], count: 0 });
    }
    const pool = this.sprites.get(key);
    if (pool.count === pool.meshes.length) {
      const material = new T.MeshBasicMaterial({
        map: pool.map, transparent: true, depthWrite: false, fog: false,
        depthFunc: hidden ? T.GreaterDepth : T.LessEqualDepth,
        side: sheet === 'trail' ? T.DoubleSide : T.FrontSide,
      });
      material.forceSinglePass = true;
      const mesh = new T.Mesh(geometry, material);
      pool.meshes.push(mesh);
      this.scene.add(mesh);
    }
    const mesh = pool.meshes[pool.count++];
    mesh.visible = true;
    return mesh;
  }

  sprite(sheet, frame, x, y, z, w, h, angle = 0, opacity = 1) {
    const depth = z - this.z;
    if (depth < .35 || depth > 80) return;
    const mesh = this.layer(sheet, frame);
    mesh.position.set(x, y, -z);
    mesh.rotation.z = angle;
    mesh.scale.set(w, h, 1);
    mesh.material.opacity = opacity * Math.max(.09, 1 - Math.max(0, depth - 8) * .018);
    return mesh;
  }

  pilot(sheet, frame, ...pose) {
    const body = this.sprite(sheet, frame, ...pose);
    // Only the controlled pilot gets a locator through intervening cover.
    const outline = this.layer(sheet, frame, this.tile, true);
    outline.position.copy(body.position);
    outline.rotation.copy(body.rotation);
    outline.scale.copy(body.scale);
    outline.material.color.setRGB(5, 3, 1);
    outline.material.opacity = .72;
  }

  trail(a, b, color, width, opacity = 1) {
    const mesh = this.layer('trail', color);
    const start = this.project(a.x, a.y, a.z), end = this.project(b.x, b.y, b.z);
    const angle = Math.atan2(start.y - end.y, end.x - start.x);
    // Span the actual depths of both endpoints so cover can hide just part of a tracer.
    mesh.matrixAutoUpdate = false;
    mesh.matrix.set(
      b.x - a.x, -width * Math.sin(angle), 0, (a.x + b.x) / 2,
      b.y - a.y, width * Math.cos(angle), 0, (a.y + b.y) / 2,
      a.z - b.z, 0, 1, -(a.z + b.z) / 2,
      0, 0, 0, 1);
    mesh.matrixWorldNeedsUpdate = true;
    mesh.material.color.set(color);
    mesh.material.opacity = opacity;
  }

  enemyRound(s, diameter) {
    for (const core of [false, true]) {
      const mesh = this.layer('round', core, this.disc);
      mesh.position.set(s.x, s.y, -s.z + (core ? .001 : 0));
      mesh.scale.setScalar(core ? diameter * .6 : diameter);
      mesh.material.color.set(core ? 0xfff0ae : 0xdf3412);
    }
  }

  line(a, b, color, width) {
    const c = this.c;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }

}
