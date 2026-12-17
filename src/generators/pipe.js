// Port of PipeGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D } from '../math.js';
import { MapWriter, ADJUST_FOR_OVERLAPPING_BOWL_CUTS, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

export default {
  id: 'pipe',
  javaClass: 'PipeGenerator',
  title: 'Pipe',
  description: 'A quarter pipe ramp (curved profile extruded along its length).',
  params: [
    { name: 'radius', type: 'int', default: 256 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'crossSection', type: 'int', default: 64 },
    { name: 'length', type: 'int', default: 128 },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'extrudeTopNSlices', type: 'int', default: 0 },
    { name: 'extrudeRadiusFactor', type: 'float', default: 1 },
    { name: 'adjustForOverlappingPipeCuts', type: 'bool', default: false },
    { name: 'adjustForOverlappingBowlCuts', type: 'bool', default: false },
  ],
  run(p) {
    const w = new MapWriter();
    const { slices, length, crossSection } = p;
    let mask = 0;
    if (p.adjustForOverlappingBowlCuts) mask |= ADJUST_FOR_OVERLAPPING_BOWL_CUTS;
    if (p.adjustForOverlappingPipeCuts) mask |= ADJUST_FOR_OVERLAPPING_PIPE_CUTS;
    const curve = w.generatePipeCurve(p.radius, slices, p.extrudeTopNSlices, p.extrudeRadiusFactor, mask);
    const half = Math.trunc((slices + 1) / 2);
    w.startMap();
    for (let i = 0; i < slices; i++) {
      let pt1, pt2, pt3, pt4;
      if (!p.overlappingBrushes) {
        pt1 = curve[i];
        pt2 = curve[i + 1];
        pt3 = new Point3D(pt2.x, pt2.y + length, pt2.z);
        pt4 = new Point3D(pt1.x, pt2.y + length, pt1.z);
      } else {
        const r = Math.round;
        const pt1x = r(curve[i].x), pt1z = r(curve[i].z);
        const pt2x = r(curve[i + 1].x), pt2z = r(curve[i + 1].z);
        const y = curve[i].y;
        pt1 = new Point3D(pt1x + (pt1x - pt2x), y, pt1z + (pt1z - pt2z));
        pt2 = new Point3D(pt2x + (pt2x - pt1x), y, pt2z + (pt2z - pt1z));
        pt3 = new Point3D(pt2.x, y + length, pt2.z);
        pt4 = new Point3D(pt1.x, y + length, pt1.z);
      }
      if (i < half) {
        w.quadPrism('x', crossSection, pt1, pt2, pt3, pt4);
      } else {
        w.quadPrism('z', -crossSection, pt1, pt2, pt3, pt4);
        if (i === half && !p.overlappingBrushes) {
          w.quadPrism('z', -crossSection,
            curve[i],
            new Point3D(curve[i].x, curve[i].y + length, curve[i].z),
            new Point3D(crossSection, curve[i].y + length, curve[i].z),
            new Point3D(crossSection, curve[i].y, curve[i].z));
        }
      }
    }
    w.endMap();
    return w;
  },
};
