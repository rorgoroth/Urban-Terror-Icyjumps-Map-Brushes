// Port of CylinderShinglesGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, axisRotation } from '../math.js';
import {
  MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS,
  SHINGLES_TYPE_RAMP_SQTOP, SHINGLES_TYPE_RAMP_TRITOP,
} from '../map.js';

export default {
  id: 'cylinder-shingles',
  javaClass: 'CylinderShinglesGenerator',
  title: 'Cylinder shingles',
  description: 'Shingle brushes that smooth the stepped surface of a cylinder (type 0 = cylinder, 1 = ramp with square top, 2 = ramp with triangular top).',
  params: [
    { name: 'radius', type: 'int', default: 128 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'height', type: 'int', default: 64 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'shinglesType', type: 'int', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const { slices, height } = p;
    const curve = w.generatePipeCurve(p.radius, slices, 0, 0.0,
      p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE);
    const rot = axisRotation(X_AXIS, Math.PI / 2);
    for (let i = 0; i <= slices; i++) curve[i] = rot.transform(curve[i]);
    const half = Math.trunc(slices / 2);
    const left = (c) => new Point3D(c.x - 1, c.y, c.z);
    w.startMap();
    if (p.shinglesType === SHINGLES_TYPE_RAMP_SQTOP) {
      w.quadPrism('z', -height, curve[0], left(curve[0]), left(curve[1]), curve[1]);
      for (let i = 1; i < slices; i++) {
        if (curve[i].y >= curve[i + 1].y) continue;
        w.triPrism('z', -height, curve[i], left(curve[i + 1]), curve[i + 1], false);
      }
    } else if (p.shinglesType === SHINGLES_TYPE_RAMP_TRITOP) {
      for (let i = 0; i < slices; i++) {
        if (curve[i].y >= curve[i + 1].y) continue;
        w.triPrism('z', -height, curve[i], left(curve[i + 1]), curve[i + 1], false);
      }
    } else {
      for (let i = 0; i < half; i++) {
        w.triPrism('z', -height, curve[i], left(curve[i + 1]), curve[i + 1], false);
      }
      for (let i = half; i < slices; i++) {
        w.triPrism('z', -height, curve[i],
          new Point3D(curve[i + 1].x, curve[i + 1].y - 1, curve[i + 1].z), curve[i + 1], false);
      }
    }
    w.endMap();
    return w;
  },
};
