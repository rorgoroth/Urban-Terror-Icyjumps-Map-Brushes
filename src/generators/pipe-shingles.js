// Port of PipeShinglesGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D } from '../math.js';
import {
  MapWriter, ADJUST_FOR_OVERLAPPING_BOWL_CUTS, ADJUST_FOR_OVERLAPPING_PIPE_CUTS,
  SHINGLES_TYPE_RAMP_SQTOP, SHINGLES_TYPE_RAMP_TRITOP,
} from '../map.js';

export default {
  id: 'pipe-shingles',
  javaClass: 'PipeShinglesGenerator',
  title: 'Pipe shingles',
  description: 'Shingle brushes that smooth the stepped surface of a quarter pipe ramp (type 0 = cylinder, 1 = ramp with square top, 2 = ramp with triangular top).',
  params: [
    { name: 'radius', type: 'int', default: 256 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'length', type: 'int', default: 128 },
    { name: 'extrudeTopNSlices', type: 'int', default: 0 },
    { name: 'extrudeRadiusFactor', type: 'float', default: 1 },
    { name: 'adjustForOverlappingPipeCuts', type: 'bool', default: false },
    { name: 'adjustForOverlappingBowlCuts', type: 'bool', default: false },
    { name: 'shinglesType', type: 'int', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const { slices, length } = p;
    let mask = 0;
    if (p.adjustForOverlappingBowlCuts) mask |= ADJUST_FOR_OVERLAPPING_BOWL_CUTS;
    if (p.adjustForOverlappingPipeCuts) mask |= ADJUST_FOR_OVERLAPPING_PIPE_CUTS;
    const curve = w.generatePipeCurve(p.radius, slices, p.extrudeTopNSlices, p.extrudeRadiusFactor, mask);
    const half = Math.trunc(slices / 2);
    const left = (c) => new Point3D(c.x - 1, c.y, c.z); // one unit toward -x
    w.startMap();
    if (p.shinglesType === SHINGLES_TYPE_RAMP_SQTOP) {
      w.quadPrism('y', length, curve[0], curve[1], left(curve[1]), left(curve[0]));
      for (let i = 1; i < slices; i++) {
        if (curve[i].z > curve[i + 1].z) { // avoid degenerate brushes
          w.triPrism('y', length, curve[i], curve[i + 1], left(curve[i + 1]), false);
        }
      }
    } else if (p.shinglesType === SHINGLES_TYPE_RAMP_TRITOP) {
      for (let i = 0; i < slices; i++) {
        if (curve[i].z > curve[i + 1].z) {
          w.triPrism('y', length, curve[i], curve[i + 1], left(curve[i + 1]), false);
        }
      }
    } else { // SHINGLES_TYPE_CYL (any other value)
      for (let i = 0; i < half; i++) {
        w.triPrism('y', length, curve[i], curve[i + 1], left(curve[i + 1]), false);
      }
      for (let i = half; i < slices; i++) {
        w.triPrism('y', length, curve[i], curve[i + 1],
          new Point3D(curve[i + 1].x, curve[i + 1].y, curve[i + 1].z + 1), false);
      }
    }
    w.endMap();
    return w;
  },
};
