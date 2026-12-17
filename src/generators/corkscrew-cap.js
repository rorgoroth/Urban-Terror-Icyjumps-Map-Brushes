// Port of CorkscrewCapGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

const OFFSET_FUDGE_FACTOR = 0.95;
const OFFSET_NUDGE_INCREMENT = 0.1;
// The Java relied on its 4 s watchdog if the nudge loop never succeeded
// ("Possible infinite loop if first slice 0 angle."); here it is capped.
const MAX_NUDGES = 5000000;

const sub = (a, b) => new Point3D(a.x - b.x, a.y - b.y, a.z - b.z);
const cross = (a, b) => new Point3D(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const lenFromOrigin = (a) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);

function sufficientOffset(base, ptA, ptB) {
  base = new Point3D(Math.round(base.x), Math.round(base.y), 0);
  ptA = new Point3D(Math.round(ptA.x), Math.round(ptA.y), 0);
  ptB = new Point3D(Math.round(ptB.x), Math.round(ptB.y), 0);
  const vecA = sub(ptA, base);
  const vecB = sub(ptB, base);
  const xProd = cross(vecA, vecB);
  const xProdLen = lenFromOrigin(xProd);
  const vecALen = lenFromOrigin(vecA);
  return xProdLen / vecALen >= OFFSET_FUDGE_FACTOR;
}

export default {
  id: 'corkscrew-cap',
  javaClass: 'CorkscrewCapGenerator',
  title: 'Corkscrew cap',
  description: 'Solid cap that fills the outer wall of a corkscrew ramp.',
  params: [
    { name: 'outerRadius', type: 'int', default: 256 },
    { name: 'altitude', type: 'int', default: 128 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'outerThickness', type: 'int', default: 16 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.slices;
    const adj = p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE;
    const mesh = Array.from({ length: n + 1 }, () => [null, null]);
    {
      const outer = w.generatePipeCurve(p.outerRadius, n, 0, 0.0, adj);
      const rot = axisRotation(X_AXIS, Math.PI / 2);
      for (let i = 0; i <= n; i++) outer[i] = rot.transform(outer[i]);
      const stepsPerSlice = p.altitude / n;
      for (let i = 0; i <= n; i++) {
        mesh[i][0] = new Point3D(outer[i].x, outer[i].y, outer[i].z + i * stepsPerSlice);
        mesh[i][1] = new Point3D(outer[i].x, outer[i].y, outer[i].z + i * stepsPerSlice - p.outerThickness);
      }
    }
    const offsets = Array.from({ length: n }, () => [null, null]);
    for (let i = 0; i < n; i++) {
      let nudge = 0.0;
      let tries = 0;
      for (;;) {
        const candidate = new Point3D(mesh[i][0].x, mesh[i][0].y + nudge, mesh[i][0].z);
        if (sufficientOffset(mesh[i][0], mesh[i + 1][0], candidate)) {
          offsets[i][0] = candidate;
          offsets[i][1] = new Point3D(mesh[i][1].x, mesh[i][1].y + nudge, mesh[i][1].z);
          break;
        }
        if (++tries > MAX_NUDGES) {
          throw new Error('Could not find a sufficient offset for slice ' + i + '; parameters are probably unsuitable.');
        }
        nudge += OFFSET_NUDGE_INCREMENT;
      }
    }
    const f = (a, b, c) => w.writeFace(a, b, c);
    const px = (pt) => new Point3D(pt.x + 1, pt.y, pt.z);
    w.startMap();
    w.startBrush();
    f(mesh[0][1], mesh[0][0], px(mesh[0][0]));
    f(px(mesh[0][1]), px(mesh[0][0]), new Point3D(mesh[0][0].x + 1, mesh[0][0].y + 1, mesh[0][0].z));
    f(new Point3D(mesh[0][0].x + 1, mesh[0][0].y + 1, mesh[0][0].z), offsets[0][0], offsets[0][1]);
    f(mesh[0][0], mesh[0][1], offsets[0][1]);
    f(px(mesh[0][0]), mesh[0][0], offsets[0][0]);
    f(offsets[0][1], mesh[0][1], px(mesh[0][1]));
    w.endBrush();
    for (let i = 0; i < n - 1; i++) {
      w.startBrush();
      f(mesh[i][1], mesh[i][0], offsets[i][0]);
      f(offsets[i][1], offsets[i][0], offsets[i + 1][0]);
      f(offsets[i + 1][0], mesh[i + 1][0], mesh[i + 1][1]);
      f(mesh[i + 1][0], mesh[i][0], mesh[i][1]);
      f(mesh[i][0], mesh[i + 1][0], offsets[i + 1][0]);
      f(offsets[i + 1][1], mesh[i + 1][1], mesh[i][1]);
      w.endBrush();
    }
    w.startBrush();
    f(mesh[n - 1][1], mesh[n - 1][0], offsets[n - 1][0]);
    f(mesh[n][0], mesh[n - 1][0], mesh[n - 1][1]);
    f(offsets[n - 1][0], mesh[n][0], mesh[n][1]);
    f(offsets[n - 1][0], mesh[n - 1][0], mesh[n][0]);
    f(offsets[n - 1][1], mesh[n][1], mesh[n - 1][1]);
    w.endBrush();
    w.endMap();
    return w;
  },
};
