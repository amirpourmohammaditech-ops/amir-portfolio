// The four builds, in millimetres estimated from the photos, demo videos and CAD images.
// x = forward, y = up, z = sideways. To use real CAD, load a GLB into the matching part instead.
import {
  Group, InstancedMesh, BoxGeometry, CylinderGeometry, ExtrudeGeometry,
  Shape, Path, Matrix4, Quaternion, Euler, Vector3,
} from '../vendor/three.custom.min.js';

const ORANGE = '#F05A1E', BLACK = '#23282B', DARK = '#14181A', STEEL = '#B9C1C4', WHITE = '#E9E7E0', YELLOW = '#F2BE22';
const PLASTIC = '#2B3236', TEAL = '#0C6B6E', ELEGOO = '#1B2226';
const TURN_X = [0, 0, Math.PI / 2], TURN_Z = [Math.PI / 2, 0, 0];

const box = (x, y, z) => new BoxGeometry(x, y, z);
const rod = (r, h, n = 28) => new CylinderGeometry(r, r, h, n);
// flat outline in x/z, extruded upwards by h
const slab = (shape, h) => new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(Math.PI / 2).translate(0, h, 0);
const outline = (...points) => { const s = new Shape(); s.moveTo(...points[0]); points.slice(1).forEach((p) => s.lineTo(...p)); s.closePath(); return s; };
const hole = (shape, x, z, r) => { const h = new Path(); h.absarc(x, z, r, 0, Math.PI * 2, true); shape.holes.push(h); };

/* ---- Shared components ---- */
function motor(k, into, s, { yellow, encoder }) {
  const at = { into };
  k.add('motors', box(37, 22, 18), yellow ? YELLOW : DARK, [-15, 33, s * 50], at);
  k.add('motors', rod(10.5, 26), yellow ? STEEL : BLACK, [16.5, 33, s * 50], { ...at, rot: TURN_X, rough: 0.35 });
  if (encoder) {
    k.add('motors', box(16, 9, 0.6), STEEL, [16, 33, s * 60.4], { ...at, edges: false });
    k.add('motors', rod(12, 3), '#1F4B3A', [31, 33, s * 50], { ...at, rot: TURN_X });
    k.add('motors', box(5, 7, 12), WHITE, [35, 33, s * 50], at);
  } else k.add('motors', rod(8, 4), BLACK, [31, 33, s * 50], { ...at, rot: TURN_X });
  k.add('motors', rod(2.7, 20, 16), WHITE, [-22, 33, s * 66], { ...at, rot: TURN_Z });
}

function wheel(k, into, s) {
  const w = { into }, z = s * 84;
  const ring = (outer, inner, depth) => {
    const shape = new Shape();
    shape.absarc(0, 0, outer, 0, Math.PI * 2);
    hole(shape, 0, 0, inner);
    return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 });
  };
  k.add('wheels', ring(31, 24.5, 26), DARK, [-22, 33, z - 13], { ...w, rough: 0.95 });
  k.add('wheels', ring(24.5, 21, 22), YELLOW, [-22, 33, z - 11], w);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.add('wheels', box(20, 6, 4), YELLOW, [-22 + Math.cos(a) * 12, 33 + Math.sin(a) * 12, z + s * 5], { ...w, rot: [0, 0, a] });
  }
  k.add('wheels', rod(6, 18, 20), YELLOW, [-22, 33, z], { ...w, rot: TURN_Z });
  const lugs = new InstancedMesh(box(6, 3, 12.5), k.paint('wheels', DARK, 0.95), 48);
  const m = new Matrix4(), q = new Quaternion();
  for (let i = 0; i < 48; i++) {
    const a = (Math.floor(i / 2) / 24) * Math.PI * 2, half = i % 2 ? 1 : -1;
    q.setFromEuler(new Euler(0, 0, a - Math.PI / 2)).multiply(new Quaternion().setFromEuler(new Euler(0, half * 0.45, 0)));
    m.compose(new Vector3(-22 + Math.cos(a) * 31.4, 33 + Math.sin(a) * 31.4, z + half * 6.6), q, new Vector3(1, 1, 1));
    lugs.setMatrixAt(i, m);
  }
  lugs.castShadow = true;
  lugs.frustumCulled = false;
  into.add(lugs);
}

