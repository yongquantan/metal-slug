import * as T from './vendor/three.mjs';

const olive = 0xa5afa1, light = 0xe2dab9, dark = 0x48545a, rubber = 0x302e2d;
const steel = 0x938777, brass = 0xeeb657, trim = 0xf27939;
const pi = Math.PI;

function joint(parent, x, y, z) {
  const pivot = new T.Object3D();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  return pivot;
}

// Rook: a sprung belly, independently tracking head and recoiling barrel.
// Group joints drive three instance batches regardless of the number of plates.
export class Rook {
  constructor(scene, map, software) {
    const material = software
      ? new T.MeshPhongMaterial({ map, shininess: 21, specular: 0x877a65 })
      : new T.MeshStandardMaterial({ map, roughness: .51, metalness: .27, bumpMap: map, bumpScale: .018 });
    this.parts = [];
    const batch = (geometry, count) => {
      const mesh = new T.InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    };
    const cube = batch(new T.BoxGeometry(), 128);
    const orb = batch(new T.SphereGeometry(.5, software ? 16 : 40, software ? 10 : 24), 32);
    const drum = batch(new T.CylinderGeometry(.5, .5, 1, software ? 12 : 24), 144);
    this.batches = [cube, orb, drum];
    const part = (parent, mesh, color, x, y, z, w, h, d, rx = 0, rz = 0) => {
      const piece = joint(parent, x, y, z);
      piece.scale.set(w, h, d);
      piece.rotation.set(rx, 0, rz);
      const i = mesh.count++;
      mesh.setColorAt(i, new T.Color(color));
      this.parts.push({ piece, mesh, i });
    };
    const root = this.root = new T.Object3D();
    const hull = this.hull = joint(root, 0, 0, 0);
    this.wheels = [];
    for (const s of [-1, 1]) {
      const x = s * 1.03;
      part(root, cube, rubber, x, .47, 0, .61, .82, 2.24);
      for (let j = -1; j <= 1; j++) {
        const hub = joint(root, x, .47, j * 1.03);
        this.wheels.push(hub);
        part(hub, drum, rubber, 0, 0, 0, .94, .63, .94, 0, pi / 2);
        part(hub, drum, steel, s * .325, 0, 0, .73, .04, .73, 0, pi / 2);
        part(hub, drum, dark, s * .35, 0, 0, .58, .06, .58, 0, pi / 2);
        part(hub, drum, light, s * .38, 0, 0, .32, .03, .32, 0, pi / 2);
        part(hub, drum, brass, s * .4, 0, 0, .24, .08, .24, 0, pi / 2);
        for (let k = 0; k < 5; k++) {
          const a = k * 2 * pi / 5;
          part(hub, drum, light, s * .39, .22 * Math.sin(a), .22 * Math.cos(a), .081, .04, .081, 0, pi / 2);
        }
      }
      for (let j = -5; j <= 5; j++) {
        part(root, cube, steel, x, .06, j * .23, .69, .1, .15);
      }
      for (const end of [-1,1]) for (let j = -2; j <= 2; j++) {
        const angle = j * .56;
        part(root, cube, 0x3c3b35, x, .49 + .45 * Math.sin(angle), end * (1.03 + .46 * Math.cos(angle)), .69, .19, .09, -end * angle);
      }
      part(hull, orb, olive, x, .95, 0, .84, .48, 3.33);
      part(hull, cube, light, x, .93, 0, .81, .14, 2.44);
      part(hull, orb, dark, x, 1, 1.22, .6, .33, .45);
      part(hull, orb, 0xff3820, x, 1.02, 1.42, .38, .17, .09);
      part(hull, drum, steel, s * .77, 1.36, 1.09, .22, .81, .22);
      part(hull, drum, rubber, s * .77, 1.78, 1.09, .28, .13, .28);
      part(hull, drum, steel, s * .77, 1.86, 1.09, .29, .035, .29);
      part(hull, drum, rubber, s * .77, 1.88, 1.09, .19, .025, .19);
      part(hull, drum, brass, s * .77, 1.58, 1.09, .24, .06, .24);
      part(hull, orb, 0xffd467, x, .96, -1.44, .29, .29, .17);
    }
    part(hull, orb, olive, 0, 1.03, 0, 2.45, 1.42, 3.28);
    part(hull, cube, dark, 0, .83, 1.37, 1.38, .62, .27);
    for (let j = -4; j <= 4; j++) part(hull, cube, steel, j * .134, .87, 1.54, .061, .36, .08);
    part(hull, drum, dark, 0, 1.48, 0, 1.92, .29, 1.92);
    part(hull, drum, trim, 0, 1.6, 0, 1.91, .08, 1.91);
    const head = this.head = joint(hull, 0, 1.58, 0);
    part(head, orb, olive, 0, .41, 0, 2.2, 1.48, 2.02);
    part(head, drum, dark, 0, .31, 0, 2.19, .095, 2.04);
    part(head, drum, steel, 0, .34, 0, 2.21, .034, 2.06);
    for (let j = 0; j < 16; j++) {
      const a = j * pi / 8;
      part(head, drum, light, 1.08 * Math.sin(a), .32, Math.cos(a), .08, .106, .08);
    }
    part(head, drum, light, 0, 1.12, 0, .87, .14, .87);
    part(head, drum, dark, 0, 1.21, 0, .74, .05, .74);
    part(head, orb, dark, 0, .66, .81, 1.13, .31, .37);
    for (const side of [-1, 1]) {
      part(head, orb, 0xffb037, side * .24, .67, .969, .3, .12, .09);
      part(head, drum, dark, side, .42, 0, .62, .23, .62, 0, pi / 2);
      part(head, drum, trim, side * 1.14, .42, 0, .45, .08, .45, 0, pi / 2);
      part(head, drum, brass, side * 1.19, .42, 0, .22, .06, .22, 0, pi / 2);
      part(head, orb, rubber, side * .45, .65, -.78, .53, .54, .48);
      part(head, orb, 0xffae29, side * .45, .68, -.96, .38, .38, .17);
      part(head, orb, 0xfff4ae, side * .43, .73, -1.03, .17, .17, .08);
    }
    const gun = this.gun = joint(head, 0, .41, -.8);
    this.muzzle = joint(gun, 0, 0, -1.72);
    for (const [z, d, w, color] of [[0,.52,.72,dark],[-.54,1,.46,steel],[-.91,.22,.53,brass],[-1.25,.54,.62,olive],[-1.55,.08,.65,dark],[-1.6,.03,.47,rubber]]) {
      part(gun, drum, color, 0, 0, z, w, d, w, pi / 2);
    }
    this.aerial = joint(head, -.61, .91, .28);
    part(this.aerial, drum, rubber, 0, .61, 0, .031, 1.32, .031);
    part(this.aerial, orb, trim, 0, 1.29, 0, .12, .12, .12);
    part(this.aerial, cube, trim, -.19, 1.14, 0, .39, .17, .04);
  }