function uno(k, color, [x, y, z] = [0, 0, 0]) {
  const at = new Group();
  at.position.set(x, y, z);
  k.group('uno').add(at);
  const add = (geometry, paint, pos, o) => k.add('uno', geometry, paint, pos, { ...o, into: at });
  add(box(53.4, 1.6, 68.6), color, [58, 38, 0]);
  add(box(12, 11, 16), STEEL, [70, 44.3, -33], { rough: 0.35, metal: 0.3 });
  add(box(9, 11, 14), DARK, [38, 44.3, -30]);
  add(box(8, 4.5, 35), DARK, [45, 41, 12]);
  add(box(2.6, 8.5, 42), DARK, [82.5, 43, 9]);
  add(box(2.6, 8.5, 36), DARK, [34.2, 43, 14]);
  add(box(4, 3.6, 11), STEEL, [57, 40.6, -10], { rough: 0.3 });
  add(box(7, 1.4, 7), DARK, [66, 39.5, -10]);
  for (const c of [-18, -11]) add(rod(3.2, 5.5, 20), STEEL, [47, 41.5, c - 2], { rough: 0.35 });
  for (let i = 0; i < 6; i++) add(box(0.8, 7, 0.8), STEEL, [56 + (i % 2) * 2.5, 42, 29 + Math.floor(i / 2) * 2.2], { edges: false });
}

function driver(k, [x, y, z], pins = 'below') {
  k.add('driver', box(20, 1.6, 20), '#B4232B', [x, y, z]);
  k.add('driver', box(7, 1.8, 7), DARK, [x, y + 1.6, z]);
  for (const d of [-8, 8]) k.add('driver', box(2.4, 8, 20), DARK, [x + d, y + (pins === 'below' ? -4 : 4), z]);
}

function pushButton(k, [x, y, z], cap) {
  k.add('button', box(17, 1.6, 20), '#1D5AA0', [x, y, z]);
  k.add('button', box(12, 5, 12), DARK, [x, y + 3, z]);
  k.add('button', rod(5.6, 6), cap, [x, y + 8.5, z]);
}

function pits(k, rows, columns, place) {
  const mesh = new InstancedMesh(box(1.1, 0.4, 1.1), k.paint('breadboard', '#5B5F60'), rows * columns);
  for (let i = 0; i < rows * columns; i++) mesh.setMatrixAt(i, new Matrix4().makeTranslation(...place(i % columns, Math.floor(i / columns))));
  k.group('breadboard').add(mesh);
}
function rail(k, [x, y, z]) {
  k.add('breadboard', box(10, 8.5, 80), WHITE, [x, y, z]);
  pits(k, 25, 2, (c, r) => [x + (c ? 1.4 : -1.4), y + 4.25, z - 36 + r * 3]);
}

// Both v2 builds share this printed body
function v2Body(k, guide) {
  k.add('chassis', slab(outline([-54, -64], [0, -64], [0, -36.5], [90, -36.5], [90, 36.5], [0, 36.5], [0, 64], [-54, 64]), 3), ORANGE, [0, 20, 0]);
  if (guide) {
    const arms = new Shape();
    arms.moveTo(87, -36.5); arms.lineTo(136, -36.5); arms.lineTo(136, -32.5); arms.lineTo(122, -32.5);
    arms.absarc(122, 0, 32.5, -Math.PI / 2, Math.PI / 2, true);
    arms.lineTo(136, 32.5); arms.lineTo(136, 36.5); arms.lineTo(87, 36.5); arms.closePath();
    k.add('chassis', slab(arms, 24), ORANGE, [0, 20, 0]);
  } else k.add('chassis', box(3, 24, 73), ORANGE, [91.5, 32, 0]);
  k.add('chassis', box(90, 21, 3), ORANGE, [45, 33.5, 35]);
  k.add('chassis', box(90, 21, 3), ORANGE, [45, 33.5, -35]);
  for (const s of [-1, 1]) {
    // bracket with an open slot for the axle
    const bracket = new Shape();
    bracket.moveTo(-17, 0); bracket.lineTo(17, 0); bracket.lineTo(17, 22); bracket.lineTo(6, 22); bracket.lineTo(6, 12);
    bracket.absarc(0, 12, 6, 0, Math.PI, true); bracket.lineTo(-6, 22); bracket.lineTo(-17, 22); bracket.closePath();
    k.add('chassis', new ExtrudeGeometry(bracket, { depth: 3, bevelEnabled: false }), ORANGE, [-22, 23, s * 62 - 1.5]);
  }
  const lid = outline([-56, -66], [2, -66], [2, 66], [-56, 66]);
  for (const z of [-59, 59]) hole(lid, -49, z, 2.6);
  k.add('deck', slab(lid, 3), ORANGE, [0, 47, 0]);
  k.add('deck', box(2.5, 14, 132), ORANGE, [-54.75, 40, 0]);
  k.add('deck', box(2.5, 5, 132), ORANGE, [0.75, 44.5, 0]);

  k.add('battery', box(50, 4, 66), DARK, [-27, 25, 0]);
  for (const x of [-51, -3]) k.add('battery', box(2, 14, 66), DARK, [x, 32, 0]);
  for (let i = 0; i < 4; i++) {
    const z = -24 + i * 16;
    k.add('battery', rod(7, 45), i % 2 ? '#2E6272' : '#35393B', [-27, 34, z], { rot: TURN_X, rough: 0.4 });
    k.add('battery', rod(2.6, 2, 14), STEEL, [-27 + (i % 2 ? 23.4 : -23.4), 34, z], { rot: TURN_X, edges: false });
  }
  for (const s of [-1, 1]) {
    motor(k, k.slide('motors', s, 26), s, { encoder: true });
    wheel(k, k.slide('wheels', s, 62), s);
  }
  rail(k, [-10, 54.25, 0]);
  driver(k, [16, 50, 0]);
}

/* ---- The builds ----
   parts: name, detail, label side, exploded offset, label anchor.
   order: when each part starts to move, and for how long. */