  update(game, t, visible) {
    for (const mesh of this.batches) mesh.visible = visible;
    if (!visible) return;
    const { p, tick } = game;
    const riding = p.ride === t, moving = riding && p.walk && p.grounded;
    const x = riding ? p.x : t.x, z = riding ? p.z : t.z;
    this.root.position.set(x, riding ? p.y : 0, -z);
    this.root.rotation.y = riding ? -.19 : -.63;
    const since = tick - p.landed;
    const spring = riding && since < 30 ? Math.sin(since * .44) * Math.exp(-since / 12) : 0;
    const recoil = riding ? Math.max(0, p.reload - 22) / 10 : 0;
    this.hull.position.y = -.36 * spring + (moving ? Math.sin(tick * .43) * .048 : 0);
    this.hull.rotation.x = .17 * spring + .085 * recoil;
    this.hull.rotation.z = moving ? .027 * Math.cos(tick * .28) : 0;
    this.head.rotation.y = riding ? -p.yaw - this.root.rotation.y : -.27;
    this.gun.position.z = -.8 + .41 * recoil;
    this.aerial.rotation.z = .12 + Math.sin(tick * .14) * .1 + spring * .4;
    for (const wheel of this.wheels) {
      wheel.rotation.x = -z * 2.2;
      wheel.position.y = .47 + (moving ? .035 * Math.sin(tick * .42 + wheel.position.z * 2) : 0);
    }
    this.root.updateMatrixWorld();
    for (const { piece, mesh, i } of this.parts) mesh.setMatrixAt(i, piece.matrixWorld);
    for (const mesh of this.batches) mesh.instanceMatrix.needsUpdate = true;
  }
}