export const MODELS = {
  rt2: {
    name: 'Robot Tour v2',
    tall: [150, 330], wide: [270, 400], aim: [30, 108],
    parts: {
      chassis: ['Chassis', '3D-printed, with front guide', 'right', [0, 0, 0], [122, 34, 34]],
      battery: ['Battery pack', '8 AA', 'left', [0, 46, 0], [-50, 34, 20]],
      motors: ['TT gear motors', 'With encoders', 'right', [0, 0, 0], [26, 33, 48]],
      wheels: ['Wheels', '', 'left', [0, 0, 0], [-22, 33, -92]],
      uno: ['Arduino Uno', 'Elegoo', 'right', [14, 74, 0], [70, 44, 24]],
      deck: ['Chassis cover', '3D-printed', 'left', [0, 96, 0], [-40, 50, -50]],
      driver: ['TB6612FNG', 'Motor driver', 'right', [10, 142, 0], [16, 54, 6]],
      breadboard: ['Breadboard', '', 'left', [0, 142, 0], [-10, 60, -34]],
      bno: ['BNO055', 'Orientation sensor', 'right', [-12, 166, 0], [-34, 54, 6]],
      button: ['Push button', 'Start and control', 'left', [-4, 166, -6], [-20, 64, -54]],
    },
    order: [['button', 1.9], ['bno', 2.3], ['driver', 2.8], ['breadboard', 3.2], ['deck', 3.9], ['uno', 4.6], ['battery', 5.2], ['wheels', 5.9], ['motors', 6.5], ['chassis', 7.2, 1]],
    build(k) {
      v2Body(k, true);
      uno(k, ELEGOO);
      k.add('bno', box(13, 1.6, 20), '#1C4C8C', [-34, 51, 0]);
      k.add('bno', box(4, 1.3, 5.2), DARK, [-34, 52.4, 0]);
      k.add('bno', box(2.4, 6, 15), DARK, [-38.5, 54, 0]);
      pushButton(k, [-20, 51, -52], '#D92F2A');
    },
  },

  ev2: {
    name: 'Electric Vehicle v2',
    tall: [150, 330], wide: [250, 390], aim: [30, 108],
    parts: {
      chassis: ['Chassis', '3D-printed box', 'right', [0, 0, 0], [92, 34, 24]],
      battery: ['Battery pack', '8 AA', 'left', [0, 46, 0], [-50, 34, 20]],
      motors: ['TT gear motors', 'With encoders', 'right', [0, 0, 0], [26, 33, 48]],
      wheels: ['Wheels', '', 'left', [0, 0, 0], [-22, 33, -92]],
      uno: ['Arduino Uno', '', 'right', [14, 74, 0], [70, 44, 24]],
      deck: ['Chassis cover', '3D-printed', 'left', [0, 96, 0], [-40, 50, -50]],
      driver: ['TB6612FNG', 'Motor driver', 'right', [10, 142, 0], [16, 54, 6]],
      breadboard: ['Breadboard', '', 'left', [0, 142, 0], [-10, 60, -34]],
      button: ['Push button', '', 'left', [-4, 166, -6], [-20, 64, -54]],
    },
    order: [['button', 1.9], ['driver', 2.5], ['breadboard', 3], ['deck', 3.8], ['uno', 4.5], ['battery', 5.2], ['wheels', 5.9], ['motors', 6.5], ['chassis', 7.2, 1]],
    build(k) {
      v2Body(k, false);
      uno(k, TEAL);
      pushButton(k, [-20, 51, -52], '#1FA45A');
    },
  },

  rt1: {
    name: 'Robot Tour v1',
    tall: [160, 335], wide: [290, 500], aim: [30, 108], edge: 0.34,
    parts: {
      base: ['Base plate', 'Designed in CAD', 'right', [0, 0, 0], [122, 26, 40]],
      battery: ['Battery pack', 'In its own enclosure', 'right', [34, 40, 0], [110, 44, 30]],
      motors: ['TT gear motors', 'No encoders', 'left', [0, 0, 0], [-20, 34, 62]],
      wheels: ['Wheels', '', 'left', [0, 0, 0], [10, 33, -104]],
      posts: ['Standoffs', '', 'left', [0, 40, 0], [-64, 48, 24]],
      deck: ['Top deck', '', 'left', [0, 84, 0], [-60, 53, 40]],
      uno: ['Arduino Uno', '', 'right', [16, 122, 0], [44, 60, 24]],
      breadboard: ['Breadboard', '', 'left', [-10, 122, 0], [-50, 62, 0]],
      driver: ['TB6612FNG', 'Motor driver', 'right', [-6, 160, 0], [-26, 72, -14]],
      imu: ['GY-521', 'Motion sensor', 'left', [-14, 150, 16], [-24, 56, 58]],
      button: ['Push button', '', 'left', [-4, 164, -14], [-16, 66, -60]],
    },
    order: [['button', 1.9], ['imu', 2.3], ['driver', 2.7], ['breadboard', 3.3], ['uno', 3.8], ['deck', 4.5], ['posts', 5.1], ['battery', 5.6], ['wheels', 6.1], ['motors', 6.6], ['base', 7.2, 1]],
    build(k) {
      const posts = [[38, 62], [38, -62], [-64, 24], [-64, -24]];
      // round plate with a square tray, as in the CAD image
      const plate = new Shape();
      const a = Math.asin(56 / 78);
      plate.absarc(0, 0, 78, a, Math.PI * 2 - a, false);
      plate.lineTo(126, -56); plate.lineTo(126, 56); plate.closePath();
      posts.forEach(([x, z]) => hole(plate, x, z, 3.4));
      k.add('base', slab(plate, 3), PLASTIC, [0, 18, 0]);
      for (const s of [-1, 1]) k.add('base', box(72, 20, 2.6), PLASTIC, [90, 31, s * 54.7]);
      k.add('base', box(2.6, 20, 56), PLASTIC, [124.7, 31, -28]);

      k.add('battery', box(72, 20, 104), '#1A1F22', [87, 31.5, 0], { rough: 0.45 });
      k.add('battery', box(66, 1.2, 96), BLACK, [87, 42, 0], { rough: 0.35 });
      k.add('battery', box(6, 3, 9), DARK, [64, 43, -38]);

      const deck = new Shape();
      deck.absarc(0, 0, 78, 0, Math.PI * 2);
      posts.forEach(([x, z]) => hole(deck, x, z, 3.4));
      k.add('deck', slab(deck, 3), PLASTIC, [0, 50, 0]);
      for (const [x, z] of posts) {
        k.add('posts', rod(3, 46, 16), '#39444A', [x, 42, z]);
        for (let i = 0; i < 4; i++) k.add('posts', rod(3.7, 1.2, 16), '#39444A', [x, 56 + i * 2.6, z], { edges: false });
      }

      for (const s of [-1, 1]) {
        // motors face the other way on this build
        const flipped = new Group();
        flipped.rotation.y = Math.PI;
        flipped.position.set(-12, 0, s * 12);
        k.slide('motors', s, 24).add(flipped);
        motor(k, flipped, -s, { yellow: true });
        const w = new Group();
        w.position.set(32, 0, s * 14);
        k.slide('wheels', s, 60).add(w);
        wheel(k, w, s);
      }

      uno(k, ELEGOO, [-32, 16.5, 0]);
      k.add('breadboard', box(52, 8.5, 82), WHITE, [-31, 57.5, 0]);
      k.add('breadboard', box(2.4, 0.5, 78), '#C9C6BC', [-31, 61.8, 0], { edges: false });
      pits(k, 24, 10, (c, r) => [-31 + (c < 5 ? -20 + c * 3.4 : 6 + (c - 5) * 3.4), 61.75, -36 + r * 3.1]);
      driver(k, [-26, 68, -14]);
      k.add('imu', box(16, 1.6, 21), '#1C4C8C', [-20, 54, 58]);
      k.add('imu', box(4, 1.2, 4), DARK, [-20, 55.4, 58]);
      k.add('imu', box(2.4, 7, 20), DARK, [-26, 58, 58]);
      pushButton(k, [-16, 54, -58], '#F0D01C');
    },
  },

  ev1: {
    name: 'Electric Vehicle v1',
    tall: [140, 310], wide: [230, 380], aim: [32, 100], edge: 0.34,
    parts: {
      frame: ['Frame', 'With motor bracket', 'right', [0, 0, 0], [78, 47, 20]],
      motors: ['TT gear motors', '', 'right', [0, 0, 0], [-20, 33, 34]],
      wheels: ['Wheels', '', 'left', [0, 0, 0], [-46, 33, -64]],
      battery: ['Battery pack', '8 AA', 'left', [-22, 62, 0], [-70, 62, 10]],
      uno: ['Arduino Uno', '', 'right', [22, 78, 0], [70, 58, 24]],
      breadboard: ['Breadboard', '', 'left', [0, 112, 0], [2, 57, -34]],
      driver: ['TB6612FNG', 'Motor driver', 'right', [6, 142, 0], [14, 66, 24]],
      button: ['Push button', '', 'left', [4, 142, -6], [15, 62, -26]],
    },
    order: [['button', 1.9], ['driver', 2.5], ['breadboard', 3.2], ['uno', 4], ['battery', 4.8], ['wheels', 5.6], ['motors', 6.3], ['frame', 7.1, 1]],
    build(k) {
      const frame = outline([-80, -31], [82, -31], [82, 31], [-80, 31]);
      for (const [from, to] of [[-68, -14], [30, 72]]) {
        const gap = new Path();
        gap.moveTo(from, -20); gap.lineTo(from, 20); gap.lineTo(to, 20); gap.lineTo(to, -20); gap.closePath();
        frame.holes.push(gap);
      }
      k.add('frame', slab(frame, 4), PLASTIC, [0, 45, 0]);
      for (const x of [-66, -34]) k.add('frame', box(3, 22, 22), PLASTIC, [x, 34, 0]);

      k.add('battery', box(70, 20, 68), '#1A1F22', [-43, 59.2, 0], { rough: 0.45 });
      k.add('battery', box(66, 1.2, 64), BLACK, [-43, 69.6, 0], { rough: 0.35 });
      k.add('battery', rod(2, 0.8, 16), DARK, [-26, 70.4, -26], { edges: false });

      rail(k, [0, 53.4, 0]);
      driver(k, [15, 58, 21]);
      k.add('button', box(18, 2, 24), WHITE, [15, 50.2, -21]);
      pushButton(k, [15, 52, -21], '#1E6FD0');
      uno(k, TEAL, [-4, 13, 0]);

      for (const s of [-1, 1]) {
        const m = new Group();
        m.position.set(-24, 0, -s * 28);
        k.slide('motors', s, 22).add(m);
        motor(k, m, s, { yellow: true });
        const w = new Group();
        w.position.set(-24, 0, -s * 34);
        k.slide('wheels', s, 60).add(w);
        wheel(k, w, s);
      }
    },
  },
};
